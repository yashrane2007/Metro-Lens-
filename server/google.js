import { planRides } from "./rides.js";
export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function check(value, message) {
  if (!value) throw new ServiceError(400, message);
}
export function need(key, label) {
  if (!key)
    throw new ServiceError(
      503,
      label + " is not connected to this deployment.",
    );
  return key;
}
export function config(env) {
  return {
    places: env.GOOGLE_PLACES_API_KEY || env.GOOGLE_MAPS_API_KEY,
    routes: env.GOOGLE_ROUTES_API_KEY || env.GOOGLE_MAPS_API_KEY,
    demo: env.MAPS_DEMO_MODE !== "false",
    gemini: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  };
}
async function google(url, key, fields, data) {
  const headers = { "X-Goog-Api-Key": key, "Content-Type": "application/json" };
  if (fields) headers["X-Goog-FieldMask"] = fields;
  const res = await fetch(url, {
    method: data ? "POST" : "GET",
    headers,
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(16000),
  });
  if (!res.ok) {
    if (res.status === 429)
      throw new ServiceError(429, "Google quota reached. Try again later.");
    if (res.status === 403)
      throw new ServiceError(
        503,
        "Check Google API permissions and billing for this deployment.",
      );
    if (res.status === 404)
      throw new ServiceError(404, "Google could not find this place.");
    throw new ServiceError(
      502,
      "Google could not complete this lookup. Try another place or departure.",
    );
  }
  return res.json();
}
const base = "https://places.googleapis.com/v1/places";
const fields = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "primaryTypeDisplayName",
  "googleMapsUri",
  "rating",
  "userRatingCount",
  "currentOpeningHours",
  "photos",
  "attributions",
  "accessibilityOptions",
  "priceLevel",
  "businessStatus",
];
const point = (p) => (p ? { lat: p.latitude, lng: p.longitude } : null);
function placeInfo(p) {
  const photo = p.photos?.[0];
  return {
    id: p.id,
    name: p.displayName?.text,
    address: p.formattedAddress,
    category: p.primaryTypeDisplayName?.text,
    location: point(p.location),
    rating: p.rating ?? null,
    ratingCount: p.userRatingCount ?? null,
    openNow: p.currentOpeningHours?.openNow ?? null,
    openingHours: p.currentOpeningHours?.weekdayDescriptions || [],
    mapsUrl: p.googleMapsUri,
    priceLevel: p.priceLevel || null,
    accessibleEntrance:
      p.accessibilityOptions?.wheelchairAccessibleEntrance ?? null,
    photoUrl: photo
      ? "/api/photo?name=" + encodeURIComponent(photo.name)
      : null,
    photoAttributions: photo?.authorAttributions || [],
    attributions: p.attributions || [],
    source: "Google Maps",
    reviews: (p.reviews || []).map((r) => ({
      text: r.text?.text || "",
      rating: r.rating,
      author: r.authorAttribution?.displayName,
      authorUrl: r.authorAttribution?.uri,
      date: r.relativePublishTimeDescription,
      url: r.googleMapsUri,
    })),
  };
}
export async function findPlaces(q, cfg, size = 6) {
  check(
    typeof q === "string" && q.trim().length >= 2 && q.length <= 120,
    "Enter a search between 2 and 120 characters.",
  );
  const data = await google(
    base + ":searchText",
    need(cfg.places, "Google Places"),
    fields
      .filter((f) => !cfg.demo || f !== "photos")
      .map((f) => "places." + f)
      .join(","),
    {
      textQuery: q.trim(),
      languageCode: "en",
      regionCode: "IN",
      pageSize: size,
      locationRestriction: {
        rectangle: {
          low: { latitude: 18.35, longitude: 73.65 },
          high: { latitude: 18.8, longitude: 74.07 },
        },
      },
    },
  );
  return (data.places || [])
    .filter((p) => p.location && !String(p.businessStatus).startsWith("CLOSED"))
    .map(placeInfo);
}
export async function details(id, cfg) {
  check(/^[a-zA-Z0-9_-]{1,256}$/.test(id), "Invalid place identifier.");
  return placeInfo(
    await google(
      base + "/" + id + "?languageCode=en",
      need(cfg.places, "Google Places"),
      (cfg.demo
        ? fields.filter((f) => f !== "photos")
        : [...fields, "reviews"]
      ).join(","),
    ),
  );
}
export async function photo(name, cfg) {
  if (cfg.demo) throw new ServiceError(404, "Photo unavailable.");
  check(
    typeof name === "string" &&
      name.length < 3000 &&
      /^places\/[\w-]+\/photos\/[\w-]+$/.test(name),
    "Invalid photo identifier.",
  );
  const data = await google(
    "https://places.googleapis.com/v1/" +
      name +
      "/media?maxWidthPx=960&skipHttpRedirect=true",
    need(cfg.places, "Google Places"),
  );
  if (!data.photoUri?.startsWith("https://"))
    throw new ServiceError(502, "Photo unavailable.");
  return new Response(null, {
    status: 302,
    headers: { Location: data.photoUri, "Cache-Control": "no-store" },
  });
}
export function waypoint(p) {
  if (typeof p === "string") {
    check(p.trim().length >= 2 && p.length < 200, "Choose a valid location.");
    return {
      address:
        p.trim() +
        (/pune|pimpri|chinchwad/i.test(p) ? "" : ", Pune, Maharashtra, India"),
    };
  }
  if (typeof p?.placeId === "string" && /^[\w-]{1,256}$/.test(p.placeId))
    return { placeId: p.placeId };
  check(
    Number.isFinite(p?.lat) &&
      Math.abs(p.lat) <= 90 &&
      Number.isFinite(p.lng) &&
      Math.abs(p.lng) <= 180,
    "Choose a valid origin and destination.",
  );
  return { location: { latLng: { latitude: p.lat, longitude: p.lng } } };
}
function routeInfo(r, i) {
  const { segments, walkingMeters, ridePaise } = planRides(
    (r.legs || [])
      .flatMap((l) => l.steps || [])
      .map((s) => {
        const t = s.transitDetails,
          line = t?.transitLine,
          stops = t?.stopDetails;
        return {
          mode: s.travelMode,
          instruction: s.navigationInstruction?.instructions || "",
          distanceMeters: s.distanceMeters || 0,
          durationMinutes: s.staticDuration
            ? Math.round(parseFloat(s.staticDuration) / 60)
            : null,
          polyline: s.polyline?.encodedPolyline || null,
          line: line?.name || line?.nameShort || null,
          color: line?.color || null,
          vehicle: line?.vehicle?.type || null,
          from: stops?.departureStop?.name || null,
          to: stops?.arrivalStop?.name || null,
          departure: stops?.departureTime || null,
          arrival: stops?.arrivalTime || null,
          headsign: t?.headsign || null,
          stops: t?.stopCount ?? null,
          agencies: line?.agencies || [],
          start: point(s.startLocation?.latLng),
          end: point(s.endLocation?.latLng),
        };
      }),
  );
  return {
    id: "route-" + (i + 1),
    durationMinutes: Math.ceil(parseFloat(r.duration) / 60),
    distanceMeters: r.distanceMeters || 0,
    walkingMeters,
    ridePaise,
    transfers: Math.max(
      0,
      segments.filter((s) => s.mode === "TRANSIT").length - 1,
    ),
    segments,
    polyline: r.polyline?.encodedPolyline || null,
    fare: r.localizedValues?.transitFare?.text || null,
    source: "Google Routes",
    accessibilityVerified: false,
  };
}
const modes = {
  metro: "SUBWAY",
  local: "TRAIN",
  train: "TRAIN",
  rail: "RAIL",
  bus: "BUS",
  "local train": "TRAIN",
};
export async function routes(input, cfg, alternatives = true) {
  const origin = waypoint(input.origin),
    destination = waypoint(input.destination),
    mode = String(input.mode || "transit").toLowerCase();
  check(
    [
      ...Object.keys(modes),
      "transit",
      "all",
      "walk",
      "walking",
      "all modes",
      "all transit",
    ].includes(mode),
    "Choose a supported travel mode.",
  );
  const walking = ["walk", "walking"].includes(mode),
    pref = String(input.preference || "").toLowerCase();
  const body = {
    origin,
    destination,
    travelMode: walking ? "WALK" : "TRANSIT",
    languageCode: "en",
    regionCode: "IN",
    units: "METRIC",
    computeAlternativeRoutes: alternatives,
  };
  if (!walking) {
    const prefs = {};
    if (modes[mode]) prefs.allowedTravelModes = [modes[mode]];
    if (input.accessible || pref === "less walking")
      prefs.routingPreference = "LESS_WALKING";
    else if (pref === "fewer transfers")
      prefs.routingPreference = "FEWER_TRANSFERS";
    if (Object.keys(prefs).length) body.transitPreferences = prefs;
    if (input.departureTime) {
      const time = Date.parse(input.departureTime);
      check(Number.isFinite(time), "Enter a valid departure time.");
      body.departureTime = new Date(time).toISOString();
    }
  }
  const result = await google(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    need(cfg.routes, "Google Routes"),
    "routes.duration,routes.distanceMeters,routes.legs.steps,routes.polyline.encodedPolyline,routes.localizedValues.transitFare",
    body,
  );
  const order =
    input.accessible || pref === "less walking"
      ? "walkingMeters"
      : pref === "fewer transfers"
        ? "transfers"
        : "durationMinutes";
  return (result.routes || [])
    .filter((r) => Number.isFinite(parseFloat(r.duration)))
    .map(routeInfo)
    .sort(
      (a, b) => a[order] - b[order] || a.durationMinutes - b.durationMinutes,
    );
}

export async function autocomplete(input, cfg) {
  const q = String(input.query || "").trim();
  check(q.length >= 2 && q.length <= 100, "Enter 2–100 characters.");
  const { lat, lng } = input.origin || {};
  const center =
    lat >= 18.35 && lat <= 18.8 && lng >= 73.65 && lng <= 74.07
      ? { latitude: Number(lat), longitude: Number(lng) }
      : { latitude: 18.52, longitude: 73.856 };
  const key = need(cfg.places, "Google Places");
  const bias = { circle: { center, radius: 10000 } };
  const textSearch = async () => {
    const result = await google(
      base + ":searchText",
      key,
      "places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri",
      {
        textQuery: q,
        languageCode: "en",
        regionCode: "IN",
        locationBias: bias,
        pageSize: 10,
      },
    );
    return (result.places || []).filter((p) => p.location).map(placeInfo);
  };
  if (
    /^(caf[eé]s?|restaurants?|hotels?|hospitals?|parks?|gyms?|pharmacies|shops?|malls?|coffee|food|atm[s]?|petrol pumps?|metro stations?)( near(by| me)?)?$/i.test(
      q,
    )
  )
    return textSearch();
  try {
    const r = await google(
      base + ":autocomplete",
      key,
      "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.text",
      {
        input: q,
        languageCode: "en",
        regionCode: "IN",
        includedRegionCodes: ["in"],
        locationBias: bias,
        origin: center,
      },
    );
    const rows = (r.suggestions || [])
      .map((x) => x.placePrediction)
      .filter((p) => p?.placeId)
      .map((p) => ({
        id: p.placeId,
        name: p.structuredFormat?.mainText?.text || p.text?.text,
        address: p.structuredFormat?.secondaryText?.text || "",
      }));
    if (rows.length) return rows;
  } catch (e) {
    if (e.status === 429) throw e;
  }
  return textSearch();
}
