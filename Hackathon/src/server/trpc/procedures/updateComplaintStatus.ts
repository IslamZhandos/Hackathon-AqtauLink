import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const updateComplaintStatus = baseProcedure
  .input(
    z.object({
      token: z.string(),
      complaintId: z.number(),
      status: z.enum(["received", "in_progress", "completed"]),
      adminCommentRu: z.string().optional(),
      adminCommentKk: z.string().optional(),
    })
  )
  .mutation(async ({ input }) => {
    // Verify token and check admin role
    try {
      const verified = jwt.verify(input.token, env.JWT_SECRET);
      const parsed = z.object({ userId: z.number() }).parse(verified);

      const user = await db.user.findUnique({
        where: { id: parsed.userId },
      });

      if (!user || user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Admin access required",
        });
      }
    } catch (error) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid or expired token",
      });
    }
    
    // Check if complaint exists
    const complaint = await db.complaint.findUnique({
      where: { id: input.complaintId },
    });
    
    if (!complaint) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Complaint not found",
      });
    }
    
    // Update complaint
    const updated = await db.complaint.update({
      where: { id: input.complaintId },
      data: {
        status: input.status,
        adminCommentRu: input.adminCommentRu,
        adminCommentKk: input.adminCommentKk,
        respondedAt: new Date(),
      },
    });
    
    return { complaint: updated };
  });
