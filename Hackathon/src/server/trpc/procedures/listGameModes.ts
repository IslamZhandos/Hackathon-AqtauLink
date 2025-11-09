import { baseProcedure } from "~/server/trpc/main";
import { db } from "~/server/db";

export const listGameModes = baseProcedure.query(async () => {
  const gameModes = await db.gameMode.findMany({
    where: { active: true },
    orderBy: { createdAt: "asc" },
  });

  return { gameModes };
});
