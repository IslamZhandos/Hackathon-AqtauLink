import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const getLeaderboardByPoints = baseProcedure
  .input(
    z.object({
      limit: z.number().min(1).max(100).default(10),
    })
  )
  .query(async ({ input }) => {
    const topUsers = await db.userStats.findMany({
      take: input.limit,
      orderBy: { totalPoints: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return { topUsers };
  });
