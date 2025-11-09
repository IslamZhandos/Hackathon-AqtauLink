import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "~/trpc/react";
import { useLanguageStore } from "~/stores/languageStore";
import { MessageSquare, Send, X, Sparkles, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface ComplaintChatbotProps {
  onClose: () => void;
  onApplySuggestions?: (suggestions: {
    titleRu?: string;
    titleKk?: string;
    descriptionRu?: string;
    descriptionKk?: string;
    category?: string;
  }) => void;
}

export function ComplaintChatbot({ onClose, onApplySuggestions }: ComplaintChatbotProps) {
  const language = useLanguageStore((state) => state.language);
  const trpc = useTRPC();
  const [userInput, setUserInput] = useState("");
  const [suggestions, setSuggestions] = useState<string>("");

  const getAssistanceMutation = useMutation(
    trpc.getComplaintAssistance.mutationOptions()
  );

  const parseAISuggestions = (text: string) => {
    // Try to extract structured data from AI response
    const result: {
      titleRu?: string;
      titleKk?: string;
      descriptionRu?: string;
      descriptionKk?: string;
      category?: string;
    } = {};

    // Look for patterns like "Заголовок (Русский): ..." or "Title (Russian): ..."
    const titleRuMatch = text.match(/(?:Заголовок|Title|Название).*?(?:Русский|Russian|RU).*?[:：]\s*(.+?)(?:\n|$)/i);
    const titleKkMatch = text.match(/(?:Заголовок|Title|Название).*?(?:Казахский|Kazakh|KK).*?[:：]\s*(.+?)(?:\n|$)/i);
    
    // Look for description patterns
    const descRuMatch = text.match(/(?:Описание|Description|Содержание).*?(?:Русский|Russian|RU).*?[:：]\s*(.+?)(?:\n\n|\n(?:Описание|Description|Категория|Category)|$)/is);
    const descKkMatch = text.match(/(?:Описание|Description|Содержание).*?(?:Казахский|Kazakh|KK).*?[:：]\s*(.+?)(?:\n\n|\n(?:Описание|Description|Категория|Category)|$)/is);
    
    // Look for category
    const categoryMatch = text.match(/(?:Категория|Category).*?[:：]\s*(roads|lighting|garbage|parks|transport|other)/i);

    if (titleRuMatch) result.titleRu = titleRuMatch[1].trim();
    if (titleKkMatch) result.titleKk = titleKkMatch[1].trim();
    if (descRuMatch) result.descriptionRu = descRuMatch[1].trim();
    if (descKkMatch) result.descriptionKk = descKkMatch[1].trim();
    if (categoryMatch) result.category = categoryMatch[1].toLowerCase();

    return result;
  };

  const handleDone = () => {
    if (suggestions && onApplySuggestions) {
      const parsed = parseAISuggestions(suggestions);
      onApplySuggestions(parsed);
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (userInput.trim().length < 10) {
      toast.error(
        language === "ru"
          ? "Опишите проблему подробнее (минимум 10 символов)"
          : "Мәселені толығырақ сипаттаңыз (кемінде 10 таңба)"
      );
      return;
    }

    try {
      const result = await getAssistanceMutation.mutateAsync({
        userInput: userInput.trim(),
        language,
      });
      
      setSuggestions(result.suggestions);
      toast.success(
        language === "ru"
          ? "Рекомендации получены!"
          : "Ұсыныстар алынды!"
      );
    } catch (error) {
      toast.error(
        language === "ru"
          ? "Ошибка получения рекомендаций"
          : "Ұсыныстарды алу қатесі"
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {language === "ru" ? "AI-помощник" : "AI-көмекші"}
              </h2>
              <p className="text-sm text-gray-600">
                {language === "ru"
                  ? "Помогу составить эффективное обращение"
                  : "Тиімді өтініш жасауға көмектесемін"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto p-6">
          {!suggestions ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {language === "ru"
                    ? "Опишите вашу проблему своими словами"
                    : "Мәселеңізді өз сөздеріңізбен сипаттаңыз"}
                </label>
                <textarea
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  rows={6}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder={
                    language === "ru"
                      ? "Например: На нашей улице уже неделю не горят фонари, темно и страшно ходить вечером..."
                      : "Мысалы: Біздің көшеде бір аптадан бері шамдар жанбайды, кешке жүру қараңғы және қорқынышты..."
                  }
                  disabled={getAssistanceMutation.isPending}
                />
              </div>

              <button
                type="submit"
                disabled={getAssistanceMutation.isPending || userInput.trim().length < 10}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
              >
                {getAssistanceMutation.isPending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {language === "ru" ? "Анализирую..." : "Талдауда..."}
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    {language === "ru" ? "Получить рекомендации" : "Ұсыныстар алу"}
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  <span className="font-semibold text-blue-900">
                    {language === "ru" ? "Рекомендации AI" : "AI ұсыныстары"}
                  </span>
                </div>
                <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                  {suggestions}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSuggestions("");
                    setUserInput("");
                  }}
                  className="flex-1 rounded-lg border-2 border-gray-300 px-6 py-3 text-base font-semibold text-gray-700 transition-all hover:bg-gray-50"
                >
                  {language === "ru" ? "Попробовать снова" : "Қайта байқап көру"}
                </button>
                <button
                  onClick={handleDone}
                  className="flex-1 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700"
                >
                  {language === "ru" ? "Готово" : "Дайын"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Helper Text */}
        {!suggestions && (
          <div className="border-t border-gray-200 bg-gray-50 p-4">
            <p className="text-xs text-gray-600">
              {language === "ru"
                ? "💡 Совет: Чем подробнее вы опишете проблему, тем лучше будут рекомендации"
                : "💡 Кеңес: Мәселені неғұрлым толық сипаттасаңыз, ұсыныстар соғұрлым жақсы болады"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
