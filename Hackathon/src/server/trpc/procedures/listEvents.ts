import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listEvents = baseProcedure
  .input(
    z.object({
      cursor: z.number().optional(),
      limit: z.number().min(1).max(100).default(20),
      type: z.enum(["event", "place", "initiative"]).optional(),
      startDate: z.string().date().optional(),
      endDate: z.string().date().optional(),
      onlyUpcoming: z.boolean().optional(),
    })
  )
  .query(async ({ input }) => {
    const { cursor, limit, type, startDate, endDate, onlyUpcoming } = input;

    // Build where clause
    const whereClause: any = {
      published: true,
      ...(type && { type }),
    };

    // Build date filter conditions - only apply to events with dates
    if (onlyUpcoming) {
      // Show only events in the future OR places without dates
      whereClause.OR = [
        {
          eventDate: {
            gte: new Date(),
          },
        },
        {
          eventDate: null,
        },
      ];
    } else if (startDate || endDate) {
      // Filter by date range, but include places without dates
      const dateRangeFilter: any = {};
      if (startDate) {
        dateRangeFilter.gte = new Date(startDate);
      }
      if (endDate) {
        // Include the entire end date by setting time to end of day
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        dateRangeFilter.lte = endDateTime;
      }
      
      whereClause.OR = [
        {
          eventDate: dateRangeFilter,
        },
        {
          eventDate: null,
        },
      ];
    }

    const events = await db.event.findMany({
      where: whereClause,
      take: limit + 1,
      ...(cursor && {
        skip: 1,
        cursor: {
          id: cursor,
        },
      }),
      orderBy: [
        {
          eventDate: "asc",
        },
        {
          id: "asc",
        },
      ],
    });

    let nextCursor: number | undefined = undefined;
    if (events.length > limit) {
      const nextItem = events.pop();
      nextCursor = nextItem!.id;
    }

    return {
      events,
      nextCursor,
    };
  });
