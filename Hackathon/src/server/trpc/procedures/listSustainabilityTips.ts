import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listSustainabilityTips = baseProcedure
  .input(
    z.object({
      category: z.string().optional(),
      activeOnly: z.boolean().default(true),
      limit: z.number().min(1).max(100).default(20),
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

    const tips = await db.sustainabilityTip.findMany({
      where,
      take: input.limit,
      orderBy: { createdAt: "desc" },
    });

    return { tips };
  });
