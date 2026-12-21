import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type CSSProperties,
} from "react";
import {
  Plus,
  Minus,
  LocateFixed,
  Layers3,
  Check,
  Landmark,
  Trees,
  Building2,
  Box,
  Navigation,
} from "lucide-react";
import { places, stations, lines } from "./atlas";
type Point = { lat: number; lng: number };
type Item = Point & { id: string; name: string };
type Props = {
  origin: Item;
  focus: { point: Point; seq: number } | null;
  select: (s: Item) => void;
  tilt: boolean;
  setTilt: (b: boolean) => void;
  route: string[];
  fit: Point[] | null;
  hot: string | null;
  journey: boolean;
  mode: string;
};
const world = 256 * 32768,
  ox = 23101 * 256,
  oy = 14662 * 256;
function proj(p: Point) {
  const sin = Math.sin((p.lat * Math.PI) / 180);
  return {
    x: ((p.lng + 180) / 360) * world - ox,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world - oy,
  };
}
const initial = proj({ lat: 18.5265, lng: 73.8515 });
const areas: [string, number, number][] = [
  ["MODEL COLONY", 18.5391, 73.8375],
  ["WAKDEWADI", 18.5487, 73.8505],
  ["SHIVAJINAGAR", 18.5347, 73.844],
  ["SANGAMWADI", 18.5411, 73.868],
  ["GANESH PETH", 18.5154, 73.8679],
  ["NARAYAN PETH", 18.5153, 73.8479],
  ["DECCAN GYMKHANA", 18.513, 73.837],
  ["SADASHIV PETH", 18.50855, 73.8476],
  ["RAVIWAR PETH", 18.516, 73.8619],
  ["SHUKRAWAR PETH", 18.5053, 73.8564],
  ["ERANDWANE", 18.5061, 73.8281],
  ["GOKHALE NAGAR", 18.5331, 73.827],
  ["CAMP", 18.5156, 73.881],
  ["KASBA PETH", 18.5244, 73.8629],
];
const colors = { aqua: "#38d5df", purple: "#ba89ff" };
const byId = (id: string) => stations.find((s) => s.id === id)!;
function wkt(p: Point) {
  const q = proj(p);
  return q.x + "," + q.y;
}
export function TransitMap({
  origin,
  focus,
  select,
  tilt,
  setTilt,
  route,
  fit,
  hot,
  journey,
  mode,
}: Props) {
  const root = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; c: typeof initial } | null>(null);
  const [size, setSize] = useState({ w: 800, h: 650 }),
    [zoom, setZoom] = useState(1),
    [center, setCenter] = useState(initial),
    [layers, setLayers] = useState(false),
    [st, setSt] = useState(true),
    [pl, setPl] = useState(true),
    [legend, setLegend] = useState(true),
    [transit, setTransit] = useState(false);
  useLayoutEffect(() => {
    const el = root.current!;
    const ob = new ResizeObserver(() =>
      setSize({ w: el.clientWidth, h: el.clientHeight }),
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  useEffect(() => {
    if (focus) {
      setCenter(proj(focus.point));
      setZoom(1.35);
    }
  }, [focus]);
  const base = Math.min(1.38, Math.max(0.53, size.w / 855)),
    scale = Math.max(base * zoom, size.w / 8192, size.h / 8192);
  useEffect(() => {
    if (!fit?.length) return;
    const pts = fit.map(proj),
      xs = pts.map((p) => p.x),
      ys = pts.map((p) => p.y),
      x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    setCenter({ x: x + w / 2, y: y + h / 2 });
    setZoom(
      Math.min(
        1.4,
        Math.max(
          0.04,
          Math.min((size.w - 85) / (w || 1), (size.h - 140) / (h || 1)) / base,
        ),
      ),
    );
  }, [fit, size, base]);
  const width = size.w / scale,
    height = size.h / scale,
    x = Math.max(-3328, Math.min(4864 - width, center.x - width / 2)),
    y = Math.max(-3584, Math.min(4608 - height, center.y - height / 2));
  const pos = (p: Point) => {
    const q = proj(p);
    return { left: (q.x - x) * scale, top: (q.y - y) * scale };
  };
  const seen = (p: Point) => {
    const { left, top } = pos(p);
    return left >= 0 && top >= 0 && left < size.w && top < size.h;
  };
  const [offline, setOffline] = useState(false);
  const google = !offline;
  const pin = fit?.at(-1) ?? focus?.point ?? origin;
  const coords = (point: Point) =>
    point.lat.toFixed(6) + "," + point.lng.toFixed(6);
  const params = new URLSearchParams({
    output: "embed",
    hl: "en",
    region: "IN",
  });
  if (journey && fit?.length) {
    params.set("saddr", coords(origin));
    params.set("daddr", coords(pin));
    params.set("dirflg", mode === "walk" ? "w" : "r");
  } else if (fit?.length) {
    params.set("ll", "18.564,73.842");
    params.set("z", "11");
  } else {
    params.set("q", coords(pin));
    params.set("z", focus ? "16" : "13");
  }
  if (transit && !tilt) {
    params.set("layer", "t");
    if (journey && fit?.length) params.set("dirflg", "r");
  }
  const fullTransit =
    "https://www.google.com/maps/@?api=1&map_action=map&layer=transit&zoom=14&center=" +
    encodeURIComponent(coords(pin));
  const mapUrl = "https://www.google.com/maps?" + params.toString();
  useEffect(() => {
    if (!google) return;
    const blocked = (event: SecurityPolicyViolationEvent) => {
      if (
        event.effectiveDirective === "frame-src" &&
        event.blockedURI.includes("www.google.com")
      )
        setOffline(true);
    };
    document.addEventListener("securitypolicyviolation", blocked);
    return () =>
      document.removeEventListener("securitypolicyviolation", blocked);
  }, [google]);

  const change = (n: number) =>
    setZoom((z) =>
      Math.max(Math.max(size.w, size.h) / 8192 / base, Math.min(4, z * n)),
    );
  const options: [string, boolean, (v: boolean) => void][] = [
    ["Metro stations", st, setSt],
    ["Landmarks", pl, setPl],
    ["Map legend", legend, setLegend],
  ];
  return (
    <section
      ref={root}
      className={"atlas " + (tilt && !google ? "tilted" : "")}
      aria-label="Interactive Pune transit map"
    >
      {!google && (
        <div
          className="map-surface"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              c: { x: x + width / 2, y: y + height / 2 },
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const a = drag.current;
            if (a)
              setCenter({
                x: a.c.x - (e.clientX - a.x) / scale,
                y: a.c.y - (e.clientY - a.y) / scale,
              });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onDoubleClick={() => change(1.3)}
        >
          <svg
            className="cartography"
            width="100%"
            height="100%"
            viewBox={[x, y, width, height].join(" ")}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <image
              href="/map/pune-region.webp"
              x="-3328"
              y="-3584"
              width="8192"
              height="8192"
            />
            <image
              href="/map/pune.webp"
              x="0"
              y="0"
              width="2560"
              height="2560"
            />
            {lines.map((l) => (
              <g key={l.id}>
                {["#0b1523", colors[l.id]].map((color, i) => (
                  <polyline
                    key={color}
                    fill="none"
                    stroke={color}
                    strokeWidth={(i ? 3.7 : 8) / scale}
                    strokeLinejoin="round"
                    points={l.stationIds.map((id) => wkt(byId(id))).join(" ")}
                  />
                ))}
              </g>
            ))}
            {route.length > 1 && (
              <polyline
                points={route.map((id) => wkt(byId(id))).join(" ")}
                fill="none"
                stroke="#fff2ae"
                strokeLinejoin="round"
                strokeDasharray={5 / scale + " " + 7 / scale}
                strokeWidth={3 / scale}
              />
            )}
          </svg>
          {scale > 0.58 &&
            areas.map(
              ([name, lat, lng]) =>
                seen({ lat, lng }) && (
                  <span
                    key={name}
                    className="area-label"
                    style={pos({ lat, lng })}
                  >
                    {name}
                  </span>
                ),
            )}
          {scale > 0.85 && (
            <span
              className="river-label"
              style={pos({ lat: 18.5215, lng: 73.8431 })}
            >
              Mutha River
            </span>
          )}
          {st &&
            stations.map((s) => {
              if (!seen(s)) return null;
              const inter = s.lines.length === 2;
              const named =
                scale > 0.72 ||
                inter ||
                s.id === origin.id ||
                ["vanaz", "pcmc", "ramwadi", "swargate"].includes(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => select(s)}
                  aria-label={s.name + " metro station"}
                  title={s.name}
                  className={
                    "stop " +
                    (inter ? "inter " : "") +
                    (s.id === origin.id ? "origin-stop" : "")
                  }
                  style={
                    { ...pos(s), "--line": colors[s.lines[0]] } as CSSProperties
                  }
                >
                  <i />
                  {named && (
                    <b className={"station-text label-" + s.id}>
                      {s.id === "sambhaji-udyan" ? "Sambhaji Udyan" : s.name}
                    </b>
                  )}
                </button>
              );
            })}
          {pl &&
            places.map((p) => {
              if (!seen(p)) return null;
              const Icon =
                p.id === "saras-baug"
                  ? Trees
                  : p.id === "aga-khan-palace"
                    ? Building2
                    : Landmark;
              return (
                <button
                  key={p.id}
                  className={"pin pin-" + p.id + (hot === p.id ? " hot" : "")}
                  style={pos(p)}
                  onClick={() => select(p)}
                  aria-label={"Explore " + p.name}
                >
                  <span>
                    <Icon size={16} />
                  </span>
                  {scale > 0.47 && (
                    <b>
                      {p.id === "pataleshwar" ? "Pataleshwar Cave" : p.name}
                    </b>
                  )}
                </button>
              );
            })}
          {!stations.some((s) => s.id === origin.id) && (
            <span className="user-dot" style={pos(origin)} />
          )}
        </div>
      )}
      {google && (
        <iframe
          className={tilt ? "map-perspective" : ""}
          title={
            tilt
              ? "Google Maps · Perspective view"
              : transit
                ? "Google Maps · Transit"
                : "Google Maps · Pune"
          }
          src={mapUrl}
          allowFullScreen
          referrerPolicy="no-referrer"
          style={{ border: 0, width: "100%", height: "100%", display: "block" }}
          onError={() => setOffline(true)}
        />
      )}
      {!google && (
        <>
          <div className="map-vignette" />
          <div className="map-title">
            <div className="map-eyebrow">
              <span /> NETWORK EXPLORER
            </div>
            <h2>Pune transit map</h2>
            <div className="map-sub">
              {tilt ? "Tilted atlas view" : "Pune & Pimpri-Chinchwad"}
            </div>
          </div>
        </>
      )}
      {google && tilt && (
        <span className="map-mode-note">Perspective preview · 2D map</span>
      )}
      {google && transit && !tilt && (
        <a
          className="map-mode-note"
          href={fullTransit}
          target="_blank"
          rel="noreferrer"
        >
          Open full Google transit layer
        </a>
      )}
      <div className={"map-top-controls" + (google ? " google-controls" : "")}>
        <div className="dim-toggle">
          <button
            className={google && !transit && !tilt ? "chosen" : ""}
            aria-pressed={google && !transit && !tilt}
            onClick={() => {
              setOffline(false);
              setTransit(false);
              setTilt(false);
            }}
          >
            Google Maps
          </button>
          <button
            className={google && transit && !tilt ? "chosen" : ""}
            aria-pressed={google && transit && !tilt}
            onClick={() => {
              setOffline(false);
              setTransit(true);
              setTilt(false);
            }}
          >
            Transit
          </button>
          <button
            className={tilt ? "chosen" : ""}
            aria-pressed={tilt}
            onClick={() => {
              setOffline(false);
              setTilt(true);
            }}
          >
            <Box size={13} />
            Tilt
          </button>
          <button
            aria-pressed={offline}
            className={offline ? "chosen" : ""}
            onClick={() => {
              setOffline(true);
              setTilt(false);
            }}
          >
            Atlas
          </button>
        </div>
        {!google && (
          <button
            className={"map-square " + (layers ? "on" : "")}
            aria-label="Map layers"
            title="Map layers"
            onClick={() => setLayers(!layers)}
          >
            <Layers3 size={18} />
          </button>
        )}
        {layers && !google && (
          <div className="layer-menu">
            <strong>Map layers</strong>
            {options.map(([n, v, set]) => (
              <button key={n} onClick={() => set(!v)} aria-pressed={v}>
                <span>{n}</span>
                {v && <Check size={15} />}
              </button>
            ))}
          </div>
        )}
      </div>
      {!google && (
        <div className="map-tools">
          <button
            className="compass"
            title="Reset north-up view"
            aria-label="Reset north-up view"
            onClick={() => {
              setCenter(initial);
              setZoom(1);
              setTilt(false);
            }}
          >
            <Navigation size={18} fill="currentColor" />
          </button>
          <div className="zoom">
            <button onClick={() => change(1.3)} aria-label="Zoom in">
              <Plus size={18} />
            </button>
            <button onClick={() => change(1 / 1.3)} aria-label="Zoom out">
              <Minus size={18} />
            </button>
          </div>
          <button
            onClick={() => {
              setCenter(proj(origin));
              setZoom(1.3);
            }}
            aria-label="Center on origin"
            title="Center on origin"
          >
            <LocateFixed size={19} />
          </button>
        </div>
      )}
      {legend && !google && (
        <div className="map-legend">
          <span>
            <i className="line-a" />
            Aqua Line
          </span>
          <span>
            <i className="line-p" />
            Purple Line
          </span>
          <span>
            <i className="legend-inter" />
            Interchange
          </span>
        </div>
      )}
      {!google && (
        <div className="map-credit">
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>{" "}
          · Schematic corridors
        </div>
      )}
    </section>
  );
}
