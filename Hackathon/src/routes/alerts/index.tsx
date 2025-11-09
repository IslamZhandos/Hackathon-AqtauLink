import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import {
  Filter,
  AlertTriangle,
  Newspaper,
  Calendar as CalendarIcon,
  Clock,
} from "lucide-react";

export const Route = createFileRoute("/alerts/")({
  component: AlertsPage,
});

function AlertsPage() {
  const language = useLanguageStore((state) => state.language);
  const trpc = useTRPC();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [cursor, setCursor] = useState<number | undefined>(undefined);

  const notificationsQuery = useQuery(
    trpc.listNotifications.queryOptions({
      cursor,
      limit: 10,
      category: selectedCategory || undefined,
    })
  );

  const categories = ["news", "warning", "event"];

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case "high":
        return "border-l-red-500 bg-red-50";
      case "normal":
        return "border-l-blue-500 bg-blue-50";
      case "low":
        return "border-l-gray-500 bg-gray-50";
      default:
        return "border-l-gray-500 bg-gray-50";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "warning":
        return AlertTriangle;
      case "news":
        return Newspaper;
      case "event":
        return CalendarIcon;
      default:
        return Newspaper;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "warning":
        return "bg-red-100 text-red-800";
      case "news":
        return "bg-blue-100 text-blue-800";
      case "event":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const loadMore = () => {
    if (notificationsQuery.data?.nextCursor) {
      setCursor(notificationsQuery.data.nextCursor);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {t("alerts.title", language)}
          </h1>
          <p className="mt-2 text-gray-600">{t("alerts.subtitle", language)}</p>
        </div>

        {/* Filter */}
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-xl bg-white p-6 shadow-lg">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              {t("alerts.filterByCategory", language)}:
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setSelectedCategory("");
                setCursor(undefined);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                selectedCategory === ""
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {t("alerts.categories.all", language)}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setCursor(undefined);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  selectedCategory === cat
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {t(`alerts.categories.${cat}`, language)}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications List */}
        {notificationsQuery.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : notificationsQuery.data?.notifications.length === 0 ? (
          <div className="rounded-xl bg-white p-12 text-center shadow-lg">
            <p className="text-gray-600">
              {t("alerts.noNotifications", language)}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {notificationsQuery.data?.notifications.map((notification) => {
                const CategoryIcon = getCategoryIcon(notification.category);
                return (
                  <div
                    key={notification.id}
                    className={`rounded-xl border-l-4 bg-white p-6 shadow-lg transition-all hover:shadow-xl ${getImportanceColor(notification.importance)}`}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`rounded-lg p-3 ${getCategoryColor(notification.category)}`}
                      >
                        <CategoryIcon className="h-6 w-6" />
                      </div>

                      <div className="flex-1">
                        <div className="mb-2 flex items-start justify-between">
                          <h3 className="text-xl font-semibold text-gray-900">
                            {language === "ru"
                              ? notification.titleRu
                              : notification.titleKk}
                          </h3>
                          {notification.importance === "high" && (
                            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                              {t("alerts.importance.high", language)}
                            </span>
                          )}
                        </div>

                        <p className="mb-4 text-gray-700">
                          {language === "ru"
                            ? notification.contentRu
                            : notification.contentKk}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span>
                              {new Date(notification.createdAt).toLocaleString(
                                language === "ru" ? "ru-RU" : "kk-KZ",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${getCategoryColor(notification.category)}`}
                          >
                            {t(`alerts.categories.${notification.category}`, language)}
                          </span>

                          {notification.district && (
                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800">
                              {notification.district}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {notificationsQuery.data?.nextCursor && (
              <div className="mt-8 text-center">
                <button
                  onClick={loadMore}
                  className="rounded-lg bg-white px-8 py-3 text-sm font-semibold text-gray-700 shadow-lg transition-all hover:bg-gray-50 hover:shadow-xl"
                >
                  {t("alerts.loadMore", language)}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
