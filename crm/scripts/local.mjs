// A repeatable, local-only entry point for VS Code, PowerShell and other shells.
import "./sites-env.mjs";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const npm = process.env.npm_execpath;
if (!npm) {
  console.error("Run npm run local from the crm folder.");
  process.exit(1);
}
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error("Install Node.js 24, restart VS Code, and run the task again.");
  process.exit(1);
}

function node(args, capture = false) {
  const result = spawnSync(process.execPath, args, {
    encoding: "utf8",
    stdio: capture ? ["inherit", "pipe", "inherit"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (capture && result.stdout) console.error(result.stdout);
    process.exit(result.status ?? 1);
  }
  return result.stdout;
}

const config = "dist/server/wrangler.json";
const packages = ["vinext", "wrangler", "vite", "react", "lucide-react", "zod"];
const missing = packages.some((name) => !existsSync("node_modules/" + name + "/package.json"));
if (missing) {
  console.log("Installing the locked project dependencies...");
  node([npm, "ci", "--include=dev"]);
}
if (missing || !existsSync(config)) {
  console.log("Preparing the local database configuration...");
  node([npm, "run", "build"]);
}

const target = JSON.parse(readFileSync(config, "utf8"));
if (!target.d1_databases?.some((db) => db.binding === "DB")) {
  throw new Error("Missing local DB binding. Run npm run build and retry.");
}
const wrangler = [
  "--import", "./scripts/sites-env.mjs",
  "./node_modules/wrangler/bin/wrangler.js",
  "d1", "execute", "DB", "--local",
  "--config", config,
  "--persist-to", ".wrangler/state",
];
const inspect = () => {
  const output = node([...wrangler, "--command", "PRAGMA table_info('changes')", "--json"], true);
  const [query] = JSON.parse(output);
  if (!query?.success || !Array.isArray(query.results)) {
    throw new Error("Could not check the local database.");
  }
  return query.results.map((field) => field.name);
};
let columns = inspect();
if (!columns.length) {
  console.log("Creating your local CRM database...");
  node([...wrangler, "--file", "drizzle/0000_outgoing_baron_zemo.sql"]);
  columns = inspect();
}
if (!["owner", "revision", "happened", "payload"].every((name) => columns.includes(name))) {
  throw new Error("Unexpected local database schema. Review migrations before continuing.");
}
console.log("Local CRM database ready.");
if (!process.argv.includes("--setup-only")) node([npm, "run", "dev"]);
