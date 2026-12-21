import { useState, useEffect, useRef } from "react";
import { api, choices, type Choice, type LivePlace, type Point } from "./utils";
import { stations } from "./atlas";
type Hit = {
  id: string;
  name: string;
  address?: string;
  location?: Point;
  local?: Choice;
};
export function usePlaces(input: string, active: boolean, origin: Point) {
  const q = input.trim(),
    { lat, lng } = origin;
  const [results, setResults] = useState<Hit[]>([]);
  const [lookup, message] = useState("");
  const seq = useRef(0);
  useEffect(() => {
    const n = ++seq.current;
    setResults([]);
    if (!active || q.length < 2) {
      message("Type at least 2 letters to search nearby.");
      return;
    }
    message("Searching Google Maps…");
    const timer = setTimeout(async () => {
      try {
        const data = await api("autocomplete", {
          query: q,
          origin: { lat, lng },
        });
        if (n !== seq.current) return;
        setResults(data.places);
        message(
          data.places.length
            ? "Google Maps"
            : "No matches. Try a different name or area.",
        );
      } catch {
        if (n !== seq.current) return;
        const local = choices.filter((c) =>
          [
            c.name,
            ...(stations.find((s) => s.id === c.id)?.aliases || []),
          ].some((s) => s.toLowerCase().includes(q.toLowerCase())),
        );
        setResults(local.map((c) => ({ ...c, local: c })));
        message("Google Maps unavailable · local matches only");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      seq.current++;
    };
  }, [q, active, lat, lng]);
  async function select(x: Hit, done: (c: Choice, p?: LivePlace) => void) {
    if (x.local) return done(x.local);
    const n = ++seq.current;
    message("Getting place details…");
    try {
      const p: LivePlace = x.location
        ? x
        : (await api("places/" + encodeURIComponent(x.id))).place;
      if (!p.location) throw Error();
      if (seq.current === n) {
        message("Google Maps");
        done({ id: p.id, name: p.name || x.name, ...p.location }, p);
      }
    } catch {
      if (seq.current === n)
        message("Could not load this location. Try another result.");
    }
  }
  return { results, lookup, select };
}
