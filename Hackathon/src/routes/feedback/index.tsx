import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import toast from "react-hot-toast";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Upload, X, MapPin, Send, List, Sparkles } from "lucide-react";
import { ComplaintChatbot } from "~/components/ComplaintChatbot";

export const Route = createFileRoute("/feedback/")({
  component: FeedbackForm,
});

const formSchema = z.object({
  titleRu: z.string().min(5, "Минимум 5 символов"),
  titleKk: z.string().min(5, "Кемінде 5 таңба"),
  descriptionRu: z.string().min(20, "Минимум 20 символов"),
  descriptionKk: z.string().min(20, "Кемінде 20 таңба"),
  category: z.string().min(1, "Выберите категорию"),
  address: z.string().min(5, "Минимум 5 символов"),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email("Неверный email").optional().or(z.literal("")),
});

type FormData = z.infer<typeof formSchema>;

function FeedbackForm() {
  const language = useLanguageStore((state) => state.language);
  const token = useAuthStore((state) => state.token);
  const trpc = useTRPC();
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showChatbot, setShowChatbot] = useState(false);

  const minioBaseUrlQuery = useQuery(trpc.getMinioBaseUrl.queryOptions());
  const generateUploadUrlMutation = useMutation(
    trpc.generatePhotoUploadUrl.mutationOptions()
  );
  const createComplaintMutation = useMutation(
    trpc.createComplaint.mutationOptions()
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });

  const categories = [
    "roads",
    "lighting",
    "garbage",
    "parks",
    "transport",
    "other",
  ];

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (uploadedPhotos.length + files.length > 3) {
      toast.error(
        language === "ru"
          ? "Максимум 3 фотографии"
          : "Максимум 3 фотосурет"
      );
      return;
    }

    setUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Generate presigned URL
        const { uploadUrl, objectName } = await generateUploadUrlMutation.mutateAsync({
          fileName: file.name,
          fileType: file.type,
        });

        // Upload file to MinIO
        await fetch(uploadUrl, {
          method: "PUT",
          body: file,
          headers: {
            "Content-Type": file.type,
          },
        });

        // Construct the public URL
        const baseUrl = minioBaseUrlQuery.data?.baseUrl || "";
        const photoUrl = `${baseUrl}/complaints/${objectName}`;
        setUploadedPhotos((prev) => [...prev, photoUrl]);
      }
      
      toast.success(
        language === "ru" ? "Фото загружены" : "Фотосуреттер жүктелді"
      );
    } catch (error) {
      toast.error(
        language === "ru" ? "Ошибка загрузки фото" : "Фото жүктеу қатесі"
      );
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    setUploadedPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApplySuggestions = (suggestions: {
    titleRu?: string;
    titleKk?: string;
    descriptionRu?: string;
    descriptionKk?: string;
    category?: string;
  }) => {
    if (suggestions.titleRu) setValue("titleRu", suggestions.titleRu);
    if (suggestions.titleKk) setValue("titleKk", suggestions.titleKk);
    if (suggestions.descriptionRu) setValue("descriptionRu", suggestions.descriptionRu);
    if (suggestions.descriptionKk) setValue("descriptionKk", suggestions.descriptionKk);
    if (suggestions.category) setValue("category", suggestions.category);
    
    toast.success(
      language === "ru"
        ? "Рекомендации применены к форме!"
        : "Ұсыныстар формаға қолданылды!"
    );
  };

  const onSubmit = async (data: FormData) => {
    try {
      await createComplaintMutation.mutateAsync({
        token: token || undefined,
        ...data,
        photoUrls: uploadedPhotos,
        contactEmail: data.contactEmail || undefined,
      });

      toast.success(t("feedback.success", language));
      reset();
      setUploadedPhotos([]);
    } catch (error) {
      toast.error(t("feedback.error", language));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {t("feedback.title", language)}
            </h1>
            <p className="mt-2 text-gray-600">
              {t("feedback.subtitle", language)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowChatbot(true)}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-sm font-medium text-white shadow-lg transition-all hover:from-purple-700 hover:to-pink-700"
            >
              <Sparkles className="h-4 w-4" />
              {language === "ru" ? "AI-помощник" : "AI-көмекші"}
            </button>
            <Link
              to="/feedback/list"
              className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50"
            >
              <List className="h-4 w-4" />
              {t("feedback.viewComplaints", language)}
            </Link>
          </div>
        </div>

        {showChatbot && (
          <ComplaintChatbot 
            onClose={() => setShowChatbot(false)}
            onApplySuggestions={handleApplySuggestions}
          />
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-2xl bg-white p-8 shadow-xl"
        >
          {/* Bilingual Title Fields */}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("feedback.form.titleRu", language)}
              </label>
              <input
                type="text"
                {...register("titleRu")}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Например: Яма на дороге" : "Мысалы: Жолдағы шұңқыр"}
              />
              {errors.titleRu && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.titleRu.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("feedback.form.titleKk", language)}
              </label>
              <input
                type="text"
                {...register("titleKk")}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Например: Жолдағы шұңқыр" : "Мысалы: Жолдағы шұңқыр"}
              />
              {errors.titleKk && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.titleKk.message}
                </p>
              )}
            </div>
          </div>

          {/* Bilingual Description Fields */}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("feedback.form.descriptionRu", language)}
              </label>
              <textarea
                {...register("descriptionRu")}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Подробное описание проблемы..." : "Мәселенің толық сипаттамасы..."}
              />
              {errors.descriptionRu && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.descriptionRu.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("feedback.form.descriptionKk", language)}
              </label>
              <textarea
                {...register("descriptionKk")}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Мәселенің толық сипаттамасы..." : "Мәселенің толық сипаттамасы..."}
              />
              {errors.descriptionKk && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.descriptionKk.message}
                </p>
              )}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("feedback.form.category", language)}
            </label>
            <select
              {...register("category")}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">
                {language === "ru" ? "Выберите категорию" : "Санатты таңдаңыз"}
              </option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`feedback.categories.${cat}`, language)}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-sm text-red-600">
                {errors.category.message}
              </p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("feedback.form.address", language)}
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                {...register("address")}
                className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "ул. Примерная, 123" : "Мысалы көшесі, 123"}
              />
            </div>
            {errors.address && (
              <p className="mt-1 text-sm text-red-600">
                {errors.address.message}
              </p>
            )}
          </div>

          {/* Photo Upload */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("feedback.form.photos", language)} ({uploadedPhotos.length}/3)
            </label>
            <div className="space-y-4">
              {uploadedPhotos.length < 3 && (
                <label className="flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-8 transition-colors hover:border-blue-500 hover:bg-blue-50">
                  <div className="text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-600">
                      {language === "ru"
                        ? "Нажмите для загрузки фото"
                        : "Фото жүктеу үшін басыңыз"}
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              )}

              {uploadedPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-4">
                  {uploadedPhotos.map((url, index) => (
                    <div key={index} className="relative">
                      <img
                        src={url}
                        alt={`Upload ${index + 1}`}
                        className="h-32 w-full rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white shadow-lg hover:bg-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Optional Contact Fields */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="mb-4 text-lg font-medium text-gray-900">
              {language === "ru"
                ? "Контактная информация (необязательно)"
                : "Байланыс ақпараты (міндетті емес)"}
            </h3>
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("feedback.form.contactName", language)}
                </label>
                <input
                  type="text"
                  {...register("contactName")}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("feedback.form.contactPhone", language)}
                </label>
                <input
                  type="tel"
                  {...register("contactPhone")}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("feedback.form.contactEmail", language)}
                </label>
                <input
                  type="email"
                  {...register("contactEmail")}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                {errors.contactEmail && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.contactEmail.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={createComplaintMutation.isPending || uploading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl disabled:opacity-50"
          >
            {createComplaintMutation.isPending ? (
              <>
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {t("feedback.form.submitting", language)}
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                {t("feedback.form.submit", language)}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
