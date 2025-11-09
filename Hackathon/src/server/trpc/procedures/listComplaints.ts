import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listComplaints = baseProcedure
  .input(
    z.object({
      cursor: z.number().optional(),
      limit: z.number().min(1).max(100).default(20),
      category: z.string().optional(),
      status: z.string().optional(),
      userId: z.number().optional(),
    })
  )
  .query(async ({ input }) => {
    const { cursor, limit, category, status, userId } = input;
    
    const where: any = {};
    if (category) where.category = category;
    if (status) where.status = status;
    if (userId) where.userId = userId;
    
    const complaints = await db.complaint.findMany({
      where,
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        titleRu: true,
        titleKk: true,
        descriptionRu: true,
        descriptionKk: true,
        category: true,
        address: true,
        latitude: true,
        longitude: true,
        photoUrls: true,
        status: true,
        userId: true,
        adminCommentRu: true,
        adminCommentKk: true,
        respondedAt: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        upvotes: true,
        downvotes: true,
      },
    });
    
    let nextCursor: number | undefined = undefined;
    if (complaints.length > limit) {
      const nextItem = complaints.pop();
      nextCursor = nextItem?.id;
    }
    
    return {
      complaints,
      nextCursor,
    };
  });
