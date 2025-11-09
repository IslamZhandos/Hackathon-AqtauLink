import { z } from "zod";
import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";
import { env } from "~/server/env";
import { generateText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export const voteOnComplaint = baseProcedure
  .input(
    z.object({
      token: z.string(),
      complaintId: z.number(),
      voteType: z.enum(["upvote", "downvote"]),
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

    // Check if user has already voted
    const existingVote = await db.complaintVote.findUnique({
      where: {
        complaintId_userId: {
          complaintId: input.complaintId,
          userId,
        },
      },
    });

    let updatedComplaint;

    if (existingVote) {
      // User is changing their vote
      if (existingVote.voteType === input.voteType) {
        // Same vote type - remove the vote
        await db.complaintVote.delete({
          where: { id: existingVote.id },
        });

        updatedComplaint = await db.complaint.update({
          where: { id: input.complaintId },
          data: {
            upvotes: input.voteType === "upvote" ? { decrement: 1 } : complaint.upvotes,
            downvotes: input.voteType === "downvote" ? { decrement: 1 } : complaint.downvotes,
          },
        });
      } else {
        // Different vote type - update the vote
        await db.complaintVote.update({
          where: { id: existingVote.id },
          data: { voteType: input.voteType },
        });

        updatedComplaint = await db.complaint.update({
          where: { id: input.complaintId },
          data: {
            upvotes: input.voteType === "upvote" 
              ? { increment: 1 } 
              : { decrement: 1 },
            downvotes: input.voteType === "downvote" 
              ? { increment: 1 } 
              : { decrement: 1 },
          },
        });
      }
    } else {
      // New vote
      await db.complaintVote.create({
        data: {
          complaintId: input.complaintId,
          userId,
          voteType: input.voteType,
        },
      });

      updatedComplaint = await db.complaint.update({
        where: { id: input.complaintId },
        data: {
          upvotes: input.voteType === "upvote" ? { increment: 1 } : complaint.upvotes,
          downvotes: input.voteType === "downvote" ? { increment: 1 } : complaint.downvotes,
        },
      });
    }

    // Award points for voting (only for new votes, not changes)
    if (!existingVote) {
      const votePoints = 5;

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
      await db.userStats.update({
        where: { userId },
        data: {
          totalPoints: { increment: votePoints },
          votesGiven: { increment: 1 },
          lastActivityDate: new Date(),
        },
      });

      // Create points transaction
      await db.pointsTransaction.create({
        data: {
          userId,
          points: votePoints,
          reason: "vote_cast",
          referenceId: input.complaintId,
          referenceType: "complaint",
        },
      });
    }

    // Log the vote action
    await db.userActivityLog.create({
      data: {
        userId,
        actionType: "VOTE_CAST",
        details: {
          complaintId: input.complaintId,
          voteType: input.voteType,
          action: existingVote ? "changed" : "new",
        },
      },
    });

    // Check if upvotes reached 25 and notification hasn't been sent
    if (
      updatedComplaint.upvotes >= 25 &&
      !updatedComplaint.notificationSentAt &&
      env.OPENAI_API_KEY &&
      env.TELEGRAM_BOT_TOKEN &&
      env.TELEGRAM_CHAT_ID
    ) {
      // Send Telegram notification with AI recommendations
      try {
        const openrouter = createOpenRouter({ 
          apiKey: env.OPENAI_API_KEY 
        });
        const model = openrouter("openai/gpt-4o");

        const { text: recommendations } = await generateText({
          model,
          system: "Вы - эксперт по городскому управлению и решению общественных проблем. Ваша задача - предоставить официальные, развернутые рекомендации по предотвращению и решению проблем, о которых сообщают граждане.",
          prompt: `Обращение граждан набрало 25+ голосов, что указывает на актуальность проблемы.

Категория: ${updatedComplaint.category}
Заголовок: ${updatedComplaint.titleRu}
Описание: ${updatedComplaint.descriptionRu}
Адрес: ${updatedComplaint.address}
Количество голосов: ${updatedComplaint.upvotes}

Предоставьте развернутые официальные рекомендации по предотвращению и решению данной проблемы. Рекомендации должны быть:
1. Конкретными и применимыми на практике
2. Написаны официальным языком
3. Включать краткосрочные и долгосрочные меры
4. Учитывать интересы всех заинтересованных сторон
5. Содержать примерные сроки реализации

Формат ответа должен быть структурированным и профессиональным.`,
        });

        // Send to Telegram
        const telegramMessage = `🚨 ПОПУЛЯРНОЕ ОБРАЩЕНИЕ 🚨

Обращение #${updatedComplaint.id} набрало ${updatedComplaint.upvotes} голосов и становится популярным среди граждан.

📋 Категория: ${updatedComplaint.category}
📍 Адрес: ${updatedComplaint.address}
📝 Суть обращения: ${updatedComplaint.titleRu}

${updatedComplaint.descriptionRu}

━━━━━━━━━━━━━━━━━━━━
🤖 РЕКОМЕНДАЦИИ ПО РЕШЕНИЮ:

${recommendations}

━━━━━━━━━━━━━━━━━━━━
Дата: ${new Date().toLocaleString("ru-RU")}`;

        await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: telegramMessage,
            parse_mode: "HTML",
          }),
        });

        // Mark notification as sent
        await db.complaint.update({
          where: { id: input.complaintId },
          data: { notificationSentAt: new Date() },
        });
      } catch (error) {
        console.error("Failed to send Telegram notification:", error);
        // Don't throw - voting should succeed even if notification fails
      }
    }

    return {
      complaint: updatedComplaint,
      userVote: existingVote?.voteType === input.voteType ? null : input.voteType,
    };
  });
