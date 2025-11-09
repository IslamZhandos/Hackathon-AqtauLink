import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const getAnalyticsDashboard = baseProcedure
  .input(
    z.object({
      token: z.string(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    })
  )
  .query(async ({ input }) => {
    // Verify token and check admin role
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

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Admin access required",
      });
    }

    const startDate = input.startDate ? new Date(input.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = input.endDate ? new Date(input.endDate) : new Date();

    // Complaint statistics
    const totalComplaints = await db.complaint.count();
    const complaintsInPeriod = await db.complaint.count({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const complaintsByCategory = await db.complaint.groupBy({
      by: ["category"],
      _count: true,
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const complaintsByStatus = await db.complaint.groupBy({
      by: ["status"],
      _count: true,
    });

    // User engagement metrics
    const totalUsers = await db.user.count();
    const activeUsers = await db.userActivityLog.groupBy({
      by: ["userId"],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: true,
    });

    const activityByType = await db.userActivityLog.groupBy({
      by: ["actionType"],
      _count: true,
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // Points and rewards statistics
    const totalPointsDistributed = await db.pointsTransaction.aggregate({
      _sum: {
        points: true,
      },
      where: {
        points: {
          gt: 0,
        },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const achievementsUnlocked = await db.userAchievement.count({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // Community averages
    const avgPointsPerUser = await db.userStats.aggregate({
      _avg: {
        totalPoints: true,
        challengesCompleted: true,
        complaintsCreated: true,
        votesGiven: true,
      },
    });

    // Top contributors
    const topContributors = await db.userStats.findMany({
      take: 5,
      orderBy: { totalPoints: "desc" },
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

    // Popular complaints (by votes)
    const popularComplaints = await db.complaint.findMany({
      take: 5,
      orderBy: { upvotes: "desc" },
      select: {
        id: true,
        titleRu: true,
        titleKk: true,
        category: true,
        upvotes: true,
        downvotes: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      overview: {
        totalComplaints,
        complaintsInPeriod,
        totalUsers,
        activeUsersCount: activeUsers.length,
        totalPointsDistributed: totalPointsDistributed._sum.points || 0,
        achievementsUnlocked,
      },
      complaintsByCategory,
      complaintsByStatus,
      activityByType,
      communityAverages: avgPointsPerUser,
      topContributors,
      popularComplaints,
    };
  });
