"use client";
import React, { useEffect, useState, useRef } from "react";
import {
  Settings,
  PanelLeft,
  Menu,
  Bell,
  Plus,
  Info,
  Search,
  CalendarDays,
  ChevronDown,
  BookOpen,
  LogOut,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import {
  day,
  fmt,
  initials,
  kinds,
  apply,
  replay,
  isWork,
  type Kind,
  type Data,
  type Patch,
  type Action,
} from "./model";
import { seed } from "./demo";
import {
  icons,
  titleFor,
  StationSelect,
  Context,
  type Modal,
  type View,
  type Filters,
} from "./shared";
import { Activity, Register, Dashboard, Calendar, Reports } from "./register";
import { Dialog, alerts } from "./dialogs";

type State = { data: Data; revision: number };
const groups: [string, View[]][] = [
  ["Workspace", ["Dashboard", "Complaint", "Case", "Task", "Calendar"]],
  ["Directory", ["Citizen", "Officer", "Station"]],
  ["Management", ["Reports", "Activity Log"]],
];
export default function Home() {
  const [state, setState] = useState<State | null>(null),
    [fail, setFail] = useState(""),
    [retry, again] = useState(0);
  const [view, navigate] = useState<View>("Dashboard"),
    [filter, setFilter] = useState<Filters>({}),
    [station, selectStation] = useState(""),
    [key, setKey] = useState(0);
  const [modals, setModals] = useState<Modal[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, notify] = useState("");
  const [fold, collapse] = useState(false),
    [sidebar, reveal] = useState(false),
    [menu, menuOpen] = useState(false),
    [today, setToday] = useState(day());
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        setFail("");
        const res = await fetch("/api/desk", { cache: "no-store" });
        if (res.status === 401) {
          setFail("Your session has expired. Sign in to continue.");
          return;
        }
        if (!res.ok) throw new Error();
        const {
          anchor,
          patches,
          revision,
        }: { anchor: string; patches: Patch[]; revision: number } =
          await res.json();
        const data = replay(seed(anchor), patches);
        if (live) {
          setState({ data, revision });
          selectStation(data.profile.station);
        }
      } catch {
        if (live)
          setFail(
            "The workspace could not load. Check your connection and try again.",
          );
      }
    }
    load();
    const timer = setInterval(() => setToday(day()), 60000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [retry]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!modals.length && state) open({ type: "search" });
      }
      if (e.key === "Escape") {
        menuOpen(false);
        reveal(false);
      }
    }
    function click(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) menuOpen(false);
    }
    document.addEventListener("keydown", keydown);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("mousedown", click);
    };
  }, [modals, state]);
  function go(v: View, f: Filters = {}) {
    navigate(v);
    setFilter(f);
    setKey((k) => k + 1);
    setModals([]);
    menuOpen(false);
    reveal(false);
    window.scrollTo(0, 0);
  }
  function open(m: Modal) {
    setError("");
    menuOpen(false);
    reveal(false);
    setModals((a) => [...a, m]);
  }
  function close() {
    if (busy) return;
    setModals((a) => a.slice(0, -1));
    setError("");
  }
  function show(id: string) {
    open({ type: "show", id });
  }
  if (!state)
    return (
      <div className="loading">
        <img src="/favicon.svg" alt="" width={56} />
        <h2>Police HQ</h2>
        {fail ? (
          <>
            <p>{fail}</p>
            {fail.includes("expired") ? (
              <a
                className="btn primary"
                href="/signin-with-chatgpt?return_to=/"
                target="_top"
              >
                Sign in
              </a>
            ) : (
              <button className="btn" onClick={() => again((a) => a + 1)}>
                Try again
              </button>
            )}
          </>
        ) : (
          <LoaderCircle className="spin" aria-label="Loading workspace" />
        )}
      </div>
    );
  const { items, profile } = state.data;
  const all = Object.values(items).sort(
    (a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id),
  );
  const scoped = station
    ? all.filter(
        (r) =>
          r.station === station || r.id === station || r.kind === "Citizen",
      )
    : all;
  const modal = modals[modals.length - 1];
  const outstanding = scoped.filter(
    (r) => r.kind === "Task" && !r.closed,
  ).length;
  const unread = alerts(all, today).some((r) => r.updated > profile.read);
  const addKind: Kind =
    view === "Dashboard"
      ? "Complaint"
      : view === "Calendar"
        ? "Task"
        : (view as Kind);
  const canAdd = kinds.includes(addKind);
  async function save(action: Action) {
    if (busy || !state) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Desk-Action": "save",
        },
        body: JSON.stringify({ revision: state.revision, action }),
      });
      const data = (await res.json()) as {
        error?: string;
        patch: Patch;
        revision: number;
      };
      if (!res.ok) {
        setError(data.error || "Save failed. Please try again.");
        return;
      }
      const patch: Patch = data.patch;
      setState({ data: apply(state.data, patch), revision: data.revision });
      if (action.type === "save") {
        const row = patch.rows!.find((r) => r.kind === action.kind)!;
        setModals((s) => {
          const stack = s.slice(0, -1),
            prev = stack.at(-1);
          return prev?.type === "show" && prev.id === row.id
            ? stack
            : [...stack, { type: "show", id: row.id }];
        });
        notify(row.id + (action.id ? " updated" : " created"));
      } else if (action.type === "profile") {
        selectStation(action.station);
        setModals([]);
        notify("Settings saved");
      } else
        notify(
          action.type === "note"
            ? "Note saved"
            : "Notifications marked as read",
        );
    } catch {
      setError("Unable to confirm this change. Refresh to check the record.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Context.Provider
      value={{
        ...state.data,
        all,
        scoped,
        station,
        setStation: selectStation,
        go,
        open,
        show,
        close,
        save,
        busy,
        error,
        today,
        notify,
      }}
    >
      <div
        className={
          "shell " + (fold ? "fold " : "") + (sidebar ? "mobileOpen" : "")
        }
      >
        {sidebar && (
          <button
            className="scrim"
            aria-label="Close navigation"
            onClick={() => reveal(false)}
          />
        )}
        <aside className="sidebar">
          <button
            className="brand"
            aria-label="Police HQ dashboard"
            onClick={() => go("Dashboard")}
          >
            <img src="/favicon.svg" width="42" height="48" alt="" />
            <span>
              Police HQ<small>Command Centre</small>
            </span>
          </button>
          <nav>
            {groups.map(([label, views]) => (
              <div className="navgroup" key={label}>
                <h4>{label}</h4>
                {views.map((v) => {
                  const Icon = icons[v];
                  return (
                    <button
                      key={v}
                      title={titleFor(v)}
                      aria-label={titleFor(v)}
                      aria-current={v === view ? "page" : undefined}
                      className={v === view ? "active" : ""}
                      onClick={() => go(v)}
                    >
                      <Icon size={19} />
                      <span>{titleFor(v)}</span>
                      {v === "Task" && !!outstanding && <b>{outstanding}</b>}
                    </button>
                  );
                })}
                {label === "Management" && (
                  <button
                    title="Settings"
                    onClick={() => open({ type: "settings" })}
                  >
                    <Settings size={19} />
                    <span>Settings</span>
                  </button>
                )}
              </div>
            ))}
          </nav>
          <div className="art" aria-hidden="true" />
          <button
            className="demo"
            title="Workspace guide"
            onClick={() => open({ type: "help" })}
          >
            <Info size={17} />
            <span>Demo workspace</span>
          </button>
        </aside>
        <div className="workspace">
          <div className="topbar">
            <button
              className="desktop icon toggleNav"
              title="Toggle sidebar"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!fold)}
            >
              <PanelLeft size={19} />
            </button>
            <button
              className="mobile icon"
              onClick={() => reveal(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>
            <div className="separator desktop" />
            <button
              className="searchButton"
              aria-label="Search all records"
              onClick={() => open({ type: "search" })}
            >
              <Search size={19} />
              <span>Search complaints, cases, citizens...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="topRight">
              <button className="dateline" onClick={() => go("Calendar")}>
                <CalendarDays size={17} />
                {fmt(today, {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </button>
              <button
                aria-label={unread ? "Notifications, unread" : "Notifications"}
                className="icon bell"
                onClick={() => open({ type: "notifications" })}
              >
                <Bell size={21} />
                {unread && <i />}
              </button>
              <div className="separator" />
              <div className="identity" ref={menuRef}>
                <button
                  className="profile"
                  aria-label="Profile menu"
                  aria-expanded={menu}
                  onClick={() => menuOpen(!menu)}
                >
                  <span className="avatar">{initials(profile.name)}</span>
                  <span className="profileText">
                    <b>{profile.name}</b>
                    <small>{profile.desk}</small>
                  </span>
                  <ChevronDown size={16} />
                </button>
                {menu && (
                  <div className="menu">
                    <button onClick={() => open({ type: "settings" })}>
                      <Settings size={17} />
                      Profile &amp; settings
                    </button>
                    <button onClick={() => open({ type: "help" })}>
                      <BookOpen size={17} />
                      Workspace guide
                    </button>
                    <a href="/signout-with-chatgpt?return_to=/" target="_top">
                      <LogOut size={17} />
                      Sign out
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
          <main>
            <div className="pageheading">
              <h1>{titleFor(view)}</h1>
              <div className="pageactions">
                {!["Activity Log", "Citizen", "Station"].includes(view) && (
                  <StationSelect />
                )}
                {canAdd && (
                  <button
                    className="btn primary"
                    onClick={() => open({ type: "edit", kind: addKind })}
                  >
                    <Plus size={19} />
                    {isWork(addKind) ? "New " : "Add "}
                    {addKind}
                  </button>
                )}
              </div>
            </div>
            {view === "Dashboard" ? (
              <Dashboard />
            ) : view === "Calendar" ? (
              <Calendar key={key} />
            ) : view === "Reports" ? (
              <Reports key={key} />
            ) : view === "Activity Log" ? (
              <Activity key={key} />
            ) : (
              <Register key={key} kind={view} initial={filter} />
            )}
          </main>
        </div>
      </div>
      {modal && (
        <Dialog
          key={modals.length + "-" + modal.type}
          modal={modal}
          canBack={modals.length > 1}
        />
      )}
      {toast && !modal && (
        <div role="status" className="toast">
          <ShieldCheck size={18} />
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
