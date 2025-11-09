import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const createEvent = baseProcedure
  .input(
    z.object({
      token: z.string().optional(),
      titleRu: z.string().min(5),
      titleKk: z.string().min(5),
      descriptionRu: z.string().min(20),
      descriptionKk: z.string().min(20),
      type: z.enum(["event", "place", "initiative"]),
      address: z.string().min(5),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      eventDate: z.string().datetime().optional(),
      contactInfo: z.string().optional(),
      websiteUrl: z.string().url().optional().or(z.literal("")),
      imageUrl: z.string().url().optional().or(z.literal("")),
    })
  )
  .mutation(async ({ input }) => {
    // Create the event with published: false for review
    const event = await db.event.create({
      data: {
        titleRu: input.titleRu,
        titleKk: input.titleKk,
        descriptionRu: input.descriptionRu,
        descriptionKk: input.descriptionKk,
        type: input.type,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        eventDate: input.eventDate ? new Date(input.eventDate) : null,
        contactInfo: input.contactInfo || null,
        websiteUrl: input.websiteUrl || null,
        imageUrl: input.imageUrl || null,
        published: false, // Requires admin approval
      },
    });

    return {
      success: true,
      eventId: event.id,
    };
  });
