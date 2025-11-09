import { chromium } from "playwright";
import { generateText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { db } from "~/server/db";
import { env } from "~/server/env";

interface ParsedNews {
  titleRu: string;
  titleKk: string;
  contentRu: string;
  contentKk: string;
  category: "news" | "warning" | "event";
  importance: "low" | "normal" | "high";
}

export async function scrapeNewsFromLadaKz() {
  console.log("Starting news scraping from lada.kz...");

  if (!env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY is not configured, skipping AI parsing");
    return;
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Navigate to lada.kz news page
    await page.goto("https://www.lada.kz/news/", { waitUntil: "networkidle" });

    // Extract news articles
    const newsArticles = await page.evaluate(() => {
      const articles: Array<{ title: string; content: string; link: string }> = [];
      
      // Try to find news articles - this selector might need adjustment based on actual site structure
      const articleElements = document.querySelectorAll("article, .news-item, .post, [class*='news']");
      
      articleElements.forEach((article, index) => {
        if (index < 10) { // Limit to 10 articles
          const titleElement = article.querySelector("h1, h2, h3, .title, [class*='title']");
          const contentElement = article.querySelector("p, .content, .excerpt, [class*='content']");
          const linkElement = article.querySelector("a");
          
          if (titleElement && contentElement) {
            articles.push({
              title: titleElement.textContent?.trim() || "",
              content: contentElement.textContent?.trim() || "",
              link: linkElement?.getAttribute("href") || "",
            });
          }
        }
      });
      
      return articles;
    });

    console.log(`Found ${newsArticles.length} news articles`);

    // Process each article with AI
    const openrouter = createOpenRouter({ apiKey: env.OPENAI_API_KEY });
    const model = openrouter("openai/gpt-4o-mini");

    for (const article of newsArticles) {
      try {
        // Use AI to parse and translate the news
        const { text } = await generateText({
          model,
          system: `Вы - помощник для обработки новостей с сайта LADA (автомобильная компания). 
Ваша задача - проанализировать новость и создать структурированное уведомление на русском и казахском языках.

Верните JSON в следующем формате:
{
  "titleRu": "Краткий заголовок на русском (макс 100 символов)",
  "titleKk": "Краткий заголовок на казахском (макс 100 символов)",
  "contentRu": "Полное содержание новости на русском",
  "contentKk": "Полное содержание новости на казахском",
  "category": "news" | "warning" | "event",
  "importance": "low" | "normal" | "high"
}

Категории:
- "news" - обычные новости (новые модели, акции, обновления)
- "warning" - предупреждения (отзывы, технические проблемы)
- "event" - события (презентации, тест-драйвы, выставки)

Важность:
- "low" - обычные новости
- "normal" - интересные события или акции
- "high" - важные предупреждения или крупные события`,
          prompt: `Новость:
Заголовок: ${article.title}
Содержание: ${article.content}

Обработайте эту новость и верните JSON.`,
        });

        // Parse AI response
        let parsedNews: ParsedNews;
        try {
          // Try to extract JSON from the response
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsedNews = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error("No JSON found in response");
          }
        } catch (parseError) {
          console.error("Failed to parse AI response:", text);
          continue;
        }

        // Check if this news already exists (by title)
        const existingNotification = await db.notification.findFirst({
          where: {
            OR: [
              { titleRu: parsedNews.titleRu },
              { titleKk: parsedNews.titleKk },
            ],
          },
        });

        if (existingNotification) {
          console.log(`Notification already exists: ${parsedNews.titleRu}`);
          continue;
        }

        // Create notification in database
        await db.notification.create({
          data: {
            titleRu: parsedNews.titleRu,
            titleKk: parsedNews.titleKk,
            contentRu: parsedNews.contentRu,
            contentKk: parsedNews.contentKk,
            category: parsedNews.category,
            importance: parsedNews.importance,
            published: true,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          },
        });

        console.log(`Created notification: ${parsedNews.titleRu}`);
      } catch (error) {
        console.error("Error processing article:", article.title, error);
      }
    }

    console.log("News scraping completed successfully");
  } catch (error) {
    console.error("Error scraping news:", error);
  } finally {
    await browser.close();
  }
}
