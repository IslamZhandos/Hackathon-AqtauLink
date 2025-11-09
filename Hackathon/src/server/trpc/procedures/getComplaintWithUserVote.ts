import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const getComplaintWithUserVote = baseProcedure
  .input(
    z.object({
      id: z.number(),
      token: z.string().optional(),
    })
  )
  .query(async ({ input }) => {
    const complaint = await db.complaint.findUnique({
      where: { id: input.id },
    });

    if (!complaint) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Complaint not found",
      });
    }

    let userVote: string | null = null;

    if (input.token) {
      try {
        const verified = jwt.verify(input.token, env.JWT_SECRET);
        const parsed = z.object({ userId: z.number() }).parse(verified);
        const userId = parsed.userId;

        const vote = await db.complaintVote.findUnique({
          where: {
            complaintId_userId: {
              complaintId: input.id,
              userId,
            },
          },
        });

        userVote = vote?.voteType || null;
      } catch (error) {
        // Invalid token, just return null for userVote
      }
    }

    return {
      complaint,
      userVote,
    };
  });
