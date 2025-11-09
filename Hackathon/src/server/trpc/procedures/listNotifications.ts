import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listNotifications = baseProcedure
  .input(
    z.object({
      cursor: z.number().optional(),
      limit: z.number().min(1).max(100).default(20),
      category: z.string().optional(),
      district: z.string().optional(),
    })
  )
  .query(async ({ input }) => {
    const { cursor, limit, category, district } = input;
    
    const where: any = {
      published: true,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    };
    
    if (category) where.category = category;
    if (district) where.district = district;
    
    const notifications = await db.notification.findMany({
      where,
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: "desc" },
    });
    
    let nextCursor: number | undefined = undefined;
    if (notifications.length > limit) {
      const nextItem = notifications.pop();
      nextCursor = nextItem?.id;
    }
    
    return {
      notifications,
      nextCursor,
    };
  });
