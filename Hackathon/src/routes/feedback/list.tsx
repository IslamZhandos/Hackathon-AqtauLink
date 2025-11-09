import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Filter, MapPin, Calendar, ImageIcon, Plus, User, ThumbsUp, ThumbsDown } from "lucide-react";
import toast from "react-hot-toast";

export const Route = createFileRoute("/feedback/list")({
  component: ComplaintsList,
});

function ComplaintsList() {
  const language = useLanguageStore((state) => state.language);
  const user = useAuthStore((state) => state.user);
  const trpc = useTRPC();
  const token = useAuthStore((state) => state.token);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [showMyComplaints, setShowMyComplaints] = useState(false);
  const [cursor, setCursor] = useState<number | undefined>(undefined);

  const voteOnComplaintMutation = useMutation(
    trpc.voteOnComplaint.mutationOptions()
  );

  const complaintsQuery = useQuery(
    trpc.listComplaints.queryOptions({
      cursor,
      limit: 12,
      category: selectedCategory || undefined,
      status: selectedStatus || undefined,
      userId: showMyComplaints && user ? user.id : undefined,
    })
  );

  const categories = ["roads", "lighting", "garbage", "parks", "transport", "other"];
  const statuses = ["received", "in_progress", "completed"];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "received":
        return "bg-blue-100 text-blue-800";
      case "in_progress":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getUpvoteBackgroundColor = (upvotes: number) => {
    if (upvotes >= 50) {
      return "bg-red-50 border-red-200";
    } else if (upvotes >= 25) {
      return "bg-yellow-50 border-yellow-200";
    }
    return "bg-white border-gray-200";
  };

  const handleVote = async (complaintId: number, voteType: "upvote" | "downvote") => {
    if (!token) {
      toast.error(
        language === "ru"
          ? "Войдите в систему для голосования"
          : "Дауыс беру үшін жүйеге кіріңіз"
      );
      return;
    }

    try {
      await voteOnComplaintMutation.mutateAsync({
        token,
        complaintId,
        voteType,
      });
      
      // Refetch complaints to show updated vote counts
      await complaintsQuery.refetch();
      
      toast.success(
        language === "ru" ? "Голос учтен" : "Дауыс есепке алынды"
      );
    } catch (error) {
      toast.error(
        language === "ru" ? "Ошибка голосования" : "Дауыс беру қатесі"
      );
    }
  };

  const loadMore = () => {
    if (complaintsQuery.data?.nextCursor) {
      setCursor(complaintsQuery.data.nextCursor);
    }
  };

  const handleMyComplaintsToggle = () => {
    setShowMyComplaints(!showMyComplaints);
    setCursor(undefined);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {t("feedback.list.title", language)}
            </h1>
          </div>
          <Link
            to="/feedback"
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t("feedback.newComplaint", language)}
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-8 flex flex-wrap gap-4 rounded-xl bg-white p-6 shadow-lg">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              {t("common.filter", language)}:
            </span>
          </div>

          {user && (
            <button
              onClick={handleMyComplaintsToggle}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                showMyComplaints
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <User className="h-4 w-4" />
              {t("feedback.list.myComplaints", language)}
            </button>
          )}

          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCursor(undefined);
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">
              {t("feedback.list.all", language)} - {t("feedback.list.filterByCategory", language)}
            </option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {t(`feedback.categories.${cat}`, language)}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCursor(undefined);
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">
              {t("feedback.list.all", language)} - {t("feedback.list.filterByStatus", language)}
            </option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {t(`feedback.status.${status}`, language)}
              </option>
            ))}
          </select>
        </div>

        {/* Complaints Grid */}
        {complaintsQuery.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : complaintsQuery.data?.complaints.length === 0 ? (
          <div className="rounded-xl bg-white p-12 text-center shadow-lg">
            <p className="text-gray-600">{t("feedback.list.noComplaints", language)}</p>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {complaintsQuery.data?.complaints.map((complaint) => (
                <div
                  key={complaint.id}
                  className={`group overflow-hidden rounded-xl shadow-lg transition-all hover:scale-105 hover:shadow-2xl border-2 ${getUpvoteBackgroundColor(complaint.upvotes)}`}
                >
                  {complaint.photoUrls.length > 0 ? (
                    <div className="aspect-[16/9] overflow-hidden">
                      <img
                        src={complaint.photoUrls[0]}
                        alt={language === "ru" ? complaint.titleRu : complaint.titleKk}
                        className="h-full w-full object-cover transition-transform group-hover:scale-110"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                      <ImageIcon className="h-16 w-16 text-gray-400" />
                    </div>
                  )}

                  <div className="p-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(complaint.status)}`}
                      >
                        {t(`feedback.status.${complaint.status}`, language)}
                      </span>
                      <span className="text-xs text-gray-500">
                        #{complaint.id}
                      </span>
                    </div>

                    <h3 className="mb-2 text-lg font-semibold text-gray-900 line-clamp-2">
                      {language === "ru" ? complaint.titleRu : complaint.titleKk}
                    </h3>

                    <p className="mb-4 text-sm text-gray-600 line-clamp-2">
                      {language === "ru" ? complaint.descriptionRu : complaint.descriptionKk}
                    </p>

                    <div className="space-y-2 text-xs text-gray-500">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span className="line-clamp-1">{complaint.address}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {new Date(complaint.createdAt).toLocaleDateString(
                            language === "ru" ? "ru-RU" : "kk-KZ"
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">
                        {t(`feedback.categories.${complaint.category}`, language)}
                      </span>
                      {complaint.photoUrls.length > 1 && (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-800">
                          +{complaint.photoUrls.length - 1} {language === "ru" ? "фото" : "фото"}
                        </span>
                      )}
                    </div>

                    {/* Voting Section */}
                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleVote(complaint.id, "upvote")}
                          className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-green-100 text-green-700"
                          disabled={voteOnComplaintMutation.isPending}
                        >
                          <ThumbsUp className="h-4 w-4" />
                          <span>{complaint.upvotes}</span>
                        </button>
                        <button
                          onClick={() => handleVote(complaint.id, "downvote")}
                          className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-red-100 text-red-700"
                          disabled={voteOnComplaintMutation.isPending}
                        >
                          <ThumbsDown className="h-4 w-4" />
                          <span>{complaint.downvotes}</span>
                        </button>
                      </div>
                      {complaint.upvotes >= 25 && (
                        <span className="text-xs font-semibold text-orange-600">
                          {language === "ru" ? "🔥 Популярно" : "🔥 Танымал"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {complaintsQuery.data?.nextCursor && (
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
    </div>
  );
}
