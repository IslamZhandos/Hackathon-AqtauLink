import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock, Eye, Calendar, Loader2 } from "lucide-react";
import Markdown from "markdown-to-jsx";

export const Route = createFileRoute("/education/article/$articleId")({
  component: ArticleDetailPage,
});

function ArticleDetailPage() {
  const { articleId } = Route.useParams();
  const language = useLanguageStore((state) => state.language);
  const trpc = useTRPC();

  const articleQuery = useQuery(
    trpc.getArticle.queryOptions({
      id: parseInt(articleId),
    })
  );

  const article = articleQuery.data?.article;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-blue-50">
      <Header />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/education"
          className="mb-8 inline-flex items-center gap-2 text-green-600 hover:text-green-700"
        >
          <ArrowLeft className="h-5 w-5" />
          {t("common.back", language)}
        </Link>

        {articleQuery.isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-green-600" />
          </div>
        ) : !article ? (
          <div className="rounded-xl bg-white p-12 text-center shadow-lg">
            <p className="text-gray-600">
              {language === "ru" ? "Статья не найдена" : "Мақала табылмады"}
            </p>
          </div>
        ) : (
          <article className="rounded-2xl bg-white p-8 shadow-xl lg:p-12">
            {article.imageUrl && (
              <div className="mb-8 overflow-hidden rounded-xl">
                <img
                  src={article.imageUrl}
                  alt={language === "ru" ? article.titleRu : article.titleKk}
                  className="h-auto w-full"
                />
              </div>
            )}

            <div className="mb-6">
              <span className="inline-block rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-800">
                {t(`education.categories.${article.category}`, language)}
              </span>
            </div>

            <h1 className="mb-6 text-4xl font-bold text-gray-900">
              {language === "ru" ? article.titleRu : article.titleKk}
            </h1>

            <div className="mb-8 flex flex-wrap items-center gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                <span>
                  {article.readingTimeMinutes} {t("education.readingTime", language)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                <span>
                  {article.viewCount} {t("education.views", language)}
                </span>
              </div>
              {article.publishedAt && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  <span>
                    {new Date(article.publishedAt).toLocaleDateString(
                      language === "ru" ? "ru-RU" : "kk-KZ"
                    )}
                  </span>
                </div>
              )}
            </div>

            <div className="prose prose-lg max-w-none">
              <Markdown>
                {language === "ru" ? article.contentRu : article.contentKk}
              </Markdown>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
