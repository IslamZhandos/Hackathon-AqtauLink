import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Lightbulb, Clock, Eye, Loader2, Sparkles } from "lucide-react";

export const Route = createFileRoute("/education/")({
  component: EducationPage,
});

function EducationPage() {
  const language = useLanguageStore((state) => state.language);
  const trpc = useTRPC();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [cursor, setCursor] = useState<number | undefined>(undefined);

  const articlesQuery = useQuery(
    trpc.listEducationalArticles.queryOptions({
      cursor,
      limit: 9,
      category: selectedCategory || undefined,
      publishedOnly: true,
    })
  );

  const tipsQuery = useQuery(
    trpc.listSustainabilityTips.queryOptions({
      category: selectedCategory || undefined,
      activeOnly: true,
      limit: 10,
    })
  );

  const categories = ["recycling", "energy", "water", "pollution", "biodiversity", "urban_planning"];

  const loadMore = () => {
    if (articlesQuery.data?.nextCursor) {
      setCursor(articlesQuery.data.nextCursor);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-blue-50">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="mb-12 text-center">
          <div className="mb-4 text-6xl">🌱</div>
          <h1 className="mb-4 text-4xl font-bold text-gray-900">
            {t("education.title", language)}
          </h1>
          <p className="text-xl text-gray-600">
            {t("education.subtitle", language)}
          </p>
        </div>

        {/* Category Filter */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              setSelectedCategory("");
              setCursor(undefined);
            }}
            className={`rounded-full px-6 py-2 text-sm font-medium transition-all ${
              selectedCategory === ""
                ? "bg-gradient-to-r from-green-600 to-teal-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t("education.allCategories", language)}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setCursor(undefined);
              }}
              className={`rounded-full px-6 py-2 text-sm font-medium transition-all ${
                selectedCategory === cat
                  ? "bg-gradient-to-r from-green-600 to-teal-600 text-white shadow-lg"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {t(`education.categories.${cat}`, language)}
            </button>
          ))}
        </div>

        {/* Daily Tip Section */}
        {tipsQuery.data?.tips && tipsQuery.data.tips.length > 0 && (
          <div className="mb-12 rounded-2xl bg-gradient-to-r from-yellow-400 to-orange-500 p-8 text-white shadow-2xl">
            <div className="mb-4 flex items-center gap-3">
              <Sparkles className="h-8 w-8" />
              <h2 className="text-2xl font-bold">
                {t("education.dailyTip", language)}
              </h2>
            </div>
            <div className="flex items-start gap-4">
              <span className="text-5xl">{tipsQuery.data.tips[0].iconEmoji}</span>
              <p className="text-lg">
                {language === "ru"
                  ? tipsQuery.data.tips[0].textRu
                  : tipsQuery.data.tips[0].textKk}
              </p>
            </div>
          </div>
        )}

        {/* Articles Grid */}
        <div className="mb-12">
          <div className="mb-6 flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-green-600" />
            <h2 className="text-3xl font-bold text-gray-900">
              {t("education.articles", language)}
            </h2>
          </div>

          {articlesQuery.isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-12 w-12 animate-spin text-green-600" />
            </div>
          ) : articlesQuery.data?.articles.length === 0 ? (
            <div className="rounded-xl bg-white p-12 text-center shadow-lg">
              <p className="text-gray-600">{t("education.noArticles", language)}</p>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articlesQuery.data?.articles.map((article: any) => (
                  <Link
                    key={article.id}
                    to={`/education/article/${article.id}`}
                    className="group overflow-hidden rounded-2xl bg-white shadow-lg transition-all hover:scale-105 hover:shadow-2xl"
                  >
                    {article.imageUrl ? (
                      <div className="aspect-[16/9] overflow-hidden">
                        <img
                          src={article.imageUrl}
                          alt={language === "ru" ? article.titleRu : article.titleKk}
                          className="h-full w-full object-cover transition-transform group-hover:scale-110"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-green-100 to-teal-100">
                        <BookOpen className="h-16 w-16 text-green-600" />
                      </div>
                    )}

                    <div className="p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                          {t(`education.categories.${article.category}`, language)}
                        </span>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Clock className="h-4 w-4" />
                          <span>
                            {article.readingTimeMinutes} {t("education.readingTime", language)}
                          </span>
                        </div>
                      </div>

                      <h3 className="mb-2 text-xl font-bold text-gray-900 line-clamp-2">
                        {language === "ru" ? article.titleRu : article.titleKk}
                      </h3>

                      <p className="mb-4 text-sm text-gray-600 line-clamp-3">
                        {language === "ru" ? article.excerptRu : article.excerptKk}
                      </p>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Eye className="h-4 w-4" />
                          <span>
                            {article.viewCount} {t("education.views", language)}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-green-600">
                          {t("education.readMore", language)} →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {articlesQuery.data?.nextCursor && (
                <div className="mt-8 text-center">
                  <button
                    onClick={loadMore}
                    className="rounded-lg bg-white px-8 py-3 text-sm font-semibold text-gray-700 shadow-lg transition-all hover:bg-gray-50 hover:shadow-xl"
                  >
                    {t("feedback.list.loadMore", language)}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Tips Grid */}
        <div>
          <div className="mb-6 flex items-center gap-3">
            <Lightbulb className="h-8 w-8 text-yellow-600" />
            <h2 className="text-3xl font-bold text-gray-900">
              {t("education.tips", language)}
            </h2>
          </div>

          {tipsQuery.isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-12 w-12 animate-spin text-yellow-600" />
            </div>
          ) : tipsQuery.data?.tips.length === 0 ? (
            <div className="rounded-xl bg-white p-12 text-center shadow-lg">
              <p className="text-gray-600">{t("education.noTips", language)}</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tipsQuery.data?.tips.map((tip: any) => (
                <div
                  key={tip.id}
                  className="flex items-start gap-4 rounded-xl bg-white p-6 shadow-lg transition-all hover:shadow-xl"
                >
                  <span className="text-4xl">{tip.iconEmoji}</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {language === "ru" ? tip.textRu : tip.textKk}
                    </p>
                    <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                      {t(`education.categories.${tip.category}`, language)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
