"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { HealthcareFacility } from "@/lib/momcare/types";

const TYPE_COLORS: Record<string, string> = {
  hospital: "#DB2777",
  clinic: "#2563EB",
  health_center: "#60A5FA",
};

// Fallback coordinates for seeded facilities — covers databases saved
// before lat/lng were added to the seed data.
const FALLBACK_COORDS: Record<string, [number, number]> = {
  "fac-stpauls": [9.0156, 38.7636],
  "fac-black-lion": [9.0227, 38.7979],
  "fac-zhigiti": [9.01, 38.752],
  "fac-bole-clinic": [9.03, 38.79],
  "fac-aramako": [9.04, 38.82],
};

function markerIcon(type: string, nearest = false) {
  const color = TYPE_COLORS[type] || "#2563EB";
  return L.divIcon({
    className: "mc-facility-marker" + (nearest ? " is-nearest" : ""),
    html: `<span style="background:${color}"></span>`,
    iconSize: nearest ? [24, 24] : [18, 18],
    iconAnchor: nearest ? [12, 12] : [9, 9],
  });
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`;
}

const userIcon = L.divIcon({
  className: "mc-user-marker",
  html: `<span></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function FitBounds({ points, ready }: { points: [number, number][]; ready: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!ready || points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
  }, [map, points, ready]);
  return null;
}

function MapReady({ onReady }: { onReady: (map: L.Map | null) => void }) {
  const map = useMap();
  useEffect(() => {
    map.whenReady(() => onReady(map));
    return () => onReady(null);
  }, [map, onReady]);
  return null;
}

export default function FacilityMap({ facilities }: { facilities: HealthcareFacility[] }) {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setLocError(true);
      return;
    }
    setLocating(true);
    setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      () => {
        setLocError(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  useEffect(() => {
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mapped = useMemo(
    () =>
      facilities.flatMap((f) => {
        const fallback = FALLBACK_COORDS[f.id];
        const lat = f.lat ?? fallback?.[0];
        const lng = f.lng ?? fallback?.[1];
        return lat != null && lng != null ? [{ ...f, lat, lng }] : [];
      }),
    [facilities],
  );

  const withDistance = useMemo(
    () =>
      mapped.map((f) => ({
        ...f,
        distance: userPos ? haversineKm(userPos[0], userPos[1], f.lat, f.lng) : null,
      })),
    [mapped, userPos],
  );

  const nearestId = useMemo(() => {
    if (!userPos || withDistance.length === 0) return null;
    return withDistance.reduce((a, b) => ((a.distance ?? Infinity) <= (b.distance ?? Infinity) ? a : b)).id;
  }, [withDistance, userPos]);

  const [readyMap, setReadyMap] = useState<L.Map | null>(null);
  const handleReady = useMemo(() => (m: L.Map | null) => setReadyMap(m), []);
  const mapReady = readyMap != null;

  const boundsPoints = useMemo<[number, number][]>(
    () => [...mapped.map((f) => [f.lat, f.lng] as [number, number]), ...(userPos ? [userPos] : [])],
    [mapped, userPos],
  );

  const icons = useMemo(() => {
    const cache = new Map<string, L.DivIcon>();
    for (const f of withDistance) {
      cache.set(f.id, markerIcon(f.type, f.id === nearestId));
    }
    return cache;
  }, [withDistance, nearestId]);

  if (mapped.length === 0) return null;

  const fallbackCenter: [number, number] = [
    mapped.reduce((s, f) => s + f.lat, 0) / mapped.length,
    mapped.reduce((s, f) => s + f.lng, 0) / mapped.length,
  ];
  const center = userPos ?? fallbackCenter;

  return (
    <div className="mc-facility-map">
      <div className="mc-map-toolbar">
        <button type="button" className="mc-map-locate" onClick={locate} disabled={locating}>
          {locating ? "Locating…" : "Near me"}
        </button>
        {userPos && <span className="mc-map-count">{withDistance.length} {withDistance.length === 1 ? "place" : "places"} shown{nearestId ? ` · nearest ${formatDistance(withDistance.find((f) => f.id === nearestId)!.distance!)}` : ""}</span>}
        {locError && <span className="mc-map-error">Location unavailable — showing all facilities</span>}
      </div>
      <MapContainer center={center} zoom={userPos ? 13 : 12} scrollWheelZoom className="mc-facility-map-canvas">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapReady onReady={handleReady} />
        <FitBounds points={boundsPoints} ready={mapReady} />
        {mapReady && userPos && <CircleMarker center={userPos} radius={8} pathOptions={{ color: "#DB2777", weight: 2, fillColor: "#2563EB", fillOpacity: 0.9 }} />}
        {mapReady && userPos && <Marker position={userPos} icon={userIcon} />}
        {mapReady && withDistance.map((f) => (
          <Marker key={f.id} position={[f.lat, f.lng]} icon={icons.get(f.id)}>
            <Popup>
              <div className="mc-map-popup">
                <b>{f.name}</b>
                {f.id === nearestId && <span className="mc-map-nearest">Nearest to you</span>}
                <span className="mc-map-popup-type">{f.type.replace("_", " ")}</span>
                <small>{f.address}</small>
                {f.distance != null && <small className="mc-map-distance">{formatDistance(f.distance)}</small>}
                {f.phone && <a href={`tel:${f.phone}`}>{f.phone}</a>}
                {f.description && <p>{f.description}</p>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
