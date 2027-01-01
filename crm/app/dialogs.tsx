"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  X,
  ArrowLeft,
  Check,
  Plus,
  Printer,
  PenLine,
  Info,
  FolderOpen,
} from "lucide-react";
import {
  type Modal,
  useDesk,
  Status,
  Priority,
  Select,
  MiniRow,
  options,
  Empty,
  RecordLink,
  SearchInput,
  icons,
} from "./shared";
import {
  type Entry,
  type Kind,
  type Fields,
  blank,
  fields,
  priorities,
  categories,
  states,
  channels,
  fmt,
  stamp,
  initials,
  overdue,
  isWork,
} from "./model";
const single = (k: Kind) =>
  k === "Citizen" || k === "Officer" || k === "Station"
    ? "Add " + k
    : "New " + k;
export function Dialog({
  modal: m,
  canBack,
}: {
  modal: Modal;
  canBack: boolean;
}) {
  const { items, close, busy, error } = useDesk(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const title =
    m.type === "edit"
      ? m.id
        ? "Edit " + m.kind
        : single(m.kind)
      : m.type === "show"
        ? items[m.id].kind + " Details"
        : m.type === "settings"
          ? "Settings"
          : m.type === "help"
            ? "Workspace Guide"
            : m.type === "notifications"
              ? "Notifications"
              : "Search";
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={"dialog " + m.type}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy && m.type !== "edit") close();
      }}
    >
      <div className="dialogInner">
        <header>
          {canBack && (
            <button
              type="button"
              className="icon"
              onClick={close}
              aria-label="Back"
            >
              <ArrowLeft size={19} />
            </button>
          )}
          <h2>{title}</h2>
          <button
            className="icon end"
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X size={21} />
          </button>
        </header>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {m.type === "edit" ? (
          <Editor modal={m} />
        ) : m.type === "show" ? (
          <Details r={items[m.id]} />
        ) : m.type === "settings" ? (
          <Settings />
        ) : m.type === "search" ? (
          <SearchDialog />
        ) : m.type === "notifications" ? (
          <Notifications />
        ) : (
          <Help />
        )}
      </div>
    </dialog>
  );
}
function Buttons({ title }: { title: string }) {
  const { close, busy } = useDesk();
  return (
    <footer className="buttons">
      <button type="button" disabled={busy} className="btn" onClick={close}>
        Cancel
      </button>
      <button className="btn primary" disabled={busy}>
        <Check size={17} />
        {busy ? "Saving…" : title}
      </button>
    </footer>
  );
}
function Editor({
  modal: { kind, id, parent, date, contact },
}: {
  modal: Extract<Modal, { type: "edit" }>;
}) {
  const { items, all, station, save, today } = useDesk(),
    current = id ? items[id] : null,
    linked = items[current?.parent || parent || ""];
  const [f, set] = useState<Fields>(() => {
    if (current) return fields(current);
    const start = blank(kind);
    if (isWork(kind) || kind === "Officer") start.station = station;
    if (contact) start.contact = contact;
    if (kind === "Task") start.due = date || today;
    if (linked) {
      Object.assign(start, {
        station: linked.station,
        officer: linked.officer,
        priority: linked.priority,
        parent: linked.id,
        contact: linked.contact,
      });
      if (kind === "Case")
        Object.assign(start, {
          title: linked.title,
          address: linked.address,
          category: linked.category,
          description: linked.description,
        });
    }
    return start;
  });
  const [mode, choose] = useState(
    f.contact
      ? "existing"
      : current || kind !== "Complaint"
        ? "anonymous"
        : "new",
  );
  const [citizen, setCitizen] = useState({ title: "", phone: "", email: "" }),
    [query, search] = useState(items[f.contact]?.title || "");
  const [suggest, pop] = useState(false);
  const update = (patch: Partial<Fields>) =>
    set((prev) => ({ ...prev, ...patch }));
  const list = (k: Kind) => all.filter((r) => r.kind === k);
  const candidates = list("Citizen")
    .filter((r) =>
      [r.title, r.phone, r.email, r.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .slice(0, 6);
  const input = (
    name: keyof Fields,
    label: string,
    placeholder = "",
    required = false,
    type = "text",
    wide = false,
  ) => (
    <label className={wide ? "wide" : ""}>
      {label}
      {required ? " *" : ""}
      <input
        type={type}
        value={f[name]}
        required={required}
        minLength={required && type === "text" ? 2 : undefined}
        maxLength={name === "address" ? 220 : name === "phone" ? 22 : 120}
        onChange={(e) => update({ [name]: e.target.value })}
        placeholder={placeholder}
      />
    </label>
  );
  const select = (
    name: keyof Fields,
    label: string,
    values: (string | { label: string; value: string })[],
    placeholder?: string,
    req = true,
  ) => (
    <label>
      {label}
      {req ? " *" : ""}
      <Select
        value={f[name]}
        label={label}
        required={req}
        values={values}
        placeholder={placeholder}
        onChange={(v) =>
          update(
            name === "station" ? { station: v, officer: "" } : { [name]: v },
          )
        }
      />
    </label>
  );
  const contactForm = (
    <div className="contactBlock wide">
      <div className="subline">
        <b>{kind === "Complaint" ? "Complainant" : "Citizen"}</b>
        <div className="switch">
          {(kind === "Complaint"
            ? ["new", "existing", "anonymous"]
            : ["existing", "anonymous"]
          ).map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => {
                choose(s);
                pop(false);
              }}
              className={mode === s ? "on" : ""}
            >
              {s === "new"
                ? "New"
                : s === "existing"
                  ? "Existing"
                  : "Anonymous"}
            </button>
          ))}
        </div>
      </div>
      {mode === "new" ? (
        <div className="fields">
          <label>
            Full name *
            <input
              placeholder="Citizen name"
              required
              minLength={2}
              maxLength={120}
              value={citizen.title}
              onChange={(e) =>
                setCitizen({ ...citizen, title: e.target.value })
              }
            />
          </label>
          <label>
            Phone
            <input
              type="tel"
              value={citizen.phone}
              maxLength={22}
              placeholder="Contact number"
              onChange={(e) =>
                setCitizen({ ...citizen, phone: e.target.value })
              }
            />
          </label>
        </div>
      ) : mode === "existing" ? (
        <>
          <SearchInput
            value={query}
            placeholder="Find a citizen by ID, name or phone..."
            onChange={(q) => {
              search(q);
              pop(true);
              update({ contact: "" });
            }}
          />
          {(!f.contact || suggest) && (
            <div className="suggest">
              {candidates.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => {
                    update({ contact: r.id });
                    search(r.title);
                    pop(false);
                  }}
                >
                  {r.title}
                  <small>
                    {r.id} {r.phone}
                  </small>
                </button>
              ))}
              {!candidates.length && <small>No matching citizens</small>}
            </div>
          )}
          {f.contact && <small>Linked to {f.contact}</small>}
        </>
      ) : (
        <small>No citizen profile will be linked.</small>
      )}
    </div>
  );
  const [localError, alert] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        alert("");
        if (
          (kind === "Complaint" || kind === "Case") &&
          mode === "existing" &&
          !f.contact
        ) {
          alert("Choose a citizen from the search results.");
          return;
        }
        save({
          type: "save",
          kind,
          id: id || "",
          fields: {
            ...f,
            contact:
              kind === "Complaint" || kind === "Case"
                ? mode === "existing"
                  ? f.contact
                  : ""
                : f.contact,
          },
          citizen: kind === "Complaint" && mode === "new" ? citizen : undefined,
        });
      }}
    >
      <div className="scrollBody">
        <div className="notice">
          <Info size={16} />
          Demo workspace. Use fictional information only.
        </div>
        {linked && (
          <div className="linked">
            Linked to {linked.id} · {linked.title}
          </div>
        )}
        <div className="fields">
          {input(
            "title",
            kind === "Task"
              ? "Task title"
              : isWork(kind)
                ? "Subject"
                : kind === "Station"
                  ? "Station name"
                  : "Full name",
            isWork(kind)
              ? "Briefly describe the " + kind.toLowerCase()
              : "Enter name",
            true,
            "text",
            true,
          )}
          {kind === "Officer" &&
            input("rank", "Rank", "e.g. Sub-Inspector", true)}
          {["Complaint", "Case"].includes(kind) &&
            select("category", "Category", categories)}
          {kind === "Complaint" && select("source", "Source", channels)}
          {(isWork(kind) || kind === "Officer") &&
            select(
              "station",
              "Station",
              options(
                list("Station").filter(
                  (s) => s.status === "Active" || s.id === current?.station,
                ),
              ),
              "Select station",
            )}
          {isWork(kind) &&
            select(
              "officer",
              "Assigned officer",
              options(
                list("Officer").filter(
                  (r) => r.station === f.station || r.id === f.officer,
                ),
              ).map((o) => ({
                ...o,
                label: o.label + " · " + items[o.value].status,
              })),
              f.station ? "Unassigned" : "Select station first",
              false,
            )}
          {isWork(kind) && select("priority", "Priority", priorities)}
          {select("status", "Status", states[kind])}
          {["Case", "Task"].includes(kind) &&
            input("due", "Due date", "", kind === "Task", "date")}
          {kind === "Complaint" || kind === "Case" ? contactForm : null}
          {!isWork(kind) && (
            <>
              {input("phone", "Phone", "Contact number", false, "tel")}
              {input("email", "Email", "name@example.test", false, "email")}
            </>
          )}
          {kind !== "Task" &&
            kind !== "Officer" &&
            input(
              "address",
              isWork(kind) ? "Incident location" : "Address",
              "Area or address",
              false,
              "text",
              true,
            )}
          <label className="wide">
            {isWork(kind) ? "Description" : "Notes"}
            <textarea
              value={f.description}
              maxLength={3000}
              onChange={(e) => update({ description: e.target.value })}
              placeholder="Add relevant details..."
              rows={3}
            />
          </label>
        </div>
        {localError && (
          <p className="error" role="alert">
            {localError}
          </p>
        )}
      </div>
      <Buttons
        title={
          id
            ? "Save changes"
            : isWork(kind)
              ? "Create " + kind.toLowerCase()
              : single(kind)
        }
      />
    </form>
  );
}
function Details({ r }: { r: Entry }) {
  const { all, items, open, logs, save, busy, today } = useDesk();
  const [note, write] = useState(""),
    [more, expand] = useState(false),
    [history, full] = useState(false);
  const linked = all.filter((a) =>
    [a.station, a.contact, a.parent, a.officer].includes(r.id),
  );
  const events = logs.filter((e) => e.id === r.id);
  const k = r.kind,
    Icon = icons[k],
    hasCase = linked.some((a) => a.kind === "Case");
  const field = (label: string, val: React.ReactNode, wide = false) =>
    val ? (
      <div className={wide ? "wide" : ""}>
        <small>{label}</small>
        {val}
      </div>
    ) : null;
  const link = (id: string) => (id ? <RecordLink id={id} /> : null);
  const create = (kind: Kind) => open({ type: "edit", kind, parent: r.id });
  return (
    <div className="scrollBody">
      <div className="summary">
        <span className="square blue">
          <Icon size={23} />
        </span>
        <div>
          <small>{r.id}</small>
          <h3>{r.title}</h3>
        </div>
        <Status value={r.status} />
      </div>
      <div className="actions">
        <button
          className="btn"
          onClick={() => open({ type: "edit", kind: k, id: r.id })}
        >
          <PenLine size={16} />
          Edit
        </button>
        {k === "Complaint" && !hasCase && (
          <button className="btn" onClick={() => create("Case")}>
            <FolderOpen size={16} />
            Create case
          </button>
        )}
        {["Complaint", "Case"].includes(k) && (
          <button className="btn" onClick={() => create("Task")}>
            <Plus size={16} />
            Add task
          </button>
        )}
        {k === "Citizen" && (
          <button
            className="btn"
            onClick={() =>
              open({ type: "edit", kind: "Complaint", contact: r.id })
            }
          >
            <Plus size={16} />
            New complaint
          </button>
        )}
        <button
          className="btn"
          onClick={() => window.print()}
          aria-label="Print record"
        >
          <Printer size={16} />
        </button>
      </div>
      <div className="facts">
        {field("Station", link(r.station))}
        {field(
          "Assigned officer",
          isWork(k) ? link(r.officer) || "Unassigned" : null,
        )}
        {field("Priority", r.priority && <Priority value={r.priority} />)}
        {field("Category", r.category)}
        {field("Source", r.source)}
        {field("Rank", r.rank)}
        {field("Phone", r.phone)}
        {field("Email", r.email)}
        {field(
          "Citizen",
          link(r.contact) || (k === "Complaint" ? "Anonymous" : ""),
        )}
        {field(
          "Due date",
          r.due && (
            <span className={overdue(r, today) ? "late" : ""}>
              {fmt(r.due)} {overdue(r, today) && "· Overdue"}
            </span>
          ),
        )}
        {field("Created", stamp(r.created))}
        {field("Last updated", stamp(r.updated))}
        {field(
          "Linked record",
          r.parent && <RecordLink id={r.parent} detail />,
          true,
        )}
        {field(isWork(k) ? "Incident location" : "Address", r.address, true)}
        {field("Description", r.description, true)}
      </div>
      {!!linked.length && (
        <section className="subsection">
          <h3>Related records ({linked.length})</h3>
          {linked.slice(0, more ? undefined : 4).map((a) => (
            <MiniRow row={a} key={a.id} />
          ))}
          {linked.length > 4 && (
            <button className="textbtn" onClick={() => expand(!more)}>
              {more ? "Show fewer" : "Show all related records"}
            </button>
          )}
        </section>
      )}
      <section className="subsection">
        <h3>Notes &amp; activity</h3>
        <form
          className="noteForm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (note.trim()) {
              await save({ type: "note", id: r.id, body: note });
              write("");
            }
          }}
        >
          <textarea
            maxLength={2500}
            aria-label="New note"
            value={note}
            onChange={(e) => write(e.target.value)}
            placeholder="Add a follow-up note..."
            rows={2}
          />
          <button disabled={busy || !note.trim()} className="btn primary">
            Add note
          </button>
        </form>
        {events.slice(0, history ? undefined : 6).map((l, i) => (
          <div className="entry" key={i}>
            <b>{l.by}</b>
            <small>{stamp(l.at)}</small>
            <p>{l.body || l.message}</p>
          </div>
        ))}
        {events.length > 6 && (
          <button className="textbtn" onClick={() => full(!history)}>
            {history ? "Show fewer" : "Full history"}
          </button>
        )}
        {!events.some((e) => e.message.startsWith("Created")) && (
          <div className="entry">
            <b>Demo record created</b>
            <small>{stamp(r.created)}</small>
          </div>
        )}
      </section>
    </div>
  );
}
function Settings() {
  const { profile, all, save, open } = useDesk();
  const [name, setName] = useState(profile.name),
    [desk, setDesk] = useState(profile.desk),
    [station, setStation] = useState(profile.station);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({ type: "profile", name, desk, station });
      }}
    >
      <div className="scrollBody">
        <div className="summary">
          <span className="avatar">{initials(name)}</span>
          <div>
            <h3>{name}</h3>
            <small>Demo profile</small>
          </div>
        </div>
        <div className="fields">
          <label className="wide">
            Display name
            <input
              value={name}
              maxLength={60}
              minLength={2}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="wide">
            Job title
            <input
              value={desk}
              maxLength={60}
              minLength={2}
              required
              onChange={(e) => setDesk(e.target.value)}
            />
          </label>
          <label className="wide">
            Default station
            <Select
              label="Default station"
              values={options(all.filter((r) => r.kind === "Station"))}
              value={station}
              onChange={setStation}
              placeholder="All Stations"
            />
          </label>
        </div>
        <p className="caption">
          Profile labels are for display and activity history. They do not grant
          access. All dates and times use IST.
        </p>
        <button
          className="textbtn"
          type="button"
          onClick={() => open({ type: "help" })}
        >
          Workspace guide
        </button>
      </div>
      <Buttons title="Save changes" />
    </form>
  );
}
function SearchDialog() {
  const { all, items } = useDesk(),
    [q, query] = useState("");
  const found = all.filter((r) =>
    [r.id, r.title, r.phone, r.email, r.category, items[r.contact]?.title]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const list = q.trim()
    ? found.slice(0, 40)
    : all
        .filter((r) => isWork(r.kind))
        .sort((a, b) => b.updated.localeCompare(a.updated))
        .slice(0, 7);
  return (
    <div className="scrollBody">
      <SearchInput
        autoFocus
        value={q}
        onChange={query}
        placeholder="Search by ID, subject, name, email or phone..."
      />
      <div className="subline">
        <b>
          {q.trim()
            ? found.length + " results across all stations"
            : "Recent records"}
        </b>
      </div>
      {list.map((r) => (
        <MiniRow key={r.id} row={r} />
      ))}
      {!list.length && <Empty />}
      {q.trim() && found.length > 40 && (
        <small>
          Showing the first 40 matches. Refine your search to narrow the list.
        </small>
      )}
    </div>
  );
}
export function alerts(all: Entry[], today: string) {
  return all
    .filter(
      (r) =>
        (r.kind === "Task" && !r.closed && r.due <= today) ||
        (r.kind === "Complaint" && r.status === "New" && r.priority === "High"),
    )
    .sort((a, b) => b.updated.localeCompare(a.updated));
}
function Notifications() {
  const { all, today, save, profile, busy } = useDesk();
  const list = alerts(all, today);
  const read = profile.read;
  return (
    <div className="scrollBody">
      <div className="subline">
        <b>Needs attention</b>
        <button
          className="textbtn"
          disabled={busy || !list.some((r) => r.updated > read)}
          onClick={() => save({ type: "read" })}
        >
          Mark all as read
        </button>
      </div>
      {list.map((r) => (
        <div
          className={"alertItem " + (r.updated > read ? "unread" : "")}
          key={r.id}
        >
          <MiniRow
            row={r}
            subtitle={
              r.id +
              " · " +
              (r.kind === "Task"
                ? overdue(r, today)
                  ? "Overdue · " + fmt(r.due)
                  : "Due today"
                : "New high-priority complaint")
            }
          />
        </div>
      ))}
      {!list.length && <Empty text="No current alerts" />}
    </div>
  );
}
function Help() {
  return (
    <div className="scrollBody helpText">
      <div className="notice">
        <Info size={18} />
        Private demo. Enter fictional records only.
      </div>
      <h3>Register a complaint</h3>
      <p>
        Choose New Complaint. Add a citizen, find an existing contact, or choose
        Anonymous. Select a station before assigning an officer.
      </p>
      <h3>Coordinate follow-up</h3>
      <p>
        Open a complaint ID to add notes, create one linked case or assign
        tasks. Edit the record to update priority, assignment or status. Case
        and complaint closure are tracked separately.
      </p>
      <h3>Review work</h3>
      <p>
        Dashboard totals cover all records in the selected stations. The
        percentage and sparkline show new entries within each group over the
        last two weeks, using resolution dates for resolved complaints. Hover
        over a card for counts. The calendar covers task and case deadlines in
        IST.
      </p>
      <h3>Find and export</h3>
      <p>
        Press Ctrl + K or ⌘ K to find a record across all stations. Use filters
        in a register before exporting a CSV. Reports can also be printed.
      </p>
      <h3>Workspace boundaries</h3>
      <p>
        Changes are saved to your signed-in demo workspace. Officers are
        directory entries and do not receive messages or access. This demo
        cannot lodge an official FIR, dispatch officers or contact emergency
        services.
      </p>
    </div>
  );
}
