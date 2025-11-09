import { useLanguageStore } from "~/stores/languageStore";
import { Globe } from "lucide-react";

export function LanguageToggle() {
  const language = useLanguageStore((state) => state.language);
  const toggleLanguage = useLanguageStore((state) => state.toggleLanguage);

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20"
      aria-label="Toggle language"
    >
      <Globe className="h-4 w-4" />
      <span>{language === "ru" ? "Қазақша" : "Русский"}</span>
    </button>
  );
}
