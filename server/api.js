import {
  ServiceError,
  check,
  config,
  findPlaces,
  autocomplete,
  details,
  photo,
  routes,
} from "./google.js";
import { suggest, scan, meet, detour } from "./explore.js";
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
async function payload(req, max) {
  check(
    req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json"),
    "Send a JSON request.",
  );
  const reader = req.body?.getReader();
  check(reader, "Missing request body.");
  const decoder = new TextDecoder();
  let length = 0,
    text = "";
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.byteLength;
    if (length > max) {
      await reader.cancel();
      throw new ServiceError(413, "Request too large.");
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  let data;
  try {
    data = JSON.parse(text + decoder.decode());
  } catch {
    throw new ServiceError(400, "Invalid JSON.");
  }
  check(
    data && typeof data === "object" && !Array.isArray(data),
    "Supply a JSON object.",
  );
  return data;
}
export async function handleApi(req, env = {}) {
  const url = new URL(req.url),
    path = url.pathname,
    cfg = config(env);
  try {
    if (req.method === "GET") {
      if (path === "/api/status")
        return json({
          places: !!cfg.places,
          routes: !!cfg.routes,
          gemini: !!cfg.gemini,
          mapsBrowserKey: "",
          model: cfg.model,
        });
      if (path === "/api/places")
        return json({
          places: await findPlaces(url.searchParams.get("q"), cfg),
        });
      if (path.startsWith("/api/places/"))
        return json({
          place: await details(path.slice("/api/places/".length), cfg),
        });
      if (path === "/api/photo")
        return await photo(url.searchParams.get("name"), cfg);
    }
    if (req.method === "POST") {
      const origin = req.headers.get("origin");
      if (origin && origin !== url.origin)
        throw new ServiceError(403, "Use this workspace to make the request.");
      const data = await payload(req, path === "/api/scan" ? 2500000 : 8192);
      if (path === "/api/autocomplete")
        return json({ places: await autocomplete(data, cfg) });
      if (path === "/api/routes")
        return json({ routes: await routes(data, cfg) });
      if (path === "/api/scan") return json(await scan(data, cfg));
      if (path === "/api/meet")
        return json({ meetings: await meet(data, cfg) });
      if (path === "/api/detour") return json(await detour(data, cfg));
      if (path === "/api/suggest")
        return json({ suggestions: await suggest(data, cfg) });
    }
    throw new ServiceError(404, "Unknown endpoint.");
  } catch (e) {
    return e instanceof ServiceError
      ? json({ error: e.message }, e.status)
      : json({ error: "Service temporarily unavailable. Try again." }, 502);
  }
}
