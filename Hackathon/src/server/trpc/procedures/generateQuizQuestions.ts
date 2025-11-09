import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";
import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

const quizQuestionSchema = z.object({
  questionRu: z.string(),
  questionKk: z.string(),
  options: z.array(
    z.object({
      textRu: z.string(),
      textKk: z.string(),
    })
  ),
  correctAnswerIndex: z.number(),
});

export const generateQuizQuestions = baseProcedure
  .input(
    z.object({
      gameModeCode: z.string(),
      count: z.number().min(1).max(10).default(5),
      difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
    })
  )
  .mutation(async ({ input }) => {
    if (!env.OPENAI_API_KEY) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "AI service is not configured",
      });
    }

    const gameMode = await db.gameMode.findUnique({
      where: { code: input.gameModeCode },
    });

    if (!gameMode) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Game mode not found",
      });
    }

    const openrouter = createOpenRouter({ apiKey: env.OPENAI_API_KEY });
    const model = openrouter("openai/gpt-4o");

    const topicDescriptions: Record<string, string> = {
      recycling: "правильная сортировка отходов и переработка мусора",
      energy: "энергосбережение и возобновляемые источники энергии",
      water: "рациональное использование воды и охрана водных ресурсов",
      pollution: "загрязнение окружающей среды и способы его предотвращения",
    };

    const difficultyDescriptions: Record<string, string> = {
      easy: "базовые знания, подходящие для начинающих",
      medium: "средний уровень сложности с практическими примерами",
      hard: "сложные вопросы, требующие глубоких знаний",
    };

    const { object } = await generateObject({
      model,
      output: "array",
      schema: quizQuestionSchema,
      prompt: `Создай ${input.count} вопросов викторины на тему "${topicDescriptions[input.gameModeCode] || gameMode.nameRu}".

Уровень сложности: ${difficultyDescriptions[input.difficulty]}

Требования:
1. Каждый вопрос должен быть на русском (questionRu) и казахском (questionKk) языках
2. Для каждого вопроса предоставь 4 варианта ответа
3. Каждый вариант ответа должен быть на обоих языках (textRu, textKk)
4. Укажи индекс правильного ответа (correctAnswerIndex, начиная с 0)
5. Вопросы должны быть образовательными и интересными
6. Переводы на казахский должны быть точными и естественными

Примеры тем для вопросов:
- Практические действия по защите окружающей среды
- Факты об экологии
- Способы сокращения углеродного следа
- Переработка различных материалов`,
    });

    // Save questions to database
    const savedQuestions = await Promise.all(
      object.map((q) =>
        db.quizQuestion.create({
          data: {
            gameModeId: gameMode.id,
            questionRu: q.questionRu,
            questionKk: q.questionKk,
            options: q.options,
            correctAnswerIndex: q.correctAnswerIndex,
            difficulty: input.difficulty,
          },
        })
      )
    );

    return { questions: savedQuestions };
  });
