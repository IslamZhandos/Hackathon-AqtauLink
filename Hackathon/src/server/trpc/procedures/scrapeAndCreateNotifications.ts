import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { baseProcedure } from "~/server/trpc/main";
import { env } from "~/server/env";
import { scrapeNewsFromLadaKz } from "~/server/scripts/scrapeNews";

export const scrapeAndCreateNotifications = baseProcedure
  .input(
    z.object({
      token: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    // Verify admin token
    if (input.token !== env.ADMIN_PASSWORD) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid admin token",
      });
    }

    try {
      await scrapeNewsFromLadaKz();
      return {
        success: true,
        message: "News scraping completed successfully",
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to scrape news",
      });
    }
  });
