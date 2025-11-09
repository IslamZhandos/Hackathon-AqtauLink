import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Users,
  FileText,
  TrendingUp,
  Award,
  AlertCircle,
  Loader2,
  Crown,
} from "lucide-react";

export const Route = createFileRoute("/analytics/")({
  component: AnalyticsDashboardPage,
});

function AnalyticsDashboardPage() {
  const language = useLanguageStore((state) => state.language);
  const token = useAuthStore((state) => state.token);
  const isAdmin = useAuthStore((state) => state.isAdmin());
  const trpc = useTRPC();

  const analyticsQuery = useQuery(
    trpc.getAnalyticsDashboard.queryOptions(
      { token: token! },
      { enabled: !!token && isAdmin }
    )
  );

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
          <div className="text-center">
            <AlertCircle className="mx-auto mb-6 h-24 w-24 text-red-500" />
            <h1 className="mb-4 text-3xl font-bold text-gray-900">
              {language === "ru" ? "Доступ запрещен" : "Қол жеткізу тыйым салынған"}
            </h1>
            <p className="mb-8 text-lg text-gray-600">
              {language === "ru"
                ? "Эта страница доступна только администраторам"
                : "Бұл бет тек әкімшілерге қолжетімді"}
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700"
            >
              {t("common.back", language)}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const data = analyticsQuery.data;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="mb-2 text-4xl font-bold text-gray-900">
            {t("analytics.title", language)}
          </h1>
          <p className="text-xl text-gray-600">
            {t("analytics.subtitle", language)}
          </p>
        </div>

        {analyticsQuery.isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
          </div>
        ) : (
          <>
            {/* Overview Stats */}
            <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <FileText className="h-8 w-8" />
                  <span className="text-3xl font-bold">{data?.overview.totalComplaints || 0}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("analytics.totalComplaints", language)}
                </p>
                <p className="mt-2 text-xs opacity-75">
                  {data?.overview.complaintsInPeriod || 0} {t("analytics.last30Days", language)}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-green-500 to-teal-600 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Users className="h-8 w-8" />
                  <span className="text-3xl font-bold">{data?.overview.totalUsers || 0}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("analytics.totalUsers", language)}
                </p>
                <p className="mt-2 text-xs opacity-75">
                  {data?.overview.activeUsersCount || 0} {t("analytics.activeUsers", language)}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-600 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Award className="h-8 w-8" />
                  <span className="text-3xl font-bold">
                    {data?.overview.totalPointsDistributed || 0}
                  </span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("analytics.pointsDistributed", language)}
                </p>
                <p className="mt-2 text-xs opacity-75">
                  {data?.overview.achievementsUnlocked || 0}{" "}
                  {t("analytics.achievementsUnlocked", language)}
                </p>
              </div>
            </div>

            {/* Complaints by Category */}
            <div className="mb-8 rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-indigo-600" />
                <h2 className="text-2xl font-bold text-gray-900">
                  {t("analytics.complaintsByCategory", language)}
                </h2>
              </div>
              <div className="space-y-4">
                {data?.complaintsByCategory.map((item: any) => {
                  const total = data.complaintsByCategory.reduce(
                    (sum: number, cat: any) => sum + cat._count,
                    0
                  );
                  const percentage = ((item._count / total) * 100).toFixed(1);

                  return (
                    <div key={item.category}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-medium text-gray-900">
                          {t(`feedback.categories.${item.category}`, language)}
                        </span>
                        <span className="text-sm text-gray-600">
                          {item._count} ({percentage}%)
                        </span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Complaints by Status */}
            <div className="mb-8 rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center gap-3">
                <TrendingUp className="h-6 w-6 text-green-600" />
                <h2 className="text-2xl font-bold text-gray-900">
                  {t("analytics.complaintsByStatus", language)}
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {data?.complaintsByStatus.map((item: any) => (
                  <div
                    key={item.status}
                    className="rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 p-6"
                  >
                    <p className="mb-2 text-3xl font-bold text-gray-900">{item._count}</p>
                    <p className="text-sm font-medium text-gray-600">
                      {t(`feedback.status.${item.status}`, language)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Community Averages */}
            <div className="mb-8 rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="mb-6 text-2xl font-bold text-gray-900">
                {t("analytics.communityAverages", language)}
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="mb-2 text-2xl font-bold text-blue-900">
                    {data?.communityAverages._avg.totalPoints?.toFixed(0) || 0}
                  </p>
                  <p className="text-sm text-blue-700">{t("analytics.avgPoints", language)}</p>
                </div>
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="mb-2 text-2xl font-bold text-green-900">
                    {data?.communityAverages._avg.complaintsCreated?.toFixed(1) || 0}
                  </p>
                  <p className="text-sm text-green-700">
                    {t("analytics.avgComplaints", language)}
                  </p>
                </div>
                <div className="rounded-xl bg-purple-50 p-4">
                  <p className="mb-2 text-2xl font-bold text-purple-900">
                    {data?.communityAverages._avg.challengesCompleted?.toFixed(1) || 0}
                  </p>
                  <p className="text-sm text-purple-700">
                    {t("analytics.avgChallenges", language)}
                  </p>
                </div>
                <div className="rounded-xl bg-orange-50 p-4">
                  <p className="mb-2 text-2xl font-bold text-orange-900">
                    {data?.communityAverages._avg.votesGiven?.toFixed(1) || 0}
                  </p>
                  <p className="text-sm text-orange-700">
                    {language === "ru" ? "Ср. голосов" : "Орт. дауыстар"}
                  </p>
                </div>
              </div>
            </div>

            {/* Top Contributors */}
            <div className="mb-8 rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center gap-3">
                <Crown className="h-6 w-6 text-yellow-600" />
                <h2 className="text-2xl font-bold text-gray-900">
                  {t("rewards.topContributors", language)}
                </h2>
              </div>
              <div className="space-y-3">
                {data?.topContributors.map((user: any, index: number) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-4 rounded-lg bg-gray-50 p-4"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 font-bold text-white">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {user.user.name || user.user.email}
                      </p>
                      <p className="text-sm text-gray-600">
                        {user.totalPoints} {t("rewards.points", language)} •{" "}
                        {user.challengesCompleted} {t("rewards.challengesCompleted", language)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Popular Complaints */}
            <div className="rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="mb-6 text-2xl font-bold text-gray-900">
                {t("analytics.popularComplaints", language)}
              </h2>
              <div className="space-y-4">
                {data?.popularComplaints.map((complaint: any) => (
                  <div
                    key={complaint.id}
                    className="rounded-lg border-2 border-gray-200 p-4 hover:border-indigo-500"
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <h3 className="font-semibold text-gray-900">
                        {language === "ru" ? complaint.titleRu : complaint.titleKk}
                      </h3>
                      <span className="text-sm font-bold text-green-600">
                        👍 {complaint.upvotes}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                        {t(`feedback.categories.${complaint.category}`, language)}
                      </span>
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
                        {t(`feedback.status.${complaint.status}`, language)}
                      </span>
                      <span className="text-xs">
                        {new Date(complaint.createdAt).toLocaleDateString(
                          language === "ru" ? "ru-RU" : "kk-KZ"
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
