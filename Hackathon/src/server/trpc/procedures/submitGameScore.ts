import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const submitGameScore = baseProcedure
  .input(
    z.object({
      token: z.string(),
      gameModeCode: z.string(),
      score: z.number().min(0),
      level: z.number().min(1).default(1),
    })
  )
  .mutation(async ({ input }) => {
    // Verify token and extract userId
    let userId: number;
    try {
      const verified = jwt.verify(input.token, env.JWT_SECRET);
      const parsed = z.object({ userId: z.number() }).parse(verified);
      userId = parsed.userId;
    } catch (error) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid or missing authentication token",
      });
    }

    const gameMode = await db.gameMode.findUnique({
      where: { code: input.gameModeCode },
    });

    if (!gameMode) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Game mode not found",
      });
    }

    // Create leaderboard entry
    const entry = await db.leaderboardEntry.create({
      data: {
        userId,
        gameModeId: gameMode.id,
        score: input.score,
        level: input.level,
      },
    });

    // Calculate points to award
    const pointsEarned = gameMode.bonusPointsOnCompletion;

    // Get or create user stats
    let userStats = await db.userStats.findUnique({
      where: { userId },
    });

    if (!userStats) {
      userStats = await db.userStats.create({
        data: {
          userId,
          totalPoints: 0,
          currentStreak: 0,
          longestStreak: 0,
          complaintsCreated: 0,
          votesGiven: 0,
          challengesCompleted: 0,
          carbonFootprintScore: 0,
        },
      });
    }

    // Update user stats
    const now = new Date();
    const lastActivity = userStats.lastActivityDate;
    let newStreak = userStats.currentStreak;

    if (lastActivity) {
      const daysSinceLastActivity = Math.floor(
        (now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysSinceLastActivity === 1) {
        // Consecutive day - increment streak
        newStreak = userStats.currentStreak + 1;
      } else if (daysSinceLastActivity > 1) {
        // Streak broken - reset to 1
        newStreak = 1;
      }
      // If same day, keep current streak
    } else {
      newStreak = 1;
    }

    const updatedStats = await db.userStats.update({
      where: { userId },
      data: {
        totalPoints: { increment: pointsEarned },
        challengesCompleted: { increment: 1 },
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, userStats.longestStreak),
        lastActivityDate: now,
        carbonFootprintScore: { increment: 10 }, // Estimate based on challenge
      },
    });

    // Create points transaction
    await db.pointsTransaction.create({
      data: {
        userId,
        points: pointsEarned,
        reason: "challenge_completed",
        referenceId: entry.id,
        referenceType: "game",
      },
    });

    // Check for achievement unlocks
    const achievements = await db.achievement.findMany({
      where: { active: true },
    });

    const newAchievements = [];

    for (const achievement of achievements) {
      // Check if user already has this achievement
      const existingUserAchievement = await db.userAchievement.findUnique({
        where: {
          userId_achievementId: {
            userId,
            achievementId: achievement.id,
          },
        },
      });

      if (existingUserAchievement) continue;

      // Check criteria
      const criteria = achievement.criteria as any;
      let unlocked = false;

      if (criteria.type === "challenge_count" && updatedStats.challengesCompleted >= criteria.value) {
        unlocked = true;
      } else if (criteria.type === "streak_days" && updatedStats.currentStreak >= criteria.value) {
        unlocked = true;
      } else if (criteria.type === "total_points" && updatedStats.totalPoints >= criteria.value) {
        unlocked = true;
      }

      if (unlocked) {
        await db.userAchievement.create({
          data: {
            userId,
            achievementId: achievement.id,
          },
        });

        // Award achievement points
        if (achievement.pointsReward > 0) {
          await db.userStats.update({
            where: { userId },
            data: {
              totalPoints: { increment: achievement.pointsReward },
            },
          });

          await db.pointsTransaction.create({
            data: {
              userId,
              points: achievement.pointsReward,
              reason: "achievement_unlocked",
              referenceId: achievement.id,
              referenceType: "achievement",
            },
          });
        }

        newAchievements.push(achievement);
      }
    }

    return { 
      entry, 
      pointsEarned,
      newAchievements,
      updatedStats,
    };
  });
