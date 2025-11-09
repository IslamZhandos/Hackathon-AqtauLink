import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const getUserStats = baseProcedure
  .input(
    z.object({
      token: z.string(),
      userId: z.number().optional(), // Optional - if not provided, use authenticated user
    })
  )
  .query(async ({ input }) => {
    // Verify token and extract userId
    let authUserId: number;
    try {
      const verified = jwt.verify(input.token, env.JWT_SECRET);
      const parsed = z.object({ userId: z.number() }).parse(verified);
      authUserId = parsed.userId;
    } catch (error) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid or missing authentication token",
      });
    }

    const targetUserId = input.userId || authUserId;

    // Get or create user stats
    let stats = await db.userStats.findUnique({
      where: { userId: targetUserId },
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

    if (!stats) {
      // Create stats if they don't exist
      stats = await db.userStats.create({
        data: {
          userId: targetUserId,
          totalPoints: 0,
          currentStreak: 0,
          longestStreak: 0,
          complaintsCreated: 0,
          votesGiven: 0,
          challengesCompleted: 0,
          carbonFootprintScore: 0,
        },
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
    }

    // Get user's achievements
    const achievements = await db.userAchievement.findMany({
      where: { userId: targetUserId },
      include: {
        achievement: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Get recent points transactions
    const recentTransactions = await db.pointsTransaction.findMany({
      where: { userId: targetUserId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return {
      stats,
      achievements,
      recentTransactions,
    };
  });
