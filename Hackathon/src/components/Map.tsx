import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Calendar, ExternalLink } from "lucide-react";

// Fix for default marker icons in react-leaflet
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface Event {
  id: number;
  titleRu: string;
  titleKk: string;
  descriptionRu: string;
  descriptionKk: string;
  type: string;
  address: string;
  latitude: number;
  longitude: number;
  eventDate: Date | null;
  imageUrl: string | null;
}

interface MapProps {
  events: Event[];
  language: "ru" | "kk";
  onEventClick?: (event: Event) => void;
}

export function Map({ events, language, onEventClick }: MapProps) {
  // Center on Aktau, Kazakhstan
  const center: [number, number] = [43.6508, 51.1601];

  const getMarkerColor = (type: string) => {
    switch (type) {
      case "event":
        return "#3b82f6"; // blue
      case "place":
        return "#10b981"; // green
      case "initiative":
        return "#8b5cf6"; // purple
      default:
        return "#6b7280"; // gray
    }
  };

  const createCustomIcon = (type: string) => {
    const color = getMarkerColor(type);
    return new Icon({
      iconUrl: `data:image/svg+xml;base64,${btoa(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
          <path fill="${color}" stroke="white" stroke-width="2" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>
      `)}`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32],
    });
  };

  return (
    <div className="h-full w-full rounded-xl overflow-hidden shadow-lg">
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {events.map((event) => (
          <Marker
            key={event.id}
            position={[event.latitude, event.longitude]}
            icon={createCustomIcon(event.type)}
            eventHandlers={{
              click: () => onEventClick?.(event),
            }}
          >
            <Popup>
              <div className="min-w-[250px]">
                {event.imageUrl && (
                  <img
                    src={event.imageUrl}
                    alt={language === "ru" ? event.titleRu : event.titleKk}
                    className="mb-2 h-32 w-full rounded-lg object-cover"
                  />
                )}
                <h3 className="mb-2 font-semibold text-gray-900">
                  {language === "ru" ? event.titleRu : event.titleKk}
                </h3>
                <p className="mb-3 text-sm text-gray-600 line-clamp-2">
                  {language === "ru" ? event.descriptionRu : event.descriptionKk}
                </p>
                <div className="space-y-1 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span>{event.address}</span>
                  </div>
                  {event.eventDate && (
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {new Date(event.eventDate).toLocaleString(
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
                </div>
                {onEventClick && (
                  <button
                    onClick={() => onEventClick(event)}
                    className="mt-3 flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {language === "ru" ? "Подробнее" : "Толығырақ"}
                    <ExternalLink className="h-3 w-3" />
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
