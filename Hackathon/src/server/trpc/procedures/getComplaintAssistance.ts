import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { baseProcedure } from "~/server/trpc/main";
import { env } from "~/server/env";
import { generateText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export const getComplaintAssistance = baseProcedure
  .input(
    z.object({
      userInput: z.string().min(10),
      language: z.enum(["ru", "kk"]),
    })
  )
  .mutation(async ({ input }) => {
    if (!env.OPENAI_API_KEY) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "AI service is not configured",
      });
    }

    const openrouter = createOpenRouter({ apiKey: env.OPENAI_API_KEY });
    const model = openrouter("openai/gpt-4o");

    const systemPrompt = input.language === "ru"
      ? `Вы - помощник для граждан, которые хотят создать эффективное обращение в городские службы. Ваша задача - помочь им структурировать их проблему так, чтобы она была замечена и получила максимальное количество голосов от других граждан.

Проанализируйте описание проблемы от пользователя и предоставьте:
1. Краткий, но информативный заголовок (на русском и казахском)
2. Развернутое описание проблемы с конкретными деталями (на русском и казахском)
3. Подходящую категорию (roads/lighting/garbage/parks/transport/other)
4. Советы по улучшению обращения

Ваш ответ должен быть структурированным и легко читаемым.`
      : `Сіз - азаматтарға қалалық қызметтерге тиімді өтініш жасауға көмектесетін көмекшісіз. Сіздің міндетіңіз - олардың мәселесін басқа азаматтардан көп дауыс алатындай етіп құрылымдауға көмектесу.

Пайдаланушыдан мәселе сипаттамасын талдап, мыналарды ұсыныңыз:
1. Қысқа, бірақ ақпараттық тақырып (орыс және қазақ тілдерінде)
2. Мәселенің нақты егжей-тегжейлі сипаттамасы (орыс және қазақ тілдерінде)
3. Тиісті санат (roads/lighting/garbage/parks/transport/other)
4. Өтінішті жақсарту бойынша кеңестер

Жауабыңыз құрылымды және оқуға оңай болуы керек.`;

    const { text } = await generateText({
      model,
      system: systemPrompt,
      prompt: `Пользователь описал проблему: "${input.userInput}"

Помогите ему создать эффективное обращение.`,
    });

    return { suggestions: text };
  });
