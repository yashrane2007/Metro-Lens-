import { rideCost } from "./utils";
import { usePlaces } from "./usePlaces";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bookmark,
  Landmark,
  ChevronRight,
  LocateFixed,
  MapPin,
  TrainFront,
  X,
  ArrowUpRight,
} from "lucide-react";
import { stations, type Place } from "./atlas";
import {
  api,
  choices,
  getStation,
  isPlace,
  type Choice,
  type Status,
  type LivePlace,
  type Suggestion,
} from "./utils";
export function Field({
  label,
  kind,
  value,
  pick,
  origin,
  locate,
}: {
  label: string;
  kind: string;
  value: Choice | null;
  pick: (v: Choice) => void;
  origin: Choice;
  locate?: () => void;
}) {
  const [open, setOpen] = useState(false),
    [q, query] = useState("");
  const { results, lookup, select: resolve } = usePlaces(q, open, origin);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  function select(x: (typeof results)[number]) {
    resolve(x, (c) => {
      pick(c);
      setOpen(false);
      ref.current?.querySelector("input")?.blur();
    });
  }
  return (
    <div
      ref={ref}
      className={"choice-field " + kind}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <i className={"field-dot " + kind} />
      <div className="field-inner">
        <label htmlFor={"location-" + kind}>{label}</label>
        <input
          id={"location-" + kind}
          placeholder={
            kind === "to" ? "Where do you want to go?" : "Choose a location"
          }
          role="combobox"
          maxLength={100}
          aria-expanded={open}
          aria-controls={"opts-" + kind}
          autoComplete="off"
          value={open ? q : value?.name || ""}
          onFocus={() => {
            query("");
            setOpen(true);
          }}
          onChange={(e) => {
            query(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") e.currentTarget.blur();
            if (e.key === "Enter" && results[0]) select(results[0]);
            if (e.key === "ArrowDown") {
              e.preventDefault();
              ref.current
                ?.querySelector<HTMLButtonElement>("[role=option]")
                ?.focus();
            }
          }}
        />
      </div>
      {locate && (
        <button
          className="icon-btn location-btn"
          onClick={locate}
          aria-label="Use current location"
        >
          <LocateFixed size={16} />
        </button>
      )}
      {open && (
        <div className="choice-list" role="listbox" id={"opts-" + kind}>
          <div className="small-label">{lookup}</div>
          {results.map((x) => (
            <button
              role="option"
              aria-selected={x.id === value?.id}
              key={x.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(x)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown")
                  (e.currentTarget.nextElementSibling as HTMLElement)?.focus();
                if (e.key === "ArrowUp")
                  (
                    e.currentTarget.previousElementSibling as HTMLElement
                  )?.focus();
                if (e.key === "Escape") setOpen(false);
              }}
            >
              <MapPin size={14} />
              <span>
                {x.name}
                <small className="place-address">{x.address}</small>
              </span>
            </button>
          ))}

          {!lookup && !results.length && <p>No matching location.</p>}
        </div>
      )}
    </div>
  );
}
export function Card({
  p,
  show,
  saved,
  toggle,
}: {
  p: Place;
  show: (p: Place) => void;
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <article className="place-card">
      <button
        className="photo-button"
        aria-label={"Explore " + p.name}
        onClick={() => show(p)}
      >
        <img src={p.photo} alt={p.name} />
        <span className="photo-type">
          <Landmark size={12} />
          {p.category}
        </span>
      </button>
      <button
        className={"photo-save " + (saved ? "saved" : "")}
        aria-label={
          (saved ? "Remove from" : "Add to") + " saved places: " + p.name
        }
        onClick={toggle}
      >
        <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
      </button>
      <button className="place-info" onClick={() => show(p)}>
        <div>
          <h3>{p.name}</h3>
          <span>
            <TrainFront size={13} />
            {getStation(p.stationId).name} station
          </span>
        </div>
        <ChevronRight size={15} />
      </button>
    </article>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="modal"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-in">
        <div className="modal-head">
          <h2>{title}</h2>
          <button
            aria-label="Close dialog"
            className="icon-btn"
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export const prefInit = {
  time: "60",
  walk: "1500",
  budget: "",
  access: false,
  preference: "fastest",
  timeOfDay: "",
};
export type Prefs = typeof prefInit;
export function Preferences({
  value,
  change,
}: {
  value: Prefs;
  change: (x: Prefs) => void;
}) {
  const set = (k: keyof Prefs, v: string | boolean) =>
    change({ ...value, [k]: v });
  return (
    <div className="preferences">
      <label>
        Departure
        <input
          type="datetime-local"
          value={value.timeOfDay}
          onChange={(e) => set("timeOfDay", e.target.value)}
        />
      </label>
      <label>
        Preferred route
        <select
          value={value.preference}
          onChange={(e) => set("preference", e.target.value)}
        >
          <option value="fastest">Fastest available</option>
          <option value="less walking">Less walking</option>
          <option value="fewer transfers">Fewer transfers</option>
        </select>
      </label>
      <div className="field-grid">
        <label>
          Time budget
          <select
            value={value.time}
            onChange={(e) => set("time", e.target.value)}
          >
            {[15, 30, 45, 60, 90, 120].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Walking limit
          <select
            value={value.walk}
            onChange={(e) => set("walk", e.target.value)}
          >
            {[250, 500, 1000, 1500, 2500, 5000].map((n) => (
              <option key={n} value={n}>
                {n} m
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Spending budget (₹)
        <input
          type="number"
          min="0"
          placeholder="Any budget"
          value={value.budget}
          onChange={(e) => set("budget", e.target.value)}
        />
      </label>
      <label className="check-line">
        <input
          type="checkbox"
          checked={value.access}
          onChange={(e) => set("access", e.target.checked)}
        />
        Prioritize accessible entrances
      </label>
    </div>
  );
}
export function LiveResult({
  s,
  inspect,
}: {
  s: Suggestion;
  inspect: (p: LivePlace) => void;
}) {
  return (
    <article className="live-result">
      {s.place.photoUrl && (
        <>
          <img src={s.place.photoUrl} alt={s.place.name} />
          {s.place.photoAttributions?.map((a) => (
            <a key={a.uri} href={a.uri} target="_blank" rel="noreferrer">
              {a.displayName}
            </a>
          ))}
        </>
      )}
      <button className="link-btn" onClick={() => inspect(s.place)}>
        {s.place.name} <ChevronRight size={15} />
      </button>
      <div className="subtle">
        {s.route.durationMinutes} min · {s.route.walkingMeters} m walk{" "}
        {s.place.rating != null &&
          " · " + s.place.rating + " ★ (" + s.place.ratingCount + ")"}
      </div>
      {s.exceedsLimits && <p>Outside your time or walking limit</p>}
      {s.place.openNow === false && (
        <p>Closed now · check hours before leaving</p>
      )}
      {s.route.ridePaise > 0 && (
        <p>
          Rickshaw / cab est. {rideCost(s.route.ridePaise)} at ₹19/km · Original
          route time
        </p>
      )}
      <p>{s.reason}</p>
      <a href={s.place.mapsUrl} target="_blank" rel="noreferrer">
        Google Maps <ArrowUpRight size={12} />
      </a>
    </article>
  );
}
