import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useMutation } from "@tanstack/react-query";
import { User, Mail, Phone, Shield, LogOut, MessageSquare, Save } from "lucide-react";

export const Route = createFileRoute("/profile/")({
  component: ProfilePage,
});

const formSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

function ProfilePage() {
  const language = useLanguageStore((state) => state.language);
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const trpc = useTRPC();

  const updateProfileMutation = useMutation(
    trpc.updateProfile.mutationOptions()
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: user?.name || "",
      phone: user?.phone || "",
    },
  });

  useEffect(() => {
    if (!token) {
      navigate({ to: "/login" });
    }
  }, [token, navigate]);

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || "",
        phone: user.phone || "",
      });
    }
  }, [user, reset]);

  const onSubmit = async (data: FormData) => {
    if (!token) return;

    try {
      const result = await updateProfileMutation.mutateAsync({
        token,
        name: data.name,
        phone: data.phone,
      });
      setAuth(token, result);
      toast.success(t("auth.profile.success", language));
    } catch (error) {
      toast.error(t("auth.profile.error", language));
    }
  };

  const handleLogout = () => {
    clearAuth();
    toast.success(t("auth.logout.success", language));
    navigate({ to: "/" });
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {t("auth.profile.title", language)}
          </h1>
          <p className="mt-2 text-gray-600">
            {t("auth.profile.subtitle", language)}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Profile Info Card */}
          <div className="rounded-2xl bg-white p-6 shadow-xl lg:col-span-2">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("auth.profile.email", language)}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full rounded-lg border border-gray-300 bg-gray-50 py-3 pl-10 pr-4 text-gray-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("auth.profile.name", language)}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    {...register("name")}
                    className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder={language === "ru" ? "Ваше имя" : "Сіздің атыңыз"}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("auth.profile.phone", language)}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    {...register("phone")}
                    className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="+7 (XXX) XXX-XX-XX"
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("auth.profile.role", language)}
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={t(
                      `auth.profile.${user.role}`,
                      language
                    )}
                    disabled
                    className="w-full rounded-lg border border-gray-300 bg-gray-50 py-3 pl-10 pr-4 text-gray-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={updateProfileMutation.isPending}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl disabled:opacity-50"
              >
                {updateProfileMutation.isPending ? (
                  <>
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    {language === "ru" ? "Сохранение..." : "Сақталуда..."}
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5" />
                    {t("auth.profile.save", language)}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quick Actions Card */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                {language === "ru" ? "Быстрые действия" : "Жылдам әрекеттер"}
              </h2>
              <div className="space-y-3">
                <Link
                  to="/feedback/list"
                  search={{ myComplaints: true }}
                  className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 transition-all hover:border-blue-500 hover:bg-blue-50"
                >
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">
                    {t("auth.profile.myComplaints", language)}
                  </span>
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg border border-gray-200 p-4 transition-all hover:border-red-500 hover:bg-red-50"
                >
                  <LogOut className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-gray-700">
                    {t("auth.profile.logout", language)}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
