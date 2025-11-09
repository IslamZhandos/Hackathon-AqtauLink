import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { Map } from "~/components/Map";
import { useLanguageStore } from "~/stores/languageStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Filter, Clock, X, Calendar, Plus } from "lucide-react";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";

const mapSearchSchema = z.object({
  type: z.enum(["event", "place", "initiative"]).optional(),
  dateFilter: fallback(z.enum(["all", "upcoming", "range"]), "all").default("all"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const Route = createFileRoute("/map/")({
  component: MapPage,
  validateSearch: zodValidator(mapSearchSchema),
});

function MapPage() {
  const language = useLanguageStore((state) => state.language);
  const trpc = useTRPC();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(search.startDate || "");
  const [tempEndDate, setTempEndDate] = useState(search.endDate || "");

  // Build query options based on search params
  const queryOptions: any = {
    limit: 100,
  };
  
  if (search.type) {
    queryOptions.type = search.type;
  }
  
  if (search.dateFilter === "upcoming") {
    queryOptions.onlyUpcoming = true;
  } else if (search.dateFilter === "range" && (search.startDate || search.endDate)) {
    if (search.startDate) queryOptions.startDate = search.startDate;
    if (search.endDate) queryOptions.endDate = search.endDate;
  }

  const eventsQuery = useQuery(trpc.listEvents.queryOptions(queryOptions));

  const types: Array<{ value: "event" | "place" | "initiative" | undefined; label: string }> = [
    { value: undefined, label: "all" },
    { value: "event", label: "event" },
    { value: "place", label: "place" },
    { value: "initiative", label: "initiative" },
  ];

  const dateFilterOptions = [
    { value: "all", label: "all" },
    { value: "upcoming", label: "upcoming" },
    { value: "range", label: "dateRange" },
  ];

  const getTypeColor = (type: string) => {
    switch (type) {
      case "event":
        return "bg-blue-100 text-blue-800";
      case "place":
        return "bg-green-100 text-green-800";
      case "initiative":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleTypeChange = (type: "event" | "place" | "initiative" | undefined) => {
    navigate({
      search: (prev) => ({
        ...prev,
        type,
      }),
    });
  };

  const handleDateFilterChange = (dateFilter: "all" | "upcoming" | "range") => {
    if (dateFilter === "range") {
      setShowDatePicker(true);
    } else {
      setShowDatePicker(false);
      navigate({
        search: (prev) => ({
          ...prev,
          dateFilter,
          startDate: undefined,
          endDate: undefined,
        }),
      });
    }
  };

  const applyDateRange = () => {
    navigate({
      search: (prev) => ({
        ...prev,
        dateFilter: "range",
        startDate: tempStartDate || undefined,
        endDate: tempEndDate || undefined,
      }),
    });
    setShowDatePicker(false);
  };

  const clearDateRange = () => {
    setTempStartDate("");
    setTempEndDate("");
    navigate({
      search: (prev) => ({
        ...prev,
        dateFilter: "all",
        startDate: undefined,
        endDate: undefined,
      }),
    });
    setShowDatePicker(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {t("map.title", language)}
            </h1>
            <p className="mt-2 text-gray-600">{t("map.subtitle", language)}</p>
          </div>
          <Link
            to="/events/submit"
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl"
          >
            <Plus className="h-4 w-4" />
            {t("map.submitEvent", language)}
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-8 space-y-4">
          {/* Type Filter */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                {t("map.filterByType", language)}:
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {types.map((type) => (
                <button
                  key={type.label}
                  onClick={() => handleTypeChange(type.value)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                    search.type === type.value
                      ? "bg-blue-600 text-white shadow-lg"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {t(`map.types.${type.label}`, language)}
                </button>
              ))}
            </div>
          </div>

          {/* Date Filter */}
          <div className="rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                {t("map.filterByDate", language)}:
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {dateFilterOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleDateFilterChange(option.value as any)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                    search.dateFilter === option.value
                      ? "bg-blue-600 text-white shadow-lg"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {t(`map.dateFilters.${option.label}`, language)}
                </button>
              ))}
            </div>

            {/* Date Range Picker */}
            {(showDatePicker || search.dateFilter === "range") && (
              <div className="mt-4 space-y-4 rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      {t("map.dateFilters.startDate", language)}
                    </label>
                    <input
                      type="date"
                      value={tempStartDate}
                      onChange={(e) => setTempStartDate(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      {t("map.dateFilters.endDate", language)}
                    </label>
                    <input
                      type="date"
                      value={tempEndDate}
                      onChange={(e) => setTempEndDate(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={applyDateRange}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-blue-700"
                  >
                    {t("map.dateFilters.apply", language)}
                  </button>
                  <button
                    onClick={clearDateRange}
                    className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-all hover:bg-gray-300"
                  >
                    {t("map.dateFilters.clear", language)}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {eventsQuery.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Map */}
            <div className="lg:col-span-2">
              <div className="h-[600px] w-full">
                <Map
                  events={eventsQuery.data?.events || []}
                  language={language}
                  onEventClick={setSelectedEvent}
                />
              </div>
            </div>

            {/* Event Details Sidebar */}
            <div className="space-y-4">
              {selectedEvent ? (
                <div className="rounded-2xl bg-white p-6 shadow-xl">
                  <div className="mb-4 flex items-start justify-between">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getTypeColor(selectedEvent.type)}`}
                    >
                      {t(`map.types.${selectedEvent.type}`, language)}
                    </span>
                    <button
                      onClick={() => setSelectedEvent(null)}
                      className="rounded-full p-1 hover:bg-gray-100"
                    >
                      <X className="h-5 w-5 text-gray-500" />
                    </button>
                  </div>

                  {selectedEvent.imageUrl && (
                    <img
                      src={selectedEvent.imageUrl}
                      alt={language === "ru" ? selectedEvent.titleRu : selectedEvent.titleKk}
                      className="mb-4 h-48 w-full rounded-lg object-cover"
                    />
                  )}

                  <h3 className="mb-2 text-xl font-semibold text-gray-900">
                    {language === "ru" ? selectedEvent.titleRu : selectedEvent.titleKk}
                  </h3>

                  <p className="mb-4 text-sm text-gray-600">
                    {language === "ru" ? selectedEvent.descriptionRu : selectedEvent.descriptionKk}
                  </p>

                  <div className="space-y-2 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span>{selectedEvent.address}</span>
                    </div>
                    {selectedEvent.eventDate && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>
                          {new Date(selectedEvent.eventDate).toLocaleString(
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
                    )}
                    {selectedEvent.contactInfo && (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 mt-0.5" />
                        <span>{selectedEvent.contactInfo}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-6 shadow-xl">
                  <p className="text-center text-sm text-gray-500">
                    {language === "ru"
                      ? "Выберите событие на карте для просмотра деталей"
                      : "Толығырақ көру үшін картадан оқиғаны таңдаңыз"}
                  </p>
                </div>
              )}

              {/* Events List */}
              <div className="max-h-[500px] space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                  {language === "ru" ? "Все события" : "Барлық оқиғалар"}
                  {eventsQuery.data?.events && (
                    <span className="ml-2 text-sm font-normal text-gray-500">
                      ({eventsQuery.data.events.length})
                    </span>
                  )}
                </h3>
                {eventsQuery.data?.events.map((event) => (
                  <button
                    key={event.id}
                    onClick={() => setSelectedEvent(event)}
                    className={`w-full rounded-lg border-2 p-4 text-left transition-all hover:border-blue-500 hover:bg-blue-50 ${
                      selectedEvent?.id === event.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${getTypeColor(event.type)}`}
                      >
                        {t(`map.types.${event.type}`, language)}
                      </span>
                      {event.eventDate && (
                        <span className="text-xs text-gray-500">
                          {new Date(event.eventDate).toLocaleDateString(
                            language === "ru" ? "ru-RU" : "kk-KZ",
                            {
                              day: "numeric",
                              month: "short",
                            }
                          )}
                        </span>
                      )}
                    </div>
                    <h4 className="mb-1 font-semibold text-gray-900 line-clamp-1">
                      {language === "ru" ? event.titleRu : event.titleKk}
                    </h4>
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {language === "ru" ? event.descriptionRu : event.descriptionKk}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
