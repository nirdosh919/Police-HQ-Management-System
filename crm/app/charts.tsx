"use client";
import React, { useId, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  FolderOpen,
  ClipboardList,
  CircleCheckBig,
  Clock3,
} from "lucide-react";
import { type Entry, day, shift, fmt, categories, number } from "./model";
import { useDesk, colors, Select, Empty } from "./shared";
type Point = [number, number];
function curve(points: Point[]) {
  return points.reduce((s, [x, y], i) => {
    if (!i) return "M" + x + " " + y;
    const [lx, ly] = points[i - 1];
    const delta = (x - lx) / 3;
    const slope = (j: number) => {
      if (!j) return points[1][1] - points[0][1];
      if (j === points.length - 1) return points[j][1] - points[j - 1][1];
      const a = points[j][1] - points[j - 1][1],
        b = points[j + 1][1] - points[j][1];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    return (
      s +
      " C" +
      [
        lx + delta,
        ly + slope(i - 1) / 3,
        x - delta,
        y - slope(i) / 3,
        x,
        y,
      ].join(" ")
    );
  }, "");
}
function Series({
  values,
  color,
  max,
  min = 0,
  spark = false,
}: {
  values: number[];
  color: string;
  max: number;
  min?: number;
  spark?: boolean;
}) {
  const id = "fill" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const path = curve(
    values.map(
      (v, i) =>
        [
          (i * 600) / (values.length - 1),
          180 - ((v - min) * 180) / (max - min || 1),
        ] as Point,
    ),
  );
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            stopColor={color}
            stopOpacity={spark ? 0.25 : 0.17}
          />
          <stop offset="1" stopColor={color} stopOpacity=".006" />
        </linearGradient>
      </defs>
      <path d={path + " L600 180 H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={path}
        stroke={color}
        strokeWidth={spark ? 2 : 2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}
function counts(
  list: Entry[],
  dates: string[],
  key: "created" | "closed" = "created",
) {
  const map: Record<string, number> = {};
  for (const r of list)
    if (r[key]) {
      const dt = day(r[key]);
      map[dt] = (map[dt] || 0) + 1;
    }
  return dates.map((d) => map[d] || 0);
}
export function Stats() {
  const { scoped, today, go } = useDesk();
  const complaints = scoped.filter((r) => r.kind === "Complaint"),
    cases = scoped.filter((r) => r.kind === "Case" && !r.closed),
    tasks = scoped.filter((r) => r.kind === "Task" && !r.closed),
    resolved = complaints.filter((r) => r.closed);
  const dates = Array.from({ length: 14 }, (_, i) => shift(today, i - 13));
  return (
    <div className="stats">
      {[
        {
          title: "Total Complaints",
          list: complaints,
          icon: ClipboardList,
          tone: "blue",
          color: "#2865f6",
          action: () => go("Complaint"),
        },
        {
          title: "Active Cases",
          list: cases,
          icon: FolderOpen,
          tone: "purple",
          color: "#8956f6",
          action: () => go("Case", { status: "Active cases" }),
        },
        {
          title: "Resolved",
          list: resolved,
          icon: CircleCheckBig,
          tone: "green",
          color: "#0cb684",
          action: () => go("Complaint", { status: "Resolved" }),
        },
        {
          title: "Pending Tasks",
          list: tasks,
          icon: Clock3,
          tone: "orange",
          color: "#f39816",
          action: () => go("Task", { status: "Outstanding" }),
        },
      ].map(({ title, list, icon: Icon, tone, color, action }, i) => {
        const values = counts(list, dates, i === 2 ? "closed" : "created"),
          total = (a: number[]) => a.reduce((v, n) => v + n, 0),
          now = total(values.slice(7)),
          before = total(values.slice(0, 7)),
          change = before ? ((now - before) * 100) / before : 0;
        const max = Math.max(...values),
          min = Math.min(...values);
        return (
          <button
            className="card stat"
            key={title}
            onClick={action}
            title={
              title +
              " · " +
              now +
              " " +
              (i === 2 ? "resolved" : "created") +
              " in the last 7 days, " +
              before +
              " the week before"
            }
          >
            <div className="statName">
              <span className={"square " + tone}>
                <Icon size={20} />
              </span>
              {title}
            </div>
            <strong>{number(list.length)}</strong>
            <div className="change">
              <b
                className={
                  (i === 3 ? change > 0 : change < 0) ? "negative" : ""
                }
              >
                {change === 0 ? null : change > 0 ? (
                  <TrendingUp size={15} />
                ) : (
                  <TrendingDown size={15} />
                )}
                {before ? Math.abs(change).toFixed(1) + "%" : now + " new"}
              </b>
              vs last week
            </div>
            <svg
              aria-hidden="true"
              className="spark"
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
            >
              <Series
                spark
                values={values}
                max={max + 0.05 * (max - min)}
                min={min - (max - min) * 0.25}
                color={color}
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
export function Trends({ list }: { list: Entry[] }) {
  const { today } = useDesk();
  const [range, setRange] = useState("Last 14 days"),
    [hover, setHover] = useState(-1);
  const n = Number(range.split(" ")[1]);
  const dates = Array.from({ length: n }, (_, i) => shift(today, i + 1 - n));
  const opened = counts(list, dates),
    resolved = counts(list, dates, "closed");
  const peak = Math.max(...opened, ...resolved, 4);
  const step =
      [1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100, 200, 500, 1000].find(
        (s) => s * 4 >= peak,
      ) || Math.ceil(peak / 4),
    max = step * 4;
  const pct = (i: number) => (i * 100) / (n - 1) + "%";
  const dateLabel = (d: string) => fmt(d, { day: "numeric", month: "short" });
  const show = hover >= 0 && hover < n;
  return (
    <section className="card chart">
      <header>
        <h2>Complaint Trends</h2>
        <Select
          label="Trend period"
          values={["Last 7 days", "Last 14 days", "Last 30 days"]}
          value={range}
          onChange={(v) => {
            setRange(v);
            setHover(-1);
          }}
        />
      </header>
      <div className="lineLegend">
        <span>
          <i style={{ background: colors[0] }} />
          Received
        </span>
        <span>
          <i style={{ background: colors[1] }} />
          Resolved
        </span>
      </div>
      <div
        className="plot"
        role="group"
        aria-label="Daily complaints received and resolved"
        onMouseLeave={() => setHover(-1)}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="gridline" style={{ bottom: i * 25 + "%" }}>
            <span>{i * step}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <Series values={opened} max={max} color={colors[0]} />
          <Series values={resolved} max={max} color={colors[1]} />
        </svg>
        {Array.from({ length: 7 }, (_, j) => Math.round(((n - 1) * j) / 6)).map(
          (i, j) => (
            <span className="xLabel" style={{ left: pct(i) }} key={i}>
              {dateLabel(dates[i])}
            </span>
          ),
        )}
        {show && (
          <>
            <div className="guideline" style={{ left: pct(hover) }} />
            {[opened, resolved].map((s, i) => (
              <i
                key={i}
                className="plotDot"
                style={{
                  left: pct(hover),
                  bottom: (s[hover] * 100) / max + "%",
                  borderColor: colors[i],
                }}
              />
            ))}
            <div
              className={"tooltip " + (hover >= n / 2 ? "left" : "")}
              style={{ left: pct(hover) }}
            >
              <b>{dateLabel(dates[hover])}</b>
              <span>
                Received <b>{opened[hover]}</b>
              </span>
              <span>
                Resolved <b>{resolved[hover]}</b>
              </span>
            </div>
          </>
        )}
        {dates.map((d, i) => (
          <button
            className="hit"
            key={d}
            aria-label={
              dateLabel(d) +
              ": " +
              opened[i] +
              " received, " +
              resolved[i] +
              " resolved"
            }
            style={{ left: pct(i), width: 100 / (n - 1) + "%" }}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(-1)}
          />
        ))}
      </div>
    </section>
  );
}
export function Breakdown({ list }: { list: Entry[] }) {
  const { go, today } = useDesk(),
    [active, setActive] = useState(-1),
    [period, setPeriod] = useState("All time");
  const from =
    period === "All time" ? "" : shift(today, period === "7 days" ? -6 : -29);
  const data = list.filter((r) => !from || day(r.created) >= from);
  let offset = 0;
  const parts = categories.map((cat, i) => {
    const count = data.filter((r) => r.category === cat).length;
    const percent = (count * 100) / (data.length || 1),
      start = offset;
    offset += percent;
    return { cat, count, percent, start, color: colors[i] };
  });
  // Allocate rounding remainders so the legend totals 100 percent.
  const shares = parts.map((p) => Math.floor(p.percent));
  const remaining = 100 - shares.reduce((a, v) => a + v, 0);
  if (data.length)
    parts
      .map((p, i) => ({ i, remainder: p.percent - shares[i] }))
      .sort((a, b) => b.remainder - a.remainder)
      .slice(0, remaining)
      .forEach(({ i }) => shares[i]++);
  const pick = (i: number) =>
    go("Complaint", { category: categories[i], from });
  return (
    <section className="card chart category">
      <header>
        <h2>By Category</h2>
        <Select
          label="Category period"
          value={period}
          onChange={setPeriod}
          values={["All time", "7 days", "30 days"]}
        />
      </header>
      {data.length ? (
        <div className="pieContent">
          <div className="pie" onMouseLeave={() => setActive(-1)}>
            <svg
              viewBox="0 0 120 120"
              role="img"
              aria-label="Complaint share by category"
            >
              {parts.map((p, i) => (
                <circle
                  key={i}
                  cx="60"
                  cy="60"
                  r="49"
                  pathLength="100"
                  strokeWidth={i === active ? 21 : 17}
                  transform="rotate(-90 60 60)"
                  fill="none"
                  stroke={p.color}
                  strokeDasharray={
                    Math.max(
                      0,
                      p.percent -
                        (p.percent === 100
                          ? 0
                          : Math.min(0.68, p.percent * 0.2)),
                    ) + " 100"
                  }
                  strokeDashoffset={-p.start}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(i)}
                />
              ))}
            </svg>
            <div>
              <strong>
                {number(active === -1 ? data.length : parts[active].count)}
              </strong>
              <span>{active === -1 ? "Total" : parts[active].cat}</span>
            </div>
          </div>
          <div className="legend" onMouseLeave={() => setActive(-1)}>
            {parts.map((p, i) => (
              <button
                key={p.cat}
                onClick={() => pick(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(-1)}
                title={p.count + " complaints"}
              >
                <i style={{ background: p.color }} />
                {p.cat}
                <b>{shares[i]}%</b>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Empty text="No complaints for this period" />
      )}
    </section>
  );
}
