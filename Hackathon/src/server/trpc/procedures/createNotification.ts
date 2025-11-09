import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";

export const createNotification = baseProcedure
  .input(
    z.object({
      token: z.string(),
      titleRu: z.string().min(1),
      titleKk: z.string().min(1),
      contentRu: z.string().min(1),
      contentKk: z.string().min(1),
      category: z.enum(["news", "warning", "event"]),
      importance: z.enum(["low", "normal", "high"]).default("normal"),
      district: z.string().optional(),
      expiresAt: z.string().optional(), // ISO date string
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
    
    const notification = await db.notification.create({
      data: {
        titleRu: input.titleRu,
        titleKk: input.titleKk,
        contentRu: input.contentRu,
        contentKk: input.contentKk,
        category: input.category,
        importance: input.importance,
        district: input.district,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });
    
    return { notification };
  });
