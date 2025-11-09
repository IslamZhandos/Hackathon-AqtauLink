import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const getQuizQuestions = baseProcedure
  .input(
    z.object({
      gameModeCode: z.string(),
      limit: z.number().min(1).max(20).default(10),
    })
  )
  .query(async ({ input }) => {
    const gameMode = await db.gameMode.findUnique({
      where: { code: input.gameModeCode },
    });

    if (!gameMode) {
      return { questions: [] };
    }

    const questions = await db.quizQuestion.findMany({
      where: { gameModeId: gameMode.id },
      take: input.limit,
      orderBy: { createdAt: "desc" },
    });

    return { questions };
  });
