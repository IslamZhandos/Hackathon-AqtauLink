import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type Language = "ru" | "kk";

interface LanguageStore {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageStore>()(
  persist(
    (set, get) => ({
      language: "ru",
      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set({ language: get().language === "ru" ? "kk" : "ru" }),
    }),
    {
      name: "aqtaulink-language",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
