"use client";
import React, { createContext, useContext } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  FolderOpen,
  History,
  LayoutDashboard,
  Users,
  Shield,
  ChevronDown,
  Search,
  Flag,
  FileSearch,
  SquareCheckBig,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import {
  type Kind,
  type Entry,
  type Data,
  type Action,
  labels,
  day,
  fmt,
  time,
} from "./model";
export type View = Kind | "Dashboard" | "Calendar" | "Reports" | "Activity Log";
export type Modal =
  | { type: "show"; id: string }
  | {
      type: "edit";
      kind: Kind;
      id?: string;
      parent?: string;
      date?: string;
      contact?: string;
    }
  | { type: "search" | "settings" | "notifications" | "help" };
export type Filters = {
  status?: string;
  priority?: string;
  category?: string;
  from?: string;
  to?: string;
  search?: string;
  due?: string;
  officer?: string;
};
export const icons: Record<View, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Complaint: ClipboardList,
  Case: FolderOpen,
  Task: SquareCheckBig,
  Citizen: Users,
  Officer: Shield,
  Station: Landmark,
  Calendar: CalendarDays,
  Reports: ChartNoAxesCombined,
  "Activity Log": History,
};
export const titleFor = (v: View) => labels[v as Kind] || v;
export type Desk = Data & {
  all: Entry[];
  scoped: Entry[];
  station: string;
  setStation: (v: string) => void;
  go: (v: View, f?: Filters) => void;
  open: (m: Modal) => void;
  show: (id: string) => void;
  close: () => void;
  save: (a: Action) => Promise<void>;
  busy: boolean;
  error: string;
  today: string;
  notify: (msg: string) => void;
};
export const Context = createContext<Desk>(null!);
export const useDesk = () => useContext(Context);
export const colors = ["#2964ee", "#16b3a1", "#f5a623", "#8b64e9", "#9babbe"];
export const colorFor = (s: string) =>
  ["Resolved", "Closed", "Completed", "On duty", "Active"].includes(s)
    ? "green"
    : ["In progress", "Pending", "On leave"].includes(s)
      ? "orange"
      : ["Under review", "Investigating"].includes(s)
        ? "purple"
        : ["Inactive", "Off duty"].includes(s)
          ? "slate"
          : "blue";
export function Status({ value }: { value: string }) {
  return (
    <span className={"status " + colorFor(value)}>
      <i />
      {value}
    </span>
  );
}
export function Priority({ value }: { value: string }) {
  return (
    <span className={"priority " + value.toLowerCase()}>
      <Flag size={14} strokeWidth={1.8} fill="currentColor" />
      {value}
    </span>
  );
}
export function Select({
  values,
  placeholder,
  value,
  onChange,
  icon: Icon,
  label,
  className = "",
  required = false,
  disabled = false,
}: {
  values: (string | { value: string; label: string })[];
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
  icon?: LucideIcon;
  className?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <span className={"select " + (Icon ? "has-icon " : "") + className}>
      {Icon && <Icon size={17} />}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {values.map((v) =>
          typeof v === "string" ? (
            <option key={v}>{v}</option>
          ) : (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          ),
        )}
      </select>
      <ChevronDown size={15} />
    </span>
  );
}
export const options = (rows: Entry[]) =>
  rows
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((r) => ({ value: r.id, label: r.title }));
export function StationSelect() {
  const { station, setStation, all } = useDesk();
  const stations = options(all.filter((r) => r.kind === "Station"));
  return (
    <Select
      icon={Landmark}
      label="Filter by station"
      className="stationSelect"
      value={station}
      onChange={setStation}
      placeholder="All Stations"
      values={stations}
    />
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder = "Search records...",
  autoFocus = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="searchInput">
      <Search size={17} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function Empty({
  text = "No matching records",
  action,
}: {
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <FileSearch size={30} />
      <strong>{text}</strong>
      {action}
    </div>
  );
}
export function RecordLink({
  id,
  detail = false,
}: {
  id: string;
  detail?: boolean;
}) {
  const { items, show } = useDesk();
  const r = items[id];
  if (!r) return <span className="muted">Unassigned</span>;
  const Icon = icons[r.kind];
  return (
    <button
      type="button"
      className={"recordlink " + (detail ? "expanded" : "")}
      onClick={() => show(id)}
    >
      {detail && <Icon size={18} />}
      <span>
        {r.title}
        {detail && (
          <small>
            {id} · {r.status}
          </small>
        )}
      </span>
    </button>
  );
}
export function MiniRow({
  row: r,
  subtitle,
}: {
  row: Entry;
  subtitle?: string;
}) {
  const { show, items } = useDesk(),
    Icon = icons[r.kind];
  return (
    <button className="mini" type="button" onClick={() => show(r.id)}>
      <span className="square blue">
        <Icon size={19} />
      </span>
      <span>
        <b>{r.title}</b>
        <small>
          {subtitle ||
            [r.id, items[r.station]?.title, r.status]
              .filter(Boolean)
              .join(" · ")}
        </small>
      </span>
    </button>
  );
}
export function DayLabel({ date }: { date: string }) {
  const { today } = useDesk();
  return (
    <>
      {day(date) === today
        ? time(date)
        : fmt(date, { month: "short", day: "numeric", year: "2-digit" })}
    </>
  );
}
export function download(rows: (string | number)[][], name: string) {
  const csv = rows
    .map((row) =>
      row
        .map((val) => {
          let s = String(val);
          if (/^\s*[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + "-" + day() + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
