import { z } from "zod";
export const kinds = [
  "Complaint",
  "Case",
  "Task",
  "Citizen",
  "Officer",
  "Station",
] as const;
export type Kind = (typeof kinds)[number];
export const categories = ["Theft", "Cybercrime", "Fraud", "Traffic", "Other"];
export const priorities = ["High", "Medium", "Low"];
export const channels = ["Walk-in", "Phone", "Email", "Online", "Referral"];
export const states: Record<Kind, string[]> = {
  Complaint: ["New", "In progress", "Under review", "Resolved"],
  Case: ["Open", "Investigating", "Under review", "Closed"],
  Task: ["Pending", "In progress", "Completed"],
  Officer: ["On duty", "Off duty", "On leave"],
  Citizen: ["Active", "Inactive"],
  Station: ["Active", "Inactive"],
};
export const labels: Record<Kind, string> = {
  Complaint: "Complaints",
  Case: "Cases",
  Task: "Tasks",
  Station: "Stations",
  Citizen: "Citizens",
  Officer: "Officers",
};
export const prefix: Record<Kind, string> = {
  Complaint: "CMP",
  Case: "CAS",
  Task: "TSK",
  Station: "ST",
  Citizen: "CT",
  Officer: "OFF",
};
export const day = (date: string | number | Date = Date.now(), offset = 0) =>
  new Date(+new Date(date) + 19800000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export const shift = (ymd: string, n: number) => day(ymd + "T00:00:00Z", n);
export const fmt = (
  date: string,
  opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        ...opts,
      })
    : "—";
export const time = (dt: string) =>
  fmt(dt, { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();
export const stamp = (dt: string) => fmt(dt) + " · " + time(dt);
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
export const number = (n: number) => n.toLocaleString("en-IN");
const field = z.string().trim().max(120);
const phone = z
  .string()
  .trim()
  .max(22)
  .refine(
    (p) =>
      !p ||
      (/^[+()0-9 -]+$/.test(p) &&
        p.replace(/\D/g, "").length >= 7 &&
        p.replace(/\D/g, "").length <= 15),
    "Enter a phone number with 7–15 digits",
  );
const email = z.union([z.literal(""), z.string().trim().email().max(150)]);
const date = z
  .string()
  .max(10)
  .refine(
    (d) =>
      !d ||
      (/^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && day(d) === d),
    "Select a valid date",
  );
export const fieldsSchema = z
  .object({
    title: field.min(
      2,
      "Enter at least two characters for the name or subject",
    ),
    status: field,
    station: field,
    officer: field,
    category: field,
    priority: field,
    contact: field,
    source: field,
    parent: field,
    description: z.string().trim().max(3000),
    address: z.string().trim().max(220),
    phone,
    email,
    due: date,
    rank: field,
  })
  .strict();
export type Fields = z.infer<typeof fieldsSchema>;
export type Entry = Fields & {
  kind: Kind;
  id: string;
  created: string;
  updated: string;
  closed: string;
};
export type ItemMap = Record<string, Entry>;
export const blank = (kind: Kind): Fields => ({
  title: "",
  priority: ["Task", "Complaint", "Case"].includes(kind) ? "Medium" : "",
  status: states[kind][0],
  category: ["Complaint", "Case"].includes(kind) ? "Other" : "",
  station: "",
  officer: "",
  contact: "",
  parent: "",
  address: "",
  phone: "",
  email: "",
  due: "",
  rank: "",
  source: kind === "Complaint" ? "Walk-in" : "",
  description: "",
});
export const fields = (row: Entry) =>
  Object.fromEntries(
    Object.keys(blank(row.kind)).map((key) => [key, row[key as keyof Fields]]),
  ) as Fields;
export const isWork = (k: Kind) => ["Complaint", "Task", "Case"].includes(k);
export const done = (status: string) =>
  ["Closed", "Completed", "Resolved"].includes(status);
export const overdue = (row: Entry, today: string) =>
  !!row.due && !row.closed && row.due < today;
export const input = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("save"),
    kind: z.enum(kinds),
    id: field,
    fields: fieldsSchema,
    citizen: z
      .object({ title: field.min(2, "Enter a citizen name"), phone, email })
      .optional(),
  }),
  z.object({
    type: z.literal("note"),
    id: field,
    body: z.string().trim().min(1).max(2500),
  }),
  z.object({
    type: z.literal("profile"),
    name: field.min(2),
    desk: field.min(2),
    station: field,
  }),
  z.object({ type: z.literal("read") }),
]);
export type Action = z.infer<typeof input>;
export type Profile = {
  name: string;
  desk: string;
  station: string;
  read: string;
};
export type Log = {
  id: string;
  message: string;
  at: string;
  by: string;
  body?: string;
};
export type Patch = { rows?: Entry[]; profile?: Profile; logs: Log[] };
export type Data = { items: ItemMap; profile: Profile; logs: Log[] };
export type Seed = { anchor: string };
export function apply(d: Data, p: Patch): Data {
  const items = { ...d.items };
  for (const row of p.rows || []) items[row.id] = row;
  return {
    items,
    profile: p.profile || d.profile,
    logs: [...p.logs, ...d.logs],
  };
}
// Materialize a stream in one pass without cloning the registry for each revision.
export function replay(initial: Data, patches: Patch[]): Data {
  const items = { ...initial.items };
  let profile = initial.profile;
  for (const patch of patches) {
    if (patch.profile) profile = patch.profile;
    for (const row of patch.rows || []) items[row.id] = row;
  }
  return {
    items,
    profile,
    logs: [
      ...patches
        .slice()
        .reverse()
        .flatMap((p) => p.logs),
      ...initial.logs,
    ],
  };
}
export function plan(d: Data, act: Action, now: string): Patch {
  const { items, profile } = d;
  const rows: Entry[] = [],
    logs: Log[] = [];
  function log(id: string, message: string, body?: string) {
    logs.unshift({ id, message, at: now, by: profile.name, body });
  }
  function requireRecord(id: string, k: Kind) {
    if (!Object.hasOwn(items, id) || items[id].kind !== k)
      throw new Error("Select a valid " + k.toLowerCase());
    return items[id];
  }
  function create(kind: Kind, values: Fields) {
    let n =
      Math.max(
        1000,
        ...Object.values(items)
          .filter((r) => r.kind === kind)
          .map((r) => Number(r.id.split("-")[1])),
      ) + 1;
    const id = prefix[kind] + "-" + n;
    const row = {
      ...values,
      kind,
      id,
      created: now,
      updated: now,
      closed: done(values.status) ? now : "",
    };
    rows.push(row);
    log(
      id,
      "Created " +
        kind.toLowerCase() +
        (values.parent ? " from " + values.parent : "") +
        " · " +
        values.title,
    );
    return row;
  }
  if (act.type === "profile") {
    if (act.station) requireRecord(act.station, "Station");
    log("", "Updated workspace settings");
    return {
      logs,
      profile: {
        name: act.name,
        desk: act.desk,
        station: act.station,
        read: profile.read,
      },
    };
  }
  if (act.type === "read") return { logs, profile: { ...profile, read: now } };
  if (act.type === "note") {
    if (!Object.hasOwn(items, act.id)) throw new Error("Record unavailable");
    log(act.id, "Added a note", act.body);
    return { logs, rows: [{ ...items[act.id], updated: now }] };
  }
  const { id, kind, fields: f } = act;
  const old = id ? requireRecord(id, kind) : null;
  if (!states[kind].includes(f.status))
    throw new Error("Choose a valid status");
  if (
    kind === "Station" &&
    Object.values(items).some(
      (r) =>
        r.kind === "Station" &&
        r.id !== id &&
        r.title.toLowerCase() === f.title.toLowerCase(),
    )
  )
    throw new Error("This station already exists");
  if (kind === "Officer" && !f.rank) throw new Error("Enter the officer rank");
  if (isWork(kind) || kind === "Officer") {
    const station = requireRecord(f.station, "Station");
    if (station.status === "Inactive" && old?.station !== f.station)
      throw new Error("Select an active station");
  }
  if (isWork(kind)) {
    if (!priorities.includes(f.priority)) throw new Error("Choose a priority");
    if (f.officer) {
      const officer = requireRecord(f.officer, "Officer");
      if (
        officer.station !== f.station &&
        (old?.officer !== f.officer || old?.station !== f.station)
      )
        throw new Error("Select an officer from this station");
    }
    if (kind === "Task" && !f.due) throw new Error("Select a task due date");
    if (kind !== "Task" && !categories.includes(f.category))
      throw new Error("Choose a category");
    if (kind === "Complaint" && !channels.includes(f.source))
      throw new Error("Choose a source");
    if (f.parent) {
      const parent = items[f.parent];
      if (
        !parent ||
        !(
          (parent.kind === "Complaint" && kind === "Case") ||
          (kind === "Task" && ["Complaint", "Case"].includes(parent.kind))
        )
      )
        throw new Error("Select a valid linked record");
      if (
        kind === "Case" &&
        Object.values(items).some(
          (r) => r.kind === "Case" && r.id !== id && r.parent === f.parent,
        )
      )
        throw new Error("This complaint is already linked to a case");
    }
    if (f.contact) requireRecord(f.contact, "Citizen");
    if (act.citizen && kind === "Complaint")
      f.contact = create("Citizen", { ...blank("Citizen"), ...act.citizen }).id;
  }
  if (old) {
    if (f.parent !== old.parent)
      throw new Error("The original linked record must be retained");
    const changed = (Object.keys(f) as (keyof Fields)[]).filter(
      (key) => old[key] !== f[key],
    );
    if (!changed.length && !rows.length) throw new Error("No changes to save");
    const details = changed.map((key) => {
      if (["station", "officer", "contact"].includes(key))
        return (
          key +
          ": " +
          (items[old[key]]?.title || old[key] || "None") +
          " → " +
          (items[f[key]]?.title || f[key] || "None")
        );
      if (
        ["status", "priority", "due", "category", "rank", "source"].includes(
          key,
        )
      )
        return key + ": " + (old[key] || "None") + " → " + (f[key] || "None");
      return key;
    });
    rows.push({
      ...old,
      ...f,
      updated: now,
      closed: done(f.status) ? old.closed || now : "",
    });
    log(id, "Updated " + details.join(", "));
  } else {
    create(kind, f);
    if (f.parent) {
      log(
        f.parent,
        "Linked " + kind.toLowerCase() + " " + rows[rows.length - 1].id,
      );
      if (kind === "Case" && items[f.parent].status === "New") {
        rows.push({ ...items[f.parent], updated: now, status: "In progress" });
        log(f.parent, "Updated status: New → In progress");
      }
    }
  }
  return { rows, logs };
}
