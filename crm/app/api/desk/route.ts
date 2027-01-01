import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { replay, input, plan, type Patch } from "../../model";
import { seed } from "../../demo";
export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
type Change = { revision: number; happened: string; payload: string };
async function request(req: Request, write: boolean) {
  const user = await getChatGPTUser();
  const owner =
    user?.userId ||
    (process.env.NODE_ENV === "development" ? "preview-test" : null);
  if (!owner)
    return reply({ error: "Sign in to access your private workspace." }, 401);
  if (
    write &&
    (req.headers.get("x-desk-action") !== "save" ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return reply({ error: "Invalid request origin" }, 403);
  const db = env.DB;
  if (!db)
    return reply({ error: "Storage is unavailable. Please retry." }, 503);
  const now = new Date().toISOString();
  const fetchStream = () =>
    db
      .prepare(
        "SELECT revision,happened,payload FROM changes WHERE owner=? ORDER BY revision",
      )
      .bind(owner)
      .all<Change>();
  let { results } = await fetchStream();
  if (!results.length) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO changes(owner,revision,happened,payload) VALUES(?,0,?,?)",
      )
      .bind(owner, now, "{}")
      .run();
    results = (await fetchStream()).results;
  }
  const anchor = results[0].happened,
    revision = results[results.length - 1].revision;
  const patches = results.slice(1).map((c) => JSON.parse(c.payload) as Patch);
  if (!write) return reply({ anchor, revision, patches });
  const raw = await req.text();
  if (raw.length > 18000)
    return reply({ error: "The submission is too long." }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }
  const parsed = input.safeParse(body?.action);
  if (!parsed.success)
    return reply(
      { error: parsed.error.issues[0]?.message || "Please check the form." },
      400,
    );
  const conflict = () =>
    reply(
      {
        error:
          "Changes were made in another tab. Refresh the page before saving.",
      },
      409,
    );
  if (body.revision !== revision) return conflict();
  const state = replay(seed(anchor), patches);
  let patch;
  try {
    patch = plan(state, parsed.data, now);
  } catch (e) {
    return reply({ error: (e as Error).message }, 400);
  }
  const out = await db
    .prepare(
      "INSERT OR IGNORE INTO changes(owner,revision,happened,payload) VALUES(?,?,?,?)",
    )
    .bind(owner, revision + 1, now, JSON.stringify(patch))
    .run();
  if (!out.meta.changes) return conflict();
  return reply({ patch, revision: revision + 1 });
}
export async function GET(req: Request) {
  return request(req, false);
}
export async function POST(req: Request) {
  return request(req, true);
}
