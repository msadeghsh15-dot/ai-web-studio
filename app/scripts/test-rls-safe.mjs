import { spawnSync } from "node:child_process";

const connectionString = process.env.SUPABASE_DB_URL;
if (!connectionString) {
  console.error("ERROR: Set SUPABASE_DB_URL to a disposable local PostgreSQL database.");
  process.exit(1);
}

let url;
try {
  url = new URL(connectionString);
} catch {
  console.error("ERROR: SUPABASE_DB_URL must be a PostgreSQL URL.");
  process.exit(1);
}

if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
  console.error("ERROR: test:rls accepts PostgreSQL URLs only.");
  process.exit(1);
}

const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const socketPath = url.searchParams.get("host") ?? "";
const isLocal = localHosts.has(url.hostname.toLowerCase()) || socketPath.startsWith("/var/run/postgresql");
const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));

if (!isLocal || !databaseName.startsWith("ai_web_studio_")) {
  console.error("ERROR: test:rls is restricted to loopback/socket databases named ai_web_studio_*.");
  process.exit(1);
}

const result = spawnSync(
  "psql",
  [connectionString, "-v", "ON_ERROR_STOP=1", "-f", "../supabase/tests/rls_security_tests.sql"],
  { stdio: "inherit" },
);

if (result.error) {
  console.error(`ERROR: Could not start psql: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
