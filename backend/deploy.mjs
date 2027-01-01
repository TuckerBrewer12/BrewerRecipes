// node backend/deploy.mjs [branch]   puts a pushed branch online as a preview and prints its link (yours if you name none)
// node backend/deploy.mjs --list     shows the last 10
// The backend's address and your key come from .env.local in the repo.
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
process.loadEnvFile(path.join(root, ".env.local"));
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

async function call(route, body) {
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/deploys${route}`, {
    method: body ? "POST" : "GET",
    headers: { apikey: SUPABASE_SERVICE_ROLE_KEY },
    body: body && JSON.stringify(body),
  });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(answer.message ?? `The backend answered ${res.status}`);
    process.exit(1);
  }
  return answer;
}

if (process.argv[2] === "--list") {
  for (const d of await call("")) console.log(d.createdAt, d.state.padEnd(9), d.url, d.branch ?? "");
} else {
  const branch = process.argv[2] ?? git("branch", "--show-current");
  let d = await call("", { branch });
  console.log(`Putting ${branch} online, at commit ${d.commit.slice(0, 7)}.`);
  if (!process.argv[2] && d.commit !== git("rev-parse", "HEAD")) console.log("Your computer has a different commit. Push it first if you want that one.");
  while (!["READY", "ERROR", "CANCELED"].includes(d.state)) {
    await new Promise((r) => setTimeout(r, 5000));
    d = await call(`/${d.id}`);
  }
  if (d.state !== "READY") {
    console.error(d.log.join("\n"), `\nIt did not build. ${d.error ?? ""}`);
    process.exit(1);
  }
  console.log(`Ready: ${d.url}`);
}
