import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const getComplaint = baseProcedure
  .input(z.object({ id: z.number() }))
  .query(async ({ input }) => {
    const complaint = await db.complaint.findUnique({
      where: { id: input.id },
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
    
    if (!complaint) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Complaint not found",
      });
    }
    
    return { complaint };
  });
