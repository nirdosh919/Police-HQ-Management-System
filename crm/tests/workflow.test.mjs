import assert from "node:assert/strict";
import { test } from "node:test";
import { seed } from "../app/demo.ts";
import {
  input,
  plan,
  apply,
  blank,
  fields,
  replay,
  day,
} from "../app/model.ts";

const now = "2027-01-01T10:00:00.000Z";
const state = seed(now);
const row = (kind, updates) => ({
  type: "save",
  id: "",
  kind,
  fields: {
    ...blank(kind),
    title: "Demo entry",
    station: "ST-1001",
    ...updates,
  },
});
const command = (data, action) => plan(data, input.parse(action), now);

test("demo fixture is stable and references existing records", () => {
  assert.deepEqual(seed(now), state);
  for (const r of Object.values(state.items)) {
    for (const key of ["parent", "station", "officer", "contact"])
      if (r[key]) assert.ok(state.items[r[key]]);
    if (r.officer) assert.equal(state.items[r.officer].station, r.station);
    if (r.parent) assert.ok(state.items[r.parent].created <= r.created);
    assert.ok(r.created <= now);
    if (r.closed) assert.ok(r.created <= r.closed);
  }
});
test("link a complaint, create one case, schedule and close a task, then replay the saved stream", () => {
  let data = state;
  const changes = [];
  function commit(action) {
    const p = command(data, action);
    changes.push(p);
    data = apply(data, p);
    return p.rows?.at(0);
  }
  const newComplaint = command(data, {
    ...row("Complaint", {}),
    citizen: { title: "Sample Person", phone: "", email: "" },
  });
  changes.push(newComplaint);
  data = apply(data, newComplaint);
  const [contact, complaint] = newComplaint.rows;
  assert.equal(complaint.contact, contact.id);
  const caseAction = row("Case", { parent: complaint.id, contact: contact.id });
  const c = commit(caseAction);
  assert.equal(data.items[complaint.id].status, "In progress");
  assert.throws(() => command(data, caseAction), /already linked/);
  const t = commit(row("Task", { parent: c.id, due: day(now) }));
  assert.equal(t.parent, c.id);
  commit({ type: "note", body: "Follow-up scheduled", id: t.id });
  const closed = commit({
    ...row("Task", { ...fields(t), status: "Completed" }),
    id: t.id,
  });
  assert.equal(closed.closed, now);
  assert.equal(state.items[t.id], undefined);
  assert.equal(data.logs[1].body, "Follow-up scheduled");
  assert.deepEqual(replay(state, changes), data);
});
test("invalid date, missing station, wrong officer and bad phone are rejected", () => {
  assert.throws(() => command(state, row("Task", { due: "2027-02-30" })));
  assert.throws(() => command(state, row("Case", { station: "" })), /station/);
  assert.throws(
    () => command(state, row("Complaint", { officer: "OFF-1002" })),
    /officer/,
  );
  assert.throws(
    () => command(state, row("Citizen", { phone: "abc" })),
    /phone/,
  );
});
test("all dates roll over in IST", () => {
  assert.equal(day("2026-12-31T18:29:59Z"), "2026-12-31");
  assert.equal(day("2026-12-31T18:30:00Z"), "2027-01-01");
});
