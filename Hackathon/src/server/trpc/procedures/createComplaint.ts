import { z } from "zod";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const createComplaint = baseProcedure
  .input(
    z.object({
      token: z.string().optional(),
      titleRu: z.string().min(1),
      titleKk: z.string().min(1),
      descriptionRu: z.string().min(1),
      descriptionKk: z.string().min(1),
      category: z.string(),
      address: z.string().min(1),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      photoUrls: z.array(z.string()),
      contactName: z.string().optional(),
      contactPhone: z.string().optional(),
      contactEmail: z.string().optional(),
    })
  )
  .mutation(async ({ input }) => {
    // Extract userId from token if provided
    let userId: number | undefined = undefined;
    if (input.token) {
      try {
        const verified = jwt.verify(input.token, env.JWT_SECRET);
        const parsed = z.object({ userId: z.number() }).parse(verified);
        userId = parsed.userId;
      } catch (error) {
        // Token is invalid, but we still allow anonymous complaints
        userId = undefined;
      }
    }

    const complaint = await db.complaint.create({
      data: {
        titleRu: input.titleRu,
        titleKk: input.titleKk,
        descriptionRu: input.descriptionRu,
        descriptionKk: input.descriptionKk,
        category: input.category,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        photoUrls: input.photoUrls,
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail,
        userId,
      },
    });

    let pointsEarned = 0;
    let newAchievements: any[] = [];

    // Award points and update stats if user is authenticated
    if (userId) {
      await db.userActivityLog.create({
        data: {
          userId,
          actionType: "COMPLAINT_CREATED",
          details: {
            complaintId: complaint.id,
            category: complaint.category,
          },
        },
      });

      // Award points for creating a complaint
      const complaintPoints = 20;
      pointsEarned = complaintPoints;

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
      const updatedStats = await db.userStats.update({
        where: { userId },
        data: {
          totalPoints: { increment: complaintPoints },
          complaintsCreated: { increment: 1 },
          lastActivityDate: new Date(),
        },
      });

      // Create points transaction
      await db.pointsTransaction.create({
        data: {
          userId,
          points: complaintPoints,
          reason: "complaint_created",
          referenceId: complaint.id,
          referenceType: "complaint",
        },
      });

      // Check for achievement unlocks
      const achievements = await db.achievement.findMany({
        where: { active: true },
      });

      for (const achievement of achievements) {
        const existingUserAchievement = await db.userAchievement.findUnique({
          where: {
            userId_achievementId: {
              userId,
              achievementId: achievement.id,
            },
          },
        });

        if (existingUserAchievement) continue;

        const criteria = achievement.criteria as any;
        let unlocked = false;

        if (criteria.type === "complaint_count" && updatedStats.complaintsCreated >= criteria.value) {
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

            pointsEarned += achievement.pointsReward;
          }

          newAchievements.push(achievement);
        }
      }
    }
    
    return { 
      complaint,
      pointsEarned,
      newAchievements,
    };
  });
