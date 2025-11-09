import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
import { useMutation } from "@tanstack/react-query";
import { MapPin, Send, Calendar, ExternalLink, Image, ArrowLeft } from "lucide-react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

export const Route = createFileRoute("/events/submit/")({
  component: EventSubmitForm,
});

const formSchema = z.object({
  titleRu: z.string().min(5, "Минимум 5 символов"),
  titleKk: z.string().min(5, "Кемінде 5 таңба"),
  descriptionRu: z.string().min(20, "Минимум 20 символов"),
  descriptionKk: z.string().min(20, "Кемінде 20 таңба"),
  type: z.enum(["event", "place", "initiative"]),
  address: z.string().min(5, "Минимум 5 символов"),
  eventDate: z.string().optional(),
  contactInfo: z.string().optional(),
  websiteUrl: z.string().url("Неверный URL").optional().or(z.literal("")),
  imageUrl: z.string().url("Неверный URL").optional().or(z.literal("")),
});

type FormData = z.infer<typeof formSchema>;

function LocationPicker({
  position,
  setPosition,
}: {
  position: [number, number];
  setPosition: (pos: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return <Marker position={position} />;
}

function EventSubmitForm() {
  const language = useLanguageStore((state) => state.language);
  const token = useAuthStore((state) => state.token);
  const navigate = useNavigate();
  const trpc = useTRPC();
  const [mapPosition, setMapPosition] = useState<[number, number]>([43.6508, 51.1601]);

  const createEventMutation = useMutation(
    trpc.createEvent.mutationOptions()
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "event",
    },
  });

  const onSubmit = async (data: FormData) => {
    try {
      await createEventMutation.mutateAsync({
        token: token || undefined,
        ...data,
        latitude: mapPosition[0],
        longitude: mapPosition[1],
        eventDate: data.eventDate ? new Date(data.eventDate).toISOString() : undefined,
        websiteUrl: data.websiteUrl || undefined,
        imageUrl: data.imageUrl || undefined,
      });

      toast.success(t("events.submit.successMessage", language), {
        duration: 5000,
      });
      reset();
      setMapPosition([43.6508, 51.1601]);
      
      // Navigate back to map after a short delay
      setTimeout(() => {
        navigate({ to: "/map" });
      }, 2000);
    } catch (error) {
      toast.error(t("events.submit.error", language));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {t("events.submit.title", language)}
            </h1>
            <p className="mt-2 text-gray-600">
              {t("events.submit.subtitle", language)}
            </p>
          </div>
          <Link
            to="/map"
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("events.submit.backToMap", language)}
          </Link>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-2xl bg-white p-8 shadow-xl"
        >
          {/* Bilingual Title Fields */}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("events.submit.form.titleRu", language)} *
              </label>
              <input
                type="text"
                {...register("titleRu")}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Например: Концерт в парке" : "Мысалы: Саябақтағы концерт"}
              />
              {errors.titleRu && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.titleRu.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("events.submit.form.titleKk", language)} *
              </label>
              <input
                type="text"
                {...register("titleKk")}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Например: Саябақтағы концерт" : "Мысалы: Саябақтағы концерт"}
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
                {t("events.submit.form.descriptionRu", language)} *
              </label>
              <textarea
                {...register("descriptionRu")}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Подробное описание события..." : "Оқиғаның толық сипаттамасы..."}
              />
              {errors.descriptionRu && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.descriptionRu.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("events.submit.form.descriptionKk", language)} *
              </label>
              <textarea
                {...register("descriptionKk")}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder={language === "ru" ? "Оқиғаның толық сипаттамасы..." : "Оқиғаның толық сипаттамасы..."}
              />
              {errors.descriptionKk && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.descriptionKk.message}
                </p>
              )}
            </div>
          </div>

          {/* Type Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("events.submit.form.type", language)} *
            </label>
            <select
              {...register("type")}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="event">{t("events.submit.form.typeEvent", language)}</option>
              <option value="place">{t("events.submit.form.typePlace", language)}</option>
              <option value="initiative">{t("events.submit.form.typeInitiative", language)}</option>
            </select>
            {errors.type && (
              <p className="mt-1 text-sm text-red-600">
                {errors.type.message}
              </p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("events.submit.form.address", language)} *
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

          {/* Map Location Picker */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("events.submit.form.location", language)} *
            </label>
            <p className="mb-2 text-sm text-gray-500">
              {t("map.clickToSelect", language)}
            </p>
            <div className="h-[400px] w-full overflow-hidden rounded-lg border-2 border-gray-300">
              <MapContainer
                center={mapPosition}
                zoom={13}
                scrollWheelZoom={true}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationPicker position={mapPosition} setPosition={setMapPosition} />
              </MapContainer>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {t("map.selectedLocation", language)}: {mapPosition[0].toFixed(6)}, {mapPosition[1].toFixed(6)}
            </p>
          </div>

          {/* Event Date (Optional) */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("events.submit.form.eventDateOptional", language)}
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="datetime-local"
                {...register("eventDate")}
                className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            {errors.eventDate && (
              <p className="mt-1 text-sm text-red-600">
                {errors.eventDate.message}
              </p>
            )}
          </div>

          {/* Optional Fields */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="mb-4 text-lg font-medium text-gray-900">
              {language === "ru"
                ? "Дополнительная информация (необязательно)"
                : "Қосымша ақпарат (міндетті емес)"}
            </h3>
            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("events.submit.form.contactInfo", language)}
                </label>
                <textarea
                  {...register("contactInfo")}
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder={language === "ru" ? "Телефон, email или другая контактная информация" : "Телефон, email немесе басқа байланыс ақпараты"}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("events.submit.form.websiteUrl", language)}
                </label>
                <div className="relative">
                  <ExternalLink className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="url"
                    {...register("websiteUrl")}
                    className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="https://example.com"
                  />
                </div>
                {errors.websiteUrl && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.websiteUrl.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("events.submit.form.imageUrl", language)}
                </label>
                <div className="relative">
                  <Image className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="url"
                    {...register("imageUrl")}
                    className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                {errors.imageUrl && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.imageUrl.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={createEventMutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl disabled:opacity-50"
          >
            {createEventMutation.isPending ? (
              <>
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {t("events.submit.form.submitting", language)}
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                {t("events.submit.form.submit", language)}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
