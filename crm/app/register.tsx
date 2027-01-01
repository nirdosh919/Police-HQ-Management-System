"use client";
import React, { useState } from "react";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Download,
  SlidersHorizontal,
  Printer,
  Plus,
} from "lucide-react";
import {
  type Kind,
  type Entry,
  priorities,
  categories,
  states,
  day,
  shift,
  fmt,
  stamp,
  overdue,
  isWork,
  labels,
  initials,
} from "./model";
import {
  useDesk,
  Status,
  Priority,
  DayLabel,
  Empty,
  Select,
  SearchInput,
  download,
  options,
  type Filters,
  MiniRow,
} from "./shared";
import { Stats, Trends, Breakdown } from "./charts";
export function Dashboard() {
  const { scoped, go } = useDesk();
  const complaints = scoped.filter((r) => r.kind === "Complaint");
  return (
    <>
      <Stats />
      <div className="charts">
        <Trends list={complaints} />
        <Breakdown list={complaints} />
      </div>
      <section className="card tablecard">
        <header>
          <h2>Recent Complaints</h2>
          <button className="textbtn" onClick={() => go("Complaint")}>
            View all
          </button>
        </header>
        <RecordTable kind="Complaint" rows={complaints.slice(0, 6)} recent />
      </section>
    </>
  );
}
const columns: Record<Kind, string[]> = {
  Complaint: [
    "Complaint ID",
    "Subject",
    "Complainant",
    "Station",
    "Priority",
    "Status",
    "Received",
  ],
  Case: [
    "Case ID",
    "Subject",
    "Officer",
    "Station",
    "Priority",
    "Status",
    "Due date",
  ],
  Task: [
    "Task ID",
    "Task",
    "Officer",
    "Station",
    "Priority",
    "Status",
    "Due date",
  ],
  Citizen: ["Citizen ID", "Name", "Phone", "Email", "Complaints", "Status"],
  Officer: ["Officer ID", "Name", "Rank", "Station", "Active cases", "Status"],
  Station: [
    "Station ID",
    "Name",
    "Address",
    "Officers",
    "Complaints",
    "Active cases",
    "Status",
  ],
};
function useColumns(kind: Kind) {
  const { items, today, all } = useDesk();
  const val = (r: Entry, c: string) => {
    const linked = (t: Kind) =>
      all.filter(
        (i) =>
          i.kind === t &&
          (kind === "Station"
            ? i.station
            : kind === "Citizen"
              ? i.contact
              : i.officer) === r.id,
      );
    switch (c) {
      case "Subject":
      case "Task":
      case "Name":
        return r.title;
      case "Status":
        return r.status;
      case "Station":
        return items[r.station]?.title || "—";
      case "Priority":
        return r.priority;
      case "Complainant":
        return items[r.contact]?.title || "Anonymous";
      case "Officer":
        return items[r.officer]?.title || "Unassigned";
      case "Officers":
        return linked("Officer").length;
      case "Active cases":
        return linked("Case").filter((a) => !a.closed).length;
      case "Complaints":
        return linked("Complaint").length;
      case "Received":
        return r.created;
      case "Due date":
        return r.due;
      case "Phone":
        return r.phone;
      case "Address":
        return r.address;
      case "Rank":
        return r.rank;
      case "Email":
        return r.email;
      default:
        return r.id;
    }
  };
  return val;
}
function RecordTable({
  kind,
  rows,
  recent = false,
  sort,
  onSort,
}: {
  kind: Kind;
  rows: Entry[];
  recent?: boolean;
  sort?: string;
  onSort?: (c: string) => void;
}) {
  const { show, today } = useDesk(),
    value = useColumns(kind);
  let cols = columns[kind];
  if (!rows.length) return <Empty />;
  return (
    <div className="tableWrap">
      <table className={recent ? "recent" : ""}>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>
                {onSort ? (
                  <button onClick={() => onSort(c)}>
                    {c}
                    {sort === c && <ArrowDownUp size={13} />}
                  </button>
                ) : (
                  c
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} onClick={() => show(r.id)}>
              {cols.map((c, i) => {
                const v = value(r, c);
                return (
                  <td key={c} className={i === 1 ? "subject" : ""}>
                    {i === 0 ? (
                      <button className="textbtn" aria-label={"Open " + r.id}>
                        {r.id}
                      </button>
                    ) : c === "Priority" ? (
                      <Priority value={r.priority} />
                    ) : c === "Status" ? (
                      <Status value={r.status} />
                    ) : c === "Received" ? (
                      <span title={stamp(r.created)}>
                        <DayLabel date={r.created} />
                      </span>
                    ) : c === "Due date" ? (
                      <span className={overdue(r, today) ? "late" : ""}>
                        {fmt(r.due)}
                      </span>
                    ) : c === "Name" && kind !== "Station" ? (
                      <div className="name">
                        <span className="avatar tiny">{initials(r.title)}</span>
                        {r.title}
                      </div>
                    ) : (
                      <span title={String(v)}>{v === "" ? "—" : v}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Pager({
  n,
  index,
  move,
  size = 12,
}: {
  n: number;
  index: number;
  move: (i: number) => void;
  size?: number;
}) {
  if (!n) return null;
  return (
    <footer className="pager">
      <span>
        Showing {index * size + 1}–{Math.min(index * size + size, n)} of{" "}
        {n.toLocaleString("en-IN")}
      </span>
      <div>
        <button
          aria-label="Previous page"
          disabled={!index}
          onClick={() => move(index - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <b>{index + 1}</b>of {Math.ceil(n / size)}
        <button
          aria-label="Next page"
          disabled={index * size + size >= n}
          onClick={() => move(index + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </footer>
  );
}
export function Register({ kind, initial }: { kind: Kind; initial: Filters }) {
  const { scoped, items, today, all, station } = useDesk();
  const [f, set] = useState<Filters>(initial),
    [i, page] = useState(0),
    [sort, order] = useState(""),
    [rev, toggle] = useState(false),
    [more, expand] = useState(
      !!(initial.from || initial.to || initial.category || initial.officer),
    );
  const val = useColumns(kind);
  const change = (patch: Filters) => {
    set({ ...f, ...patch });
    page(0);
  };
  const rows = scoped.filter((r) => {
    if (r.kind !== kind) return false;
    if (
      f.search &&
      ![
        r.id,
        r.title,
        r.address,
        r.category,
        r.email,
        r.phone,
        r.rank,
        r.parent,
        items[r.officer]?.title,
        items[r.contact]?.title,
        items[r.station]?.title,
      ]
        .join(" ")
        .toLowerCase()
        .includes(f.search.toLowerCase().trim())
    )
      return false;
    if (
      f.status &&
      (f.status === "Outstanding" || f.status === "Active cases"
        ? r.closed
        : f.status === "Overdue"
          ? !overdue(r, today)
          : r.status !== f.status)
    )
      return false;
    if (
      (f.priority && r.priority !== f.priority) ||
      (f.category && r.category !== f.category) ||
      (f.officer &&
        (f.officer === "none" ? r.officer : r.officer !== f.officer))
    )
      return false;
    if (
      (f.from && day(r.created) < f.from) ||
      (f.to && day(r.created) > f.to) ||
      (f.due && r.due !== f.due)
    )
      return false;
    return true;
  });
  if (sort)
    rows.sort((a, b) => {
      const cmp =
        sort === "Priority"
          ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
          : String(val(a, sort)).localeCompare(
              String(val(b, sort)),
              undefined,
              { numeric: true },
            );
      return rev ? -cmp : cmp;
    });
  const exportData = () => {
    const cols = columns[kind];
    const extra = isWork(kind)
      ? [
          "Category",
          "Assigned officer",
          "Contact ID",
          "Linked record",
          "Created",
          "Last updated",
          "Description",
        ]
      : ["Created", "Last updated", "Description"];
    download(
      [
        [...cols, ...extra],
        ...rows.map((r) => [
          ...cols.map((c) => val(r, c)),
          ...(isWork(kind)
            ? [r.category, items[r.officer]?.title || "", r.contact, r.parent]
            : []),
          r.created,
          r.updated,
          r.description,
        ]),
      ],
      labels[kind],
    );
  };
  const statuses =
    kind === "Task"
      ? ["Outstanding", "Overdue"]
      : kind === "Case"
        ? ["Active cases", "Overdue"]
        : [];
  const index = Math.max(0, Math.min(i, Math.ceil(rows.length / 12) - 1));
  return (
    <section className="card tablecard">
      <div className="toolbar">
        <SearchInput
          value={f.search || ""}
          placeholder={"Search " + labels[kind].toLowerCase() + "..."}
          onChange={(search) => change({ search })}
        />
        <Select
          label="Filter status"
          value={f.status || ""}
          onChange={(status) => change({ status })}
          placeholder="All statuses"
          values={[...statuses, ...states[kind]]}
        />
        {isWork(kind) && (
          <Select
            label="Priority"
            value={f.priority || ""}
            onChange={(priority) => change({ priority })}
            placeholder="All priorities"
            values={priorities}
          />
        )}
        <button
          className={"btn " + (more ? "selected" : "")}
          onClick={() => expand(!more)}
        >
          <SlidersHorizontal size={16} />
          Filters
        </button>
        {Object.values(f).some(Boolean) && (
          <button
            className="textbtn"
            onClick={() => {
              set({});
              page(0);
            }}
          >
            Clear
          </button>
        )}
        <button
          className="btn end"
          disabled={!rows.length}
          onClick={exportData}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>
      {more && (
        <div className="toolbar extra">
          {["Complaint", "Case"].includes(kind) && (
            <Select
              label="Category"
              value={f.category || ""}
              placeholder="All categories"
              values={categories}
              onChange={(category) => change({ category })}
            />
          )}
          {isWork(kind) && (
            <Select
              label="Officer"
              value={f.officer || ""}
              placeholder="All officers"
              values={[
                { value: "none", label: "Unassigned" },
                ...options(
                  all.filter(
                    (r) =>
                      r.kind === "Officer" &&
                      (!station || station === r.station),
                  ),
                ),
              ]}
              onChange={(officer) => change({ officer })}
            />
          )}
          <label>
            Created from
            <input
              type="date"
              value={f.from || ""}
              max={f.to || today}
              onChange={(e) => change({ from: e.target.value })}
            />
          </label>
          <label>
            To
            <input
              type="date"
              min={f.from}
              max={today}
              value={f.to || ""}
              onChange={(e) => change({ to: e.target.value })}
            />
          </label>
        </div>
      )}
      <RecordTable
        kind={kind}
        rows={rows.slice(index * 12, index * 12 + 12)}
        sort={sort}
        onSort={(c) => {
          toggle(sort === c && !rev);
          order(c);
          page(0);
        }}
      />
      <Pager n={rows.length} index={index} move={page} />
    </section>
  );
}
export function Activity() {
  const { logs, items, show } = useDesk(),
    [q, query] = useState(""),
    [i, page] = useState(0);
  const list = logs.filter((l) =>
    [l.message, l.by, l.body, l.id, items[l.id]?.title]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <section className="card tablecard">
      <div className="toolbar">
        <SearchInput
          value={q}
          placeholder="Search activity..."
          onChange={(s) => {
            query(s);
            page(0);
          }}
        />
        <button
          className="btn end"
          onClick={() =>
            download(
              [
                ["Time", "Actor", "Record", "Action", "Note"],
                ...list.map((l) => [l.at, l.by, l.id, l.message, l.body || ""]),
              ],
              "Activity",
            )
          }
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>
      {list.slice(i * 12, i * 12 + 12).map((l, k) => (
        <div className="event" key={k}>
          <span className="avatar tiny">{initials(l.by)}</span>
          <div>
            <b>{l.by}</b>
            {l.id && (
              <button className="textbtn" onClick={() => show(l.id)}>
                {l.id}
              </button>
            )}
            <p>{l.message}</p>
            {l.body && <blockquote>{l.body}</blockquote>}
          </div>
          <small>{stamp(l.at)}</small>
        </div>
      ))}
      {!list.length && <Empty />}
      <Pager n={list.length} index={i} move={page} />
    </section>
  );
}
export function Calendar() {
  const { today, scoped, open } = useDesk();
  const [selected, set] = useState(today),
    start = selected.slice(0, 7) + "-01",
    dt = new Date(start);
  const first = shift(start, -(dt.getUTCDay() + 6) % 7);
  const events = scoped
    .filter((r) => r.due)
    .sort((a, b) => a.due.localeCompare(b.due));
  const selectedRows = events.filter((r) => r.due === selected);
  function move(n: number) {
    dt.setUTCMonth(dt.getUTCMonth() + n);
    set(day(dt));
  }
  return (
    <div className="calendar">
      <section className="card">
        <header>
          <h2>{fmt(start, { month: "long", year: "numeric" })}</h2>
          <div className="row">
            <button className="btn" onClick={() => set(today)}>
              Today
            </button>
            <button
              className="icon"
              aria-label="Previous month"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next month"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </header>
        <div className="month">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <b key={d}>{d}</b>
          ))}
          {Array.from({ length: 42 }, (_, i) => shift(first, i)).map((d) => {
            const due = events.filter((r) => r.due === d && !r.closed).length;
            return (
              <button
                key={d}
                aria-label={fmt(d) + ", " + due + " due"}
                onClick={() => set(d)}
                className={
                  (d === selected ? "chosen " : "") +
                  (d.slice(0, 7) !== start.slice(0, 7) ? "outside " : "") +
                  (d === today ? "today" : "")
                }
              >
                <b>{+d.slice(-2)}</b>
                <small className={d < today ? "late" : ""}>
                  {due ? due + " due" : ""}
                </small>
              </button>
            );
          })}
        </div>
      </section>
      <section className="card agenda">
        <header>
          <h2>
            {fmt(selected, { weekday: "short", day: "numeric", month: "long" })}
          </h2>
          <button
            className="icon"
            aria-label="New task on selected date"
            onClick={() => open({ type: "edit", kind: "Task", date: selected })}
          >
            <Plus />
          </button>
        </header>
        {selectedRows.map((r) => (
          <MiniRow key={r.id} row={r} />
        ))}
        {!selectedRows.length && <Empty text="No deadlines for this date" />}
      </section>
    </div>
  );
}
export function Reports() {
  const { today, scoped, station, items } = useDesk(),
    [from, setFrom] = useState(shift(today, -29)),
    [to, setTo] = useState(today);
  const rows = scoped.filter(
    (r) => day(r.created) >= from && day(r.created) <= to,
  );
  const report = scoped
    .filter((r) => r.kind === "Station")
    .map((s) => {
      const rs = rows.filter((r) => r.station === s.id),
        cs = rs.filter((r) => r.kind === "Complaint"),
        n = cs.filter((r) => r.closed).length;
      return [
        s.title,
        cs.length,
        n,
        cs.length - n,
        cs.length ? Math.round((n * 100) / cs.length) + "%" : "—",
        rs.filter((r) => r.kind === "Case" && !r.closed).length,
        rs.filter((r) => r.kind === "Task" && overdue(r, today)).length,
      ];
    });
  const heading = [
    "Station",
    "Received",
    "Resolved",
    "Open",
    "Resolution rate",
    "Active cases",
    "Overdue tasks",
  ];
  return (
    <>
      <div className="card toolbar reportbar">
        <label>
          Created from
          <input
            type="date"
            max={to}
            value={from}
            onChange={(e) => {
              if (e.target.value) setFrom(e.target.value);
            }}
          />
        </label>
        <label>
          To
          <input
            type="date"
            min={from}
            max={today}
            value={to}
            onChange={(e) => {
              if (e.target.value) setTo(e.target.value);
            }}
          />
        </label>
        <button className="btn end" onClick={() => window.print()}>
          <Printer size={16} />
          Print
        </button>
        <button
          className="btn primary"
          onClick={() =>
            download(
              [
                ["From", "Through", ...heading],
                ...report.map((r) => [from, to, ...r]),
              ],
              "Station-Report",
            )
          }
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>
      <section className="card tablecard">
        <header>
          <h2>Station Performance</h2>
        </header>
        <p className="caption">
          Current status of records created from {fmt(from)} to {fmt(to)} ·{" "}
          {items[station]?.title || "All stations"}
        </p>
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                {heading.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.map((r) => (
                <tr key={r[0]}>
                  {r.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card tablecard">
        <header>
          <h2>Officer Workload</h2>
        </header>
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                {[
                  "Officer",
                  "Station",
                  "Duty status",
                  "Open complaints",
                  "Active cases",
                  "Pending tasks",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scoped
                .filter((r) => r.kind === "Officer")
                .map((r) => (
                  <tr key={r.id}>
                    <td>{r.title}</td>
                    <td>{items[r.station]?.title}</td>
                    <td>
                      <Status value={r.status} />
                    </td>
                    {["Complaint", "Case", "Task"].map((k) => (
                      <td key={k}>
                        {
                          rows.filter(
                            (e) =>
                              e.kind === k && e.officer === r.id && !e.closed,
                          ).length
                        }
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
