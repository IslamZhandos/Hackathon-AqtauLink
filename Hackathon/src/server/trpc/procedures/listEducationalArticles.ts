import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listEducationalArticles = baseProcedure
  .input(
    z.object({
      cursor: z.number().optional(),
      limit: z.number().min(1).max(50).default(12),
      category: z.string().optional(),
      publishedOnly: z.boolean().default(true),
    })
  )
  .query(async ({ input }) => {
    const { cursor, limit, category, publishedOnly } = input;
    
    const where: any = {};
    if (publishedOnly) {
      where.published = true;
    }
    if (category) {
      where.category = category;
    }
    
    const articles = await db.educationalArticle.findMany({
      where,
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { publishedAt: "desc" },
    });
    
    let nextCursor: number | undefined = undefined;
    if (articles.length > limit) {
      const nextItem = articles.pop();
      nextCursor = nextItem?.id;
    }
    
    return {
      articles,
      nextCursor,
    };
  });
