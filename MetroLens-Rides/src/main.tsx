import { rideCost } from "./utils";
import { usePlaces } from "./usePlaces";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Navigation,
  Compass,
  ScanLine,
  Users,
  Bookmark,
  Settings2,
  TrainFront,
  TrainFrontTunnel,
  BusFront,
  Footprints,
  MapPin,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Route,
  SlidersHorizontal,
  Box,
  ArrowDownUp,
  ArrowUpRight,
  Landmark,
  X,
  Share2,
  Copy,
  Camera,
  Waypoints,
  Info,
  LoaderCircle,
  Link as LinkIcon,
} from "lucide-react";
import {
  places,
  stations,
  lines,
  defaultOriginId,
  metroSource,
  type Place,
} from "./atlas";
import {
  type Choice,
  type Section,
  type Status,
  type Point,
  type Journey,
  type Suggestion,
  type LivePlace,
  choices,
  km,
  load,
  save,
  api,
  near,
  itinerary,
  isPlace,
  getStation,
  getPlace,
  directions,
} from "./utils";
import {
  Field,
  Card,
  Modal,
  Preferences,
  prefInit,
  type Prefs,
  LiveResult,
} from "./Widgets";
import { TransitMap } from "./Map";
import "./style.css";
const sections = [
  ["Navigate", Navigation],
  ["Discover", Compass],
  ["Experience", ScanLine],
  ["Connect", Users],
] as const;
const modes = [
  ["metro", "Metro", TrainFront],
  ["local", "Local", TrainFrontTunnel],
  ["bus", "Bus", BusFront],
  ["walk", "Walk", Footprints],
] as const;
const offline: Status = {
  places: false,
  routes: false,
  gemini: false,
  mapsBrowserKey: "",
};
const query = new URLSearchParams(location.search);
const byId = (key: string | null) => choices.find((c) => c.id === key);
function App() {
  const [section, setSection] = useState<Section>("Navigate"),
    [origin, setOrigin] = useState<Choice>(
      () => byId(query.get("from")) || getStation(defaultOriginId),
    ),
    [dest, setDest] = useState<Choice | null>(
      () => byId(query.get("to")) || null,
    ),
    [mode, setMode] = useState<string>("metro");
  const [status, setStatus] = useState<Status>(offline),
    [saved, setSaved] = useState<string[]>(() => load("saved", [])),
    [prefs, setPrefs] = useState<Prefs>(() => load("prefs", prefInit)),
    [dark, setDark] = useState(() => load("dark", false));
  const [modal, setModal] = useState(""),
    [search, setSearch] = useState(""),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [sheet, setSheet] = useState(true);
  const [focus, setFocus] = useState<{ point: Point; seq: number } | null>(
      null,
    ),
    [fit, setFit] = useState<Point[] | null>(null),
    [tilt, setTilt] = useState(false),
    [detail, setDetail] = useState<Choice | null>(null);
  const [path, setPath] = useState<string[]>([]),
    [hasPlan, setHasPlan] = useState(false),
    [preview, setPreview] = useState(false),
    [routes, setRoutes] = useState<Journey[]>([]),
    [liveIndex, setLiveIndex] = useState(0),
    [step, setStep] = useState(0);
  const [discover, setDiscover] = useState("Explore"),
    [category, setCategory] = useState("All"),
    [suggested, setSuggested] = useState(false),
    [suggestions, setSuggestions] = useState<Suggestion[]>([]),
    [feature, setFeature] = useState(0),
    [other, setOther] = useState<Choice | null>(null),
    [meeting, setMeeting] = useState<Choice | null>(null),
    [livePlace, setLivePlace] = useState<LivePlace | null>(null);
  const [experience, setExperience] = useState("Virtual window"),
    [scanned, setScanned] = useState<any>(null),
    [detourTime, setDetourTime] = useState("20"),
    [share, setShare] = useState("");
  const seq = useRef(0),
    noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    scroll = useRef<HTMLDivElement>(null);
  const live = routes[liveIndex] || null,
    filtered = places.filter(
      (p) => category === "All" || p.category === category,
    ),
    landmark = detail && getPlace(detail.id),
    segs = path.map(getStation);
  useEffect(() => {
    api<Status>("status")
      .then(setStatus)
      .catch(() => {});
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch("");
        setModal((m) => (m === "search" ? "" : "search"));
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => save("saved", saved), [saved]);
  useEffect(() => save("prefs", prefs), [prefs]);
  useEffect(() => save("dark", dark), [dark]);
  useEffect(() => {
    if (hasPlan && section === "Navigate")
      document
        .querySelector(".route-results")
        ?.scrollIntoView({ block: "nearest" });
    else scroll.current?.scrollTo(0, 0);
  }, [section, hasPlan, discover]);
  useEffect(() => {
    if (!busy && (suggested || routes.length || error))
      requestAnimationFrame(() =>
        scroll.current
          ?.querySelector(".live-results,.route-results,.result")
          ?.scrollIntoView({ block: "nearest" }),
      );
  }, [busy, suggested, routes, error]);
  function notify(m: string) {
    setToast(m);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setToast(""), 4500);
  }
  function cancel() {
    seq.current++;
    setBusy("");
    setError("");
    setMeeting(null);
    setSuggested(false);
    setSuggestions([]);
  }
  function nav(s: Section) {
    cancel();
    setSection(s);
    setDetail(null);
    setModal("");
    setSheet(true);
    setPreview(false);
    if (s === "Discover") {
      setDiscover("Explore");
      setCategory("All");
    }
  }
  function clearPlan() {
    cancel();
    setHasPlan(false);
    setRoutes([]);
    setPath([]);
    setFit(null);
    setPreview(false);
    setMeeting(null);
  }
  function move(p: Point) {
    setFit(null);
    setFocus({ point: p, seq: Date.now() });
  }
  function inspect(p: Choice) {
    setDetail(p);
    move(p);
    setModal("");
    if (innerWidth < 740) setSheet(false);
  }
  function toggleSave(id: string) {
    setSaved((a) => (a.includes(id) ? a.filter((s) => s !== id) : [...a, id]));
  }
  function chooseOrigin(s: Choice) {
    clearPlan();
    setOrigin(s);
    move(s);
  }
  function chooseDest(s: Choice) {
    clearPlan();
    setDest(s);
    move(s);
  }
  function findMe() {
    if (!navigator.geolocation) {
      notify("Choose a starting point manually.");
      return;
    }
    notify("Locating your device…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p = {
          id: "device",
          name: "My current location",
          lat: coords.latitude,
          lng: coords.longitude,
        };
        if (km(p, getStation(defaultOriginId)) > 55) {
          notify("Choose a starting point within Pune.");
          return;
        }
        chooseOrigin(p);
        notify("Current location set.");
      },
      () => notify("Location unavailable. Choose a starting point manually."),
      { timeout: 10000 },
    );
  }
  function prefBody() {
    return {
      origin: { lat: origin.lat, lng: origin.lng },
      mode,
      preference: prefs.access ? "less walking" : prefs.preference,
      departureTime: prefs.timeOfDay
        ? new Date(prefs.timeOfDay).toISOString()
        : undefined,
      timeMinutes: +prefs.time,
      maxWalkMeters: +prefs.walk,
      budget: prefs.budget ? "₹" + prefs.budget : undefined,
      accessible: prefs.access,
      interests: category === "All" ? [] : [category],
    };
  }
  async function run(
    label: string,
    fn: () => Promise<any>,
    done: (v: any) => void,
  ) {
    const ticket = ++seq.current;
    setBusy(label);
    setError("");
    try {
      const val = await fn();
      if (seq.current === ticket) done(val);
    } catch (e) {
      if (seq.current === ticket)
        setError((e as Error).message || "Could not complete this request.");
    } finally {
      if (seq.current === ticket) setBusy("");
    }
  }
  function plan(target: Choice | null = dest) {
    if (!target) {
      document.getElementById("location-to")?.focus();
      return;
    }
    if (target.id === origin.id) {
      notify("Choose a different destination.");
      return;
    }
    nav("Navigate");
    setDest(target);
    setStep(0);
    const overview = mode === "metro" ? itinerary(origin, target) : [];
    setPath(overview);
    setFit([origin, ...overview.map(getStation), target]);
    setHasPlan(true);
    setRoutes([]);
    setLiveIndex(0);
    run(
      "Checking live routes",
      () =>
        api("routes", {
          ...prefBody(),
          destination: { lat: target.lat, lng: target.lng },
        }),
      (r) => {
        setRoutes(r.routes);
        if (!r.routes.length)
          setError("Google returned no journeys for these preferences.");
      },
    );
  }
  function suggest() {
    cancel();
    setSuggested(true);
    if (!status.places || !status.routes) return;
    run(
      "Finding verified journeys",
      () => api("suggest", prefBody()),
      (r) => setSuggestions(r.suggestions),
    );
  }
  async function showLivePlace(p: LivePlace) {
    setLivePlace(p);
    setModal("live-place");
    try {
      const r = await api("places/" + encodeURIComponent(p.id));
      setLivePlace((a) => (a?.id === p.id ? r.place : a));
    } catch {
      /* Keep existing summary. */
    }
  }
  function findMeeting() {
    if (!other) return;
    cancel();
    localMeeting(other);
    if (status.routes && status.places) {
      setSuggested(true);
      run(
        "Comparing journeys",
        () => api("meet", { ...prefBody(), otherOrigin: other }),
        (r) => {
          setSuggestions(
            r.meetings.map((m: any) => ({
              ...m,
              reason:
                "Other journey · " +
                m.otherRoute.durationMinutes +
                " min" +
                (m.otherRoute.ridePaise
                  ? " · Other cab est. " + rideCost(m.otherRoute.ridePaise)
                  : ""),
            })),
          );
          if (r.meetings[0]) {
            setMeeting(null);
            move(r.meetings[0].place.location);
          }
        },
      );
      return;
    }
  }
  function localMeeting(other: Choice) {
    const best = stations
      .map((s) => ({
        s,
        a: itinerary(origin, s).length - 1,
        b: itinerary(other, s).length - 1,
      }))
      .sort(
        (x, y) =>
          Math.max(x.a, x.b) - Math.max(y.a, y.b) ||
          Math.abs(x.a - x.b) - Math.abs(y.a - y.b),
      )[0];
    setMeeting(best.s);
    move(best.s);
  }
  function linkTrip() {
    if (!dest) return;
    if (!byId(origin.id) || !byId(dest.id))
      setShare(
        directions(origin, dest, mode === "walk" ? "walking" : "transit"),
      );
    else {
      const u = new URL(location.href);
      u.search = "";
      u.searchParams.set("from", origin.id);
      u.searchParams.set("to", dest.id);
      setShare(u.toString());
    }
    setModal("share");
  }
  function scanner(file: File | undefined) {
    if (!file) return;
    if (!status.gemini) {
      setError("Connect Gemini to identify a landmark from a photo.");
      return;
    }
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 15000000
    ) {
      setError("Choose a JPEG, PNG or WebP under 15 MB.");
      return;
    }
    setScanned(null);
    run(
      "Identifying landmark",
      async () => {
        const image = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, 1280 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        canvas
          .getContext("2d")!
          .drawImage(image, 0, 0, canvas.width, canvas.height);
        image.close();
        return api("scan", {
          image: canvas.toDataURL("image/jpeg", 0.8).split(",")[1],
          mimeType: "image/jpeg",
        });
      },
      setScanned,
    );
  }
  function nextStop() {
    const i = preview ? (step + 1) % segs.length : 0;
    setPreview(true);
    setStep(i);
    move(segs[i]);
  }
  const cards = (arr: Place[]) =>
    arr.map((p) => (
      <Card
        key={p.id}
        p={p}
        show={inspect}
        saved={saved.includes(p.id)}
        toggle={() => toggleSave(p.id)}
      />
    ));
  const pageTitle = {
    Navigate: "Journey planner",
    Discover: "Discover Pune",
    Experience: "Journey experience",
    Connect: "Plan together",
    Saved: "Saved places",
    Settings: "Workspace settings",
  }[section];
  const prefButton = (
    <button
      className="filter"
      title="Journey preferences"
      aria-label="Journey preferences"
      onClick={() => setModal("preferences")}
    >
      <SlidersHorizontal size={15} />
    </button>
  );
  const issues = (
    <>
      {busy && (
        <div className="notice">
          <LoaderCircle className="spin" size={16} />
          {busy}…
        </div>
      )}
      {error && (
        <div className="notice warn" role="alert">
          <Info size={16} />
          {error}
        </div>
      )}
    </>
  );
  const results = (
    <>
      {issues}
      {suggested && !busy && !error && (
        <div className="card-list live-results">
          {suggestions.length ? (
            suggestions.map((s) => (
              <LiveResult key={s.place.id} s={s} inspect={showLivePlace} />
            ))
          ) : (
            <p>No verified matches for these preferences.</p>
          )}
        </div>
      )}
    </>
  );
  const from = (
    <Field
      label="From"
      kind="from"
      value={origin}
      pick={chooseOrigin}
      locate={findMe}
      origin={origin}
    />
  );
  const to = (
    <Field
      label="To"
      kind="to"
      value={dest}
      pick={chooseDest}
      origin={origin}
    />
  );
  const chips = (labels: string[]) => (
    <div className="chips">
      {labels.map((s) => (
        <button
          key={s}
          className={category === s ? "selected" : ""}
          onClick={() => {
            cancel();
            setCategory(s);
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
  const tabs = (
    labels: string[],
    active: string,
    update: (s: string) => void,
  ) => (
    <div className="feature-tabs">
      {labels.map((s) => (
        <button
          key={s}
          onClick={() => {
            cancel();
            setCategory("All");
            update(s);
          }}
          className={active === s ? "selected" : ""}
        >
          {s}
        </button>
      ))}
    </div>
  );
  const {
    results: hits,
    lookup,
    select: resolveHit,
  } = usePlaces(search, modal === "search", origin);
  function pickHit(hit: (typeof hits)[number]) {
    resolveHit(hit, (c, p) => {
      if (!p) return inspect(c);
      move(c);
      setLivePlace(p);
      setModal("live-place");
    });
  }
  return (
    <div className={"app " + (dark ? "dark" : "")}>
      <header className="appbar">
        <div className="brand">
          <img src="/mark.svg" alt="" />
          <strong>MetroLens</strong>
          <span className="ai-mark">AI</span>
        </div>
        <div className="head-divider" />
        <span className="workspace-name">
          Discover beyond your destination.
        </span>
        <div className="header-end">
          <button className="city-btn" onClick={() => setModal("region")}>
            <MapPin size={14} />
            Pune, India
            <ChevronDown size={13} />
          </button>
          <span className="head-divider" />
          <button
            className="header-search"
            onClick={() => {
              setModal("search");
              setSearch("");
            }}
            aria-label="Search workspace"
          >
            <Search size={16} />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            className="profile"
            aria-label="Workspace settings"
            onClick={() => nav("Settings")}
          >
            <Settings2 size={17} />
          </button>
        </div>
      </header>
      <main className="shell">
        <nav className="rail" aria-label="Workspace navigation">
          <div className="rail-main">
            {sections.map(([name, Icon]) => (
              <button
                key={name}
                className={section === name ? "active" : ""}
                onClick={() => nav(name)}
              >
                <Icon size={21} />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <div className="rail-bottom">
            <button
              className={section === "Saved" ? "active" : ""}
              onClick={() => nav("Saved")}
            >
              <Bookmark size={20} />
              <span>Saved</span>
            </button>
            <button
              className={section === "Settings" ? "active" : ""}
              onClick={() => nav("Settings")}
            >
              <Settings2 size={20} />
              <span>Settings</span>
            </button>
          </div>
        </nav>
        <aside className={"panel " + (sheet ? "sheet-open" : "sheet-closed")}>
          <button
            className="sheet-handle"
            aria-label={sheet ? "Collapse planner" : "Expand planner"}
            onClick={() => setSheet(!sheet)}
          >
            <i />
          </button>
          <div className="panel-scroll" ref={scroll}>
            <div className="panel-head">
              <div className="eyebrow">
                <span className="blue-dash" />
                {section === "Navigate"
                  ? "MOBILITY WORKSPACE"
                  : section.toUpperCase()}
              </div>
              <h1>{pageTitle}</h1>
              <p>
                {section === "Navigate"
                  ? "Find your way across Pune by transit."
                  : section === "Discover"
                    ? "Explore the city beyond your usual stops."
                    : section === "Experience"
                      ? "See the city through your journey."
                      : section === "Connect"
                        ? "Find a meeting point or share a journey."
                        : section === "Saved"
                          ? "Your bookmarked places for this session."
                          : "Manage this session and its connections."}
              </p>
            </div>
            {section === "Navigate" && (
              <>
                <div className="route-form">
                  <div className="location-stack">
                    {from}
                    <button
                      className="swap"
                      aria-label="Swap origin and destination"
                      title="Swap locations"
                      onClick={() => {
                        if (dest) {
                          clearPlan();
                          setOrigin(dest);
                          setDest(origin);
                        } else
                          notify("Choose a destination to swap locations.");
                      }}
                    >
                      <ArrowDownUp size={14} />
                    </button>
                    {to}
                  </div>
                  <div className="form-label-row">
                    <span className="form-label">Transport mode</span>
                    {prefButton}
                  </div>
                  <div className="modes">
                    {modes.map(([id, label, Icon]) => (
                      <button
                        className={mode === id ? "active" : ""}
                        key={id}
                        onClick={() => {
                          clearPlan();
                          setMode(id);
                        }}
                        aria-pressed={mode === id}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    ))}
                  </div>
                  <button className="primary plan-btn" onClick={() => plan()}>
                    <Route size={17} />
                    Plan journey
                  </button>
                  <button
                    className="ai-btn"
                    onClick={() => {
                      nav("Discover");
                      setDiscover("AI Suggest");
                    }}
                  >
                    <Sparkles size={16} />
                    AI Suggest
                    <ChevronRight size={15} />
                  </button>
                </div>
                {issues}
                {hasPlan && dest ? (
                  <div className="block route-results">
                    <div className="block-heading">
                      <h2>Your journey</h2>
                      <button
                        className="icon-btn"
                        onClick={linkTrip}
                        aria-label="Share journey"
                      >
                        <Share2 size={16} />
                      </button>
                    </div>
                    {live ? (
                      <>
                        <div className="chips">
                          {routes.map((r, i) => (
                            <button
                              key={r.id}
                              className={i === liveIndex ? "selected" : ""}
                              onClick={() => setLiveIndex(i)}
                            >
                              {r.durationMinutes} min
                            </button>
                          ))}
                        </div>
                        <p className="subtle">
                          {live.walkingMeters} m walk · {live.transfers}{" "}
                          transfers {live.fare && " · Transit " + live.fare}
                          {live.ridePaise > 0 && (
                            <>
                              {" "}
                              · Rickshaw / cab est. {rideCost(live.ridePaise)}
                            </>
                          )}
                        </p>
                        {live.ridePaise > 0 && (
                          <p className="small-note">
                            ₹19/km based on walking distance. Map and times
                            reflect the original Google route. Road distance and
                            actual fare may vary.
                          </p>
                        )}
                        <ol className="timeline">
                          {live.segments.map((s, i) =>
                            s.mode === "RIDE" ? (
                              <li key={i}>
                                <strong>
                                  Rickshaw / cab · est. {rideCost(s.farePaise!)}
                                </strong>
                                <span>
                                  {s.from} → {s.to}
                                </span>
                                <span>
                                  {Number((s.distanceMeters / 1000).toFixed(3))}{" "}
                                  km × ₹19/km
                                </span>
                              </li>
                            ) : (
                              <li key={i}>
                                <strong>
                                  {s.mode === "WALK"
                                    ? "Walk"
                                    : s.line || "Transit"}
                                </strong>
                                <span>
                                  {s.mode === "WALK"
                                    ? s.instruction ||
                                      "Walk " + s.distanceMeters + " m"
                                    : [s.from, s.to]
                                        .filter(Boolean)
                                        .join(" → ")}
                                </span>
                                {s.mode === "TRANSIT" && (
                                  <span>
                                    {[
                                      s.headsign && "Towards " + s.headsign,
                                      s.stops && s.stops + " stops",
                                      [s.departure, s.arrival]
                                        .filter(Boolean)
                                        .map((t) =>
                                          new Date(t!).toLocaleTimeString(
                                            "en-IN",
                                            {
                                              hour: "numeric",
                                              minute: "2-digit",
                                              timeZone: "Asia/Kolkata",
                                            },
                                          ),
                                        )
                                        .join(" – "),
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                )}
                              </li>
                            ),
                          )}
                        </ol>
                        {segs.length > 0 && (
                          <button className="outline wide" onClick={nextStop}>
                            Preview metro network stops
                          </button>
                        )}
                        <small>
                          Google Routes ·{" "}
                          {Array.from(
                            new Set(
                              live.segments.flatMap(
                                (s) => s.agencies?.map((a) => a.name) || [],
                              ),
                            ),
                          ).join(", ")}
                        </small>
                      </>
                    ) : path.length > 0 ? (
                      <>
                        <div className="route-kind">
                          <TrainFront size={14} />
                          Metro network overview
                        </div>
                        <div className="route-stat">
                          {path.length - 1}{" "}
                          {path.length === 2 ? "stop" : "stops"}
                          <span>
                            {" "}
                            ·{" "}
                            {segs[0].lines.every(
                              (l) => !segs[segs.length - 1].lines.includes(l),
                            )
                              ? "1 transfer"
                              : "Direct corridor"}
                          </span>
                        </div>
                        <ol className="timeline">
                          {segs.map((s, i) => (
                            <li
                              key={s.id}
                              className={preview && step === i ? "current" : ""}
                            >
                              <button
                                onClick={() => {
                                  setStep(i);
                                  move(s);
                                }}
                              >
                                {s.name}
                              </button>
                              <span>
                                {s.lines
                                  .map(
                                    (id) =>
                                      lines.find((l) => l.id === id)?.name,
                                  )
                                  .join(" · ")}
                              </span>
                            </li>
                          ))}
                        </ol>
                        <p className="small-note">
                          Station sequence from Pune Metro. Check live
                          directions for departure times, fares and last-mile
                          walking.
                        </p>
                        <button className="outline wide" onClick={nextStop}>
                          {preview
                            ? "Next station"
                            : "Preview station sequence"}{" "}
                          <ChevronRight size={15} />
                        </button>
                      </>
                    ) : (
                      <p className="small-note">
                        Open directions to check the available{" "}
                        {mode === "walk"
                          ? "walking"
                          : mode === "local"
                            ? "local train"
                            : "bus"}{" "}
                        route for this trip.
                      </p>
                    )}
                    <a
                      className="external-link"
                      href={directions(
                        origin,
                        dest,
                        mode === "walk" ? "walking" : "transit",
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open live directions <ArrowUpRight size={14} />
                    </a>
                    <button className="text-btn" onClick={clearPlan}>
                      Clear journey
                    </button>
                  </div>
                ) : (
                  <section className="block discovery-preview">
                    <div className="block-heading">
                      <h2>Station-side discoveries</h2>
                      <button
                        className="text-btn"
                        onClick={() => nav("Discover")}
                      >
                        View all <ChevronRight size={13} />
                      </button>
                    </div>
                    {cards([places[feature]])}
                    <div className="carousel">
                      <div className="dots">
                        {places.map((p, i) => (
                          <button
                            key={p.id}
                            aria-label={"Show " + p.name}
                            className={feature === i ? "selected" : ""}
                            onClick={() => setFeature(i)}
                          />
                        ))}
                      </div>
                      <div>
                        <button
                          aria-label="Previous place"
                          onClick={() =>
                            setFeature(
                              (feature + places.length - 1) % places.length,
                            )
                          }
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          aria-label="Next place"
                          onClick={() =>
                            setFeature((feature + 1) % places.length)
                          }
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  </section>
                )}
              </>
            )}
            {section === "Discover" && (
              <div className="body-block">
                {tabs(
                  ["Explore", "AI Suggest", "Transit reach", "Detour"],
                  discover,
                  setDiscover,
                )}
                {discover === "Explore" && (
                  <>
                    {chips(["All", "Heritage", "Park", "Museum"])}
                    <div className="card-list">{cards(filtered)}</div>
                  </>
                )}
                {discover === "AI Suggest" && (
                  <>
                    {from}
                    <div className="form-label-row">
                      <b>Interests</b>
                      {prefButton}
                    </div>
                    {chips([
                      "All",
                      "Heritage",
                      "Museum",
                      "Park",
                      "Cafés",
                      "Food",
                      "Shopping",
                      "Entertainment",
                      "Education",
                      "Essential services",
                    ])}
                    <p className="small-note">
                      Up to {prefs.time} min ·{" "}
                      {Number(prefs.walk).toLocaleString()} m walking
                    </p>
                    <button
                      className="primary wide"
                      disabled={!!busy}
                      onClick={suggest}
                    >
                      <Sparkles size={16} />
                      Suggest places
                    </button>
                    {suggested && !busy && !suggestions.length ? (
                      <div className="mt">
                        <div className="notice">
                          <Info size={16} />
                          {error || "No matching live journeys."} Curated places
                          are ordered by metro stops from {near(origin).name}.
                        </div>
                        <div className="card-list">
                          {filtered.length ? (
                            cards(
                              [...filtered].sort(
                                (a, b) =>
                                  itinerary(origin, a).length -
                                  itinerary(origin, b).length,
                              ),
                            )
                          ) : (
                            <p>No curated places for this interest.</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      results
                    )}
                  </>
                )}
                {discover === "Transit reach" && (
                  <>
                    {from}
                    <p className="small-note">
                      Landmarks ordered by metro stops from {near(origin).name}.
                      Counts exclude the final walk.
                    </p>
                    {[...places]
                      .sort(
                        (a, b) =>
                          itinerary(origin, a).length -
                          itinerary(origin, b).length,
                      )
                      .map((p) => (
                        <button
                          className="list-row"
                          key={p.id}
                          onClick={() => inspect(p)}
                        >
                          <img src={p.photo} alt="" />
                          <span>
                            <b>{p.name}</b>
                            <small>
                              {itinerary(origin, p).length - 1} metro stops ·{" "}
                              {near(p).name}
                            </small>
                          </span>
                          <ChevronRight size={15} />
                        </button>
                      ))}
                  </>
                )}
                {discover === "Detour" && (
                  <>
                    {from}
                    {to}
                    <label className="select-label">
                      Extra travel time
                      <select
                        value={detourTime}
                        onChange={(e) => {
                          cancel();
                          setDetourTime(e.target.value);
                        }}
                      >
                        {["10", "20", "30", "45", "60"].map((n) => (
                          <option value={n} key={n}>
                            {n} min
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="primary wide"
                      disabled={!dest || !!busy}
                      onClick={() => {
                        cancel();
                        setSuggested(true);
                        run(
                          "Checking detours",
                          () =>
                            api("detour", {
                              ...prefBody(),
                              destination: dest,
                              maxDetourMinutes: +detourTime,
                            }),
                          (r) =>
                            setSuggestions(
                              r.detours.map((d: any) => ({
                                ...d,
                                reason:
                                  d.addedMinutes +
                                  " min added to the direct trip." +
                                  (d.onwardRoute.ridePaise
                                    ? " Onward cab est. " +
                                      rideCost(d.onwardRoute.ridePaise)
                                    : ""),
                              })),
                            ),
                        );
                      }}
                    >
                      <Waypoints size={16} />
                      Find a detour
                    </button>
                    {results}
                    {suggested &&
                      !busy &&
                      !suggestions.length &&
                      dest &&
                      mode === "metro" && (
                        <div className="live-results">
                          <p className="small-note">
                            Metro alternatives by extra stops. Walking and the
                            time limit are unverified.
                          </p>
                          {places
                            .filter(
                              (p) => p.id !== origin.id && p.id !== dest.id,
                            )
                            .map((p) => ({
                              p,
                              extra:
                                itinerary(origin, p).length +
                                itinerary(p, dest).length -
                                itinerary(origin, dest).length -
                                1,
                            }))
                            .sort((a, b) => a.extra - b.extra)
                            .map(({ p, extra }) => (
                              <button
                                key={p.id}
                                className="list-row"
                                onClick={() => inspect(p)}
                              >
                                <img src={p.photo} alt="" />
                                <span>
                                  <b>{p.name}</b>
                                  <small>
                                    +{extra} stops · {near(p).name} ·{" "}
                                    {km(p, near(p)).toFixed(1)} km straight-line
                                  </small>
                                </span>
                              </button>
                            ))}
                        </div>
                      )}
                  </>
                )}
              </div>
            )}
            {section === "Experience" && (
              <div className="body-block">
                {tabs(
                  ["Virtual window", "Landmark scanner"],
                  experience,
                  setExperience,
                )}
                {experience === "Virtual window" ? (
                  <>
                    <p className="small-note">
                      Select a landmark to frame it on the map. Use Tilt for a
                      perspective preview of a 2D Google map.
                    </p>
                    <button
                      className="outline wide"
                      onClick={() => setTilt(!tilt)}
                    >
                      <Box size={16} />
                      {tilt ? "Return to 2D" : "Open tilted view"}
                    </button>
                    {places.map((p) => (
                      <button
                        key={p.id}
                        className="list-row"
                        onClick={() => {
                          setTilt(true);
                          inspect(p);
                        }}
                      >
                        <img src={p.photo} alt="" />
                        <span>
                          <b>{p.name}</b>
                          <small>{p.area}</small>
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    <p>Identify a Pune landmark from a photo using Gemini.</p>
                    <label className="upload">
                      <Camera size={25} />
                      Choose a landmark photo
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          scanner(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      <small>
                        JPEG, PNG or WebP · up to 15 MB · resized on device
                      </small>
                    </label>
                    {issues}
                    {scanned && (
                      <div className="result">
                        <h3>{scanned.name || "Unidentified landmark"}</h3>
                        <p>{scanned.description}</p>
                        {scanned.places?.map((p: LivePlace) => (
                          <button
                            className="list-row"
                            key={p.id}
                            onClick={() => showLivePlace(p)}
                          >
                            {p.name}
                            <ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {section === "Connect" && (
              <div className="body-block">
                <h2>Meet in the middle</h2>
                <p className="small-note">
                  Compare two starting points to find a shared stop.
                </p>
                {from}
                <Field
                  label="Their starting point"
                  kind="meet-two"
                  value={other}
                  pick={(p) => {
                    cancel();
                    setOther(p);
                    setMeeting(null);
                  }}
                  origin={origin}
                />
                <button
                  className="primary wide"
                  disabled={!other || !!busy}
                  onClick={findMeeting}
                >
                  <Users size={16} />
                  Find meeting point
                </button>
                {results}
                {meeting && other && (
                  <div className="result">
                    <div className="small-label">METRO STOP COMPARISON</div>
                    <h3>{meeting.name}</h3>
                    <p>
                      {itinerary(origin, meeting).length - 1} stops from{" "}
                      {origin.name} · {itinerary(other, meeting).length - 1}{" "}
                      from {other.name}.
                    </p>
                    <button className="text-btn" onClick={() => plan(meeting)}>
                      Plan my journey <ChevronRight size={14} />
                    </button>
                  </div>
                )}
                <div className="sub-section">
                  <h2>Share a journey</h2>
                  <p className="small-note">
                    Send your starting point and destination together.
                  </p>
                  {to}
                  <button
                    className="outline wide"
                    disabled={!dest}
                    onClick={linkTrip}
                  >
                    <LinkIcon size={15} />
                    Create journey link
                  </button>
                </div>
              </div>
            )}
            {section === "Saved" && (
              <div className="body-block card-list">
                {saved.length ? (
                  cards(places.filter((p) => saved.includes(p.id)))
                ) : (
                  <div className="empty">
                    <Bookmark size={30} />
                    <h2>No saved places yet</h2>
                    <p>Bookmark a landmark to keep it here for this session.</p>
                    <button className="primary" onClick={() => nav("Discover")}>
                      Explore places
                    </button>
                  </div>
                )}
              </div>
            )}
            {section === "Settings" && (
              <div className="body-block">
                <h2>Appearance</h2>
                <button className="setting-row" onClick={() => setDark(!dark)}>
                  Dark workspace{" "}
                  <span className={"switch " + (dark ? "enabled" : "")}>
                    <i />
                  </span>
                </button>
                <button
                  className="setting-row"
                  onClick={() => setModal("preferences")}
                >
                  Journey preferences <SlidersHorizontal size={16} />
                </button>
                <div className="sub-section">
                  <h2>Live service connections</h2>
                  {[
                    ["Gemini", status.gemini],
                    ["Google Routes", status.routes],
                    ["Google Places", status.places],
                    ["Google Maps embed", true],
                  ].map(([n, v]) => (
                    <div className="setting-row" key={String(n)}>
                      {n}
                      <small>{v ? "Configured" : "Not connected"}</small>
                    </div>
                  ))}
                </div>
                <div className="sub-section">
                  <h2>Data sources</h2>
                  {[
                    [metroSource, "Pune Metro network"],
                    ["/photos/credits.html", "Landmark photo credits"],
                    ["/map/credit.txt", "Street map attribution"],
                  ].map(([url, title]) => (
                    <a
                      className="external-link"
                      key={url}
                      target="_blank"
                      href={url}
                      rel="noreferrer"
                    >
                      {title} <ArrowUpRight size={14} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
          <footer className="panel-footer">
            <span className="footer-symbol">
              <Waypoints size={14} />
            </span>{" "}
            Pune network <i /> <span>MetroLens Atlas</span>
          </footer>
        </aside>
        <div className="map-wrap">
          <TransitMap
            origin={origin}
            focus={focus}
            select={inspect}
            tilt={tilt}
            setTilt={setTilt}
            route={hasPlan && section === "Navigate" ? path : []}
            fit={fit}
            hot={detail?.id || null}
            journey={section === "Navigate" && hasPlan}
            mode={mode}
          />
          {detail && (
            <div className="inspector">
              <button
                className="ins-close"
                aria-label="Close details"
                onClick={() => setDetail(null)}
              >
                <X size={16} />
              </button>
              {landmark && (
                <img
                  className="ins-image"
                  src={landmark.photo}
                  alt={detail.name}
                />
              )}
              <div className="ins-body">
                <div className="small-label">
                  {landmark ? landmark.category : "METRO STATION"}
                </div>
                <h2>{detail.name}</h2>
                {landmark ? (
                  <>
                    <p>{landmark.description}</p>
                    <div className="subtle">
                      <TrainFront size={14} />
                      {near(detail).name} station
                    </div>
                    <a
                      className="external-link"
                      href={landmark.source}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Place information <ArrowUpRight size={12} />
                    </a>
                  </>
                ) : (
                  <p>
                    {near(detail)
                      .lines.map((l) => lines.find((v) => v.id === l)?.name)
                      .join(" · ")}{" "}
                    · Pune Metro
                  </p>
                )}
                <div className="ins-actions">
                  <button className="primary" onClick={() => plan(detail)}>
                    <Route size={15} />
                    Plan journey
                  </button>
                  {landmark && (
                    <button
                      className="outline"
                      aria-label="Bookmark landmark"
                      onClick={() => toggleSave(detail.id)}
                    >
                      <Bookmark
                        size={16}
                        fill={
                          saved.includes(detail.id) ? "currentColor" : "none"
                        }
                      />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          {preview && segs[step] && (
            <div className="journey-strip">
              <TrainFront size={16} />
              <b>{segs[step].name}</b> · {step + 1}/{segs.length}
              <button onClick={nextStop} aria-label="Next station">
                <ChevronRight size={16} />
              </button>
              <button
                onClick={() => setPreview(false)}
                aria-label="Close station preview"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      </main>
      {modal === "preferences" && (
        <Modal title="Journey preferences" close={() => setModal("")}>
          <Preferences
            value={prefs}
            change={(p) => {
              setPrefs(p);
              clearPlan();
            }}
          />
          <button className="primary wide" onClick={() => setModal("")}>
            Done
          </button>
        </Modal>
      )}
      {modal === "region" && (
        <Modal title="Pune network" close={() => setModal("")}>
          <p>
            The atlas covers Pune and Pimpri-Chinchwad. Select a station or
            landmark to begin exploring.
          </p>
          {lines.map((l) => (
            <div className="setting-row" key={l.id}>
              <b>{l.name}</b>
              <small>
                {getStation(l.stationIds[0]).name} –{" "}
                {getStation(l.stationIds.at(-1)!).name}
              </small>
            </div>
          ))}
          <button
            className="primary wide"
            onClick={() => {
              setModal("");
              setFit([...stations]);
              setDetail(null);
              setSheet(false);
            }}
          >
            Show entire network
          </button>
        </Modal>
      )}
      {modal === "search" && (
        <Modal title="Search Google Maps" close={() => setModal("")}>
          <div className="command">
            <Search size={17} />
            <input
              autoFocus
              placeholder="Search Pune addresses, stations and places"
              value={search}
              maxLength={100}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits.length) pickHit(hits[0]);
              }}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="commands">
            <p role="status">{lookup}</p>
            {hits.map((p) => (
              <button key={p.id} onClick={() => pickHit(p)}>
                <Search size={15} />
                <span>
                  {p.name}
                  <small className="place-address">{p.address}</small>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === "share" && (
        <Modal title="Share this journey" close={() => setModal("")}>
          <p>
            {origin.name} → {dest?.name}
          </p>
          <input
            className="share-input"
            readOnly
            value={share}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="primary wide"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(share);
                setModal("");
                notify("Journey link copied.");
              } catch {
                document
                  .querySelector<HTMLInputElement>(".share-input")
                  ?.select();
              }
            }}
          >
            <Copy size={15} />
            Copy link
          </button>
        </Modal>
      )}
      {modal === "live-place" && livePlace && (
        <Modal title={livePlace.name} close={() => setModal("")}>
          <p>{livePlace.address}</p>
          <p>
            {livePlace.rating != null
              ? livePlace.rating +
                " ★ · " +
                livePlace.ratingCount +
                " Google ratings"
              : "Rating unavailable"}
          </p>
          {livePlace.reviews?.slice(0, 3).map((r, i) => (
            <blockquote key={i}>
              <b>{r.author}</b>
              <p>{r.text}</p>
            </blockquote>
          ))}
          <a
            className="external-link"
            href={livePlace.mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Photos and reviews on Google Maps <ArrowUpRight size={14} />
          </a>
          <button
            className="primary wide"
            onClick={() => {
              plan({
                id: livePlace.id,
                name: livePlace.name,
                ...livePlace.location,
              });
            }}
          >
            Plan journey
          </button>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Info size={16} />
          {toast}
          <button onClick={() => setToast("")} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
