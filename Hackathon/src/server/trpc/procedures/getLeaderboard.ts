import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const getLeaderboard = baseProcedure
  .input(
    z.object({
      gameModeCode: z.string(),
      limit: z.number().min(1).max(100).default(10),
    })
  )
  .query(async ({ input }) => {
    const gameMode = await db.gameMode.findUnique({
      where: { code: input.gameModeCode },
    });

    if (!gameMode) {
      return { entries: [] };
    }

    const entries = await db.leaderboardEntry.findMany({
      where: { gameModeId: gameMode.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { score: "desc" },
      take: input.limit,
    });

    return { entries };
  });
