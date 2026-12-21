import { places, stations, lines, type Place, type Station } from "./atlas";
export type Point = { lat: number; lng: number };
export type Choice = Point & { id: string; name: string };
export type Section =
  "Navigate" | "Discover" | "Experience" | "Connect" | "Saved" | "Settings";
export type Status = {
  places: boolean;
  routes: boolean;
  gemini: boolean;
  mapsBrowserKey: string;
  model?: string;
};
export type Segment = {
  farePaise?: number;
  mode: string;
  line: string | null;
  from: string | null;
  to: string | null;
  instruction: string;
  distanceMeters: number;
  departure?: string;
  arrival?: string;
  headsign?: string;
  stops: number | null;
  agencies?: { name: string; uri?: string }[];
};
export type Journey = {
  id: string;
  durationMinutes: number;
  walkingMeters: number;
  ridePaise: number;
  distanceMeters: number;
  segments: Segment[];
  polyline: string | null;
  fare: string | null;
  transfers: number;
};
export type LivePlace = {
  id: string;
  name: string;
  location: Point;
  category: string;
  address: string;
  rating: number | null;
  ratingCount: number | null;
  openNow: boolean | null;
  photoUrl: string | null;
  photoAttributions: { displayName: string; uri: string }[];
  mapsUrl: string;
  reviews?: {
    author: string;
    authorUrl?: string;
    text: string;
    rating: number;
  }[];
};
export type Suggestion = {
  exceedsLimits?: boolean;
  place: LivePlace;
  reason: string;
  route: Journey;
};
export const choices: Choice[] = [...places, ...stations];
export const getStation = (id: string) => stations.find((s) => s.id === id)!;
export const getPlace = (id: string) => places.find((p) => p.id === id);
export const isPlace = (s: Choice): s is Place => "photo" in s;
export function km(a: Point, b: Point) {
  const d = Math.PI / 180,
    h =
      Math.sin(((b.lat - a.lat) * d) / 2) ** 2 +
      Math.cos(a.lat * d) *
        Math.cos(b.lat * d) *
        Math.sin(((b.lng - a.lng) * d) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export function near(s: Choice): Station {
  return (
    getStation(s.id) ||
    getStation(getPlace(s.id)?.stationId || "") ||
    [...stations].sort((a, b) => km(a, s) - km(b, s))[0]
  );
}
export function itinerary(a: Choice, b: Choice) {
  const start = near(a).id,
    end = near(b).id,
    queue = [[start]],
    seen = new Set([start]);
  for (const path of queue) {
    const id = path[path.length - 1];
    if (id === end) return path;
    for (const line of lines) {
      const i = line.stationIds.indexOf(id);
      if (i < 0) continue;
      for (const next of [line.stationIds[i - 1], line.stationIds[i + 1]])
        if (next && !seen.has(next)) {
          seen.add(next);
          queue.push([...path, next]);
        }
    }
  }
  return [];
}
export function load<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(sessionStorage.getItem("metrolens." + key) || "null") ??
      fallback
    );
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    sessionStorage.setItem("metrolens." + key, JSON.stringify(value));
  } catch {
    /* session storage may be disabled */
  }
}
export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Service unavailable.");
  return result;
}
export const directions = (a: Point, b: Point, mode = "transit") =>
  "https://www.google.com/maps/dir/?api=1&origin=" +
  a.lat +
  "," +
  a.lng +
  "&destination=" +
  b.lat +
  "," +
  b.lng +
  "&travelmode=" +
  mode;

export const rideCost = (paise: number) =>
  "₹" + (paise / 100).toFixed(2).replace(/\.00$/, "");
