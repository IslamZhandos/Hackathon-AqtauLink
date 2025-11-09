import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Award, Flame, TrendingUp, Lock, Crown, Medal, Star, Loader2 } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/rewards/")({
  component: RewardsPage,
});

function RewardsPage() {
  const language = useLanguageStore((state) => state.language);
  const token = useAuthStore((state) => state.token);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());
  const trpc = useTRPC();
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const userStatsQuery = useQuery(
    trpc.getUserStats.queryOptions(
      { token: token! },
      { enabled: isAuthenticated }
    )
  );

  const achievementsQuery = useQuery(
    trpc.listAchievements.queryOptions({
      category: selectedCategory || undefined,
      activeOnly: true,
    })
  );

  const leaderboardQuery = useQuery(
    trpc.getLeaderboardByPoints.queryOptions({ limit: 10 })
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
          <div className="text-center">
            <Trophy className="mx-auto mb-6 h-24 w-24 text-yellow-500" />
            <h1 className="mb-4 text-3xl font-bold text-gray-900">
              {t("rewards.title", language)}
            </h1>
            <p className="mb-8 text-lg text-gray-600">
              {language === "ru"
                ? "Войдите в систему, чтобы увидеть свои награды и достижения"
                : "Сыйлықтарыңыз бен жетістіктеріңізді көру үшін жүйеге кіріңіз"}
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-3 text-lg font-semibold text-white shadow-lg transition-all hover:from-purple-700 hover:to-pink-700"
            >
              {t("nav.login", language)}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = userStatsQuery.data?.stats;
  const userAchievements = userStatsQuery.data?.achievements || [];
  const recentTransactions = userStatsQuery.data?.recentTransactions || [];
  const allAchievements = achievementsQuery.data?.achievements || [];
  const topUsers = leaderboardQuery.data?.topUsers || [];

  const userRank = topUsers.findIndex((u) => u.userId === stats?.userId) + 1;

  const categories = ["engagement", "eco_challenges", "streaks", "community"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-gray-900">
            {t("rewards.title", language)}
          </h1>
          <p className="text-xl text-gray-600">
            {t("rewards.subtitle", language)}
          </p>
        </div>

        {userStatsQuery.isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Trophy className="h-8 w-8" />
                  <span className="text-3xl font-bold">{stats?.totalPoints || 0}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("rewards.totalPoints", language)}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-red-400 to-pink-500 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Flame className="h-8 w-8" />
                  <span className="text-3xl font-bold">{stats?.currentStreak || 0}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("rewards.currentStreak", language)}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-purple-400 to-indigo-500 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <Award className="h-8 w-8" />
                  <span className="text-3xl font-bold">{userAchievements.length}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("rewards.achievements", language)}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-green-400 to-teal-500 p-6 text-white shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <TrendingUp className="h-8 w-8" />
                  <span className="text-3xl font-bold">#{userRank || "—"}</span>
                </div>
                <p className="text-sm font-medium opacity-90">
                  {t("rewards.rank", language)}
                </p>
              </div>
            </div>

            {/* Detailed Stats */}
            <div className="mb-8 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-xl">
                <h2 className="mb-4 text-2xl font-bold text-gray-900">
                  {t("rewards.stats", language)}
                </h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">
                      {t("rewards.complaintsCreated", language)}
                    </span>
                    <span className="text-2xl font-bold text-gray-900">
                      {stats?.complaintsCreated || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">
                      {t("rewards.votesGiven", language)}
                    </span>
                    <span className="text-2xl font-bold text-gray-900">
                      {stats?.votesGiven || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">
                      {t("rewards.challengesCompleted", language)}
                    </span>
                    <span className="text-2xl font-bold text-gray-900">
                      {stats?.challengesCompleted || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">
                      {t("rewards.longestStreak", language)}
                    </span>
                    <span className="text-2xl font-bold text-gray-900">
                      {stats?.longestStreak || 0} {t("rewards.daysInARow", language)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-xl">
                <h2 className="mb-4 text-2xl font-bold text-gray-900">
                  {t("rewards.history", language)}
                </h2>
                <div className="space-y-3">
                  {recentTransactions.length === 0 ? (
                    <p className="text-center text-gray-500">
                      {language === "ru"
                        ? "Пока нет начислений"
                        : "Әзірше есептелулер жоқ"}
                    </p>
                  ) : (
                    recentTransactions.slice(0, 5).map((transaction: any) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between rounded-lg bg-gray-50 p-3"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            +{transaction.points} {t("rewards.points", language)}
                          </p>
                          <p className="text-sm text-gray-600">
                            {t(`rewards.reason.${transaction.reason}`, language)}
                          </p>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(transaction.createdAt).toLocaleDateString(
                            language === "ru" ? "ru-RU" : "kk-KZ"
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Achievements */}
            <div className="mb-8 rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">
                  {t("rewards.achievements", language)}
                </h2>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                >
                  <option value="">
                    {t("education.allCategories", language)}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`rewards.categories.${cat}`, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {allAchievements.map((achievement: any) => {
                  const isUnlocked = userAchievements.some(
                    (ua: any) => ua.achievementId === achievement.id
                  );

                  return (
                    <div
                      key={achievement.id}
                      className={`rounded-xl border-2 p-4 transition-all ${
                        isUnlocked
                          ? "border-yellow-400 bg-gradient-to-br from-yellow-50 to-orange-50 shadow-lg"
                          : "border-gray-200 bg-gray-50 opacity-60"
                      }`}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <span className="text-4xl">{achievement.iconEmoji}</span>
                        {isUnlocked ? (
                          <Award className="h-6 w-6 text-yellow-600" />
                        ) : (
                          <Lock className="h-6 w-6 text-gray-400" />
                        )}
                      </div>
                      <h3 className="mb-1 font-bold text-gray-900">
                        {language === "ru" ? achievement.nameRu : achievement.nameKk}
                      </h3>
                      <p className="mb-2 text-sm text-gray-600">
                        {language === "ru"
                          ? achievement.descriptionRu
                          : achievement.descriptionKk}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-purple-600">
                          {t(`rewards.categories.${achievement.category}`, language)}
                        </span>
                        <span className="text-sm font-bold text-yellow-600">
                          +{achievement.pointsReward} {t("rewards.points", language)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Leaderboard */}
            <div className="rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="mb-6 text-2xl font-bold text-gray-900">
                {t("rewards.topContributors", language)}
              </h2>
              <div className="space-y-3">
                {topUsers.map((user: any, index: number) => (
                  <div
                    key={user.id}
                    className={`flex items-center gap-4 rounded-lg p-4 ${
                      index === 0
                        ? "bg-gradient-to-r from-yellow-100 to-yellow-50"
                        : index === 1
                        ? "bg-gradient-to-r from-gray-100 to-gray-50"
                        : index === 2
                        ? "bg-gradient-to-r from-orange-100 to-orange-50"
                        : "bg-gray-50"
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white font-bold text-gray-900 shadow-md">
                      {index === 0 ? (
                        <Crown className="h-7 w-7 text-yellow-500" />
                      ) : index === 1 ? (
                        <Medal className="h-7 w-7 text-gray-400" />
                      ) : index === 2 ? (
                        <Star className="h-7 w-7 text-orange-500" />
                      ) : (
                        index + 1
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {user.user.name || user.user.email}
                      </p>
                      <p className="text-sm text-gray-600">
                        {user.challengesCompleted} {t("rewards.challengesCompleted", language)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">
                        {user.totalPoints}
                      </p>
                      <p className="text-xs text-gray-600">
                        {t("rewards.points", language)}
                      </p>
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
