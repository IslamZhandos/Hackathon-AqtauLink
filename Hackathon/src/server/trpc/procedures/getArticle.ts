import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const getArticle = baseProcedure
  .input(
    z.object({
      id: z.number(),
    })
  )
  .query(async ({ input }) => {
    const article = await db.educationalArticle.findUnique({
      where: { id: input.id },
    });

    if (!article) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Article not found",
      });
    }

    // Increment view count
    await db.educationalArticle.update({
      where: { id: input.id },
      data: { viewCount: { increment: 1 } },
    });

    return { article };
  });
