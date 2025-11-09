import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listAchievements = baseProcedure
  .input(
    z.object({
      category: z.string().optional(),
      activeOnly: z.boolean().default(true),
    })
  )
  .query(async ({ input }) => {
    const where: any = {};
    
    if (input.activeOnly) {
      where.active = true;
    }
    
    if (input.category) {
      where.category = input.category;
    }

    const achievements = await db.achievement.findMany({
      where,
      orderBy: [
        { category: "asc" },
        { pointsReward: "desc" },
      ],
    });

    return { achievements };
  });
