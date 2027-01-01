// Lets anyone with a key put a branch of this repo online as a preview, without a login to the Vercel account.
// The Vercel token stays here. It only makes previews: no production, no other project, no settings.
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";

const REPO = process.env.DEPLOY_REPO ?? "TuckerBrewer12/BrewerRecipes";
const PROJECT = process.env.VERCEL_PROJECT ?? "brewer-recipes-preview";
const SKIP = /^(backend|eval|screenshots|\.github)\//; // not part of the app
const MAX_SOURCE = 50 * 1024 * 1024;

export class DeployError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** The branch's files, straight from GitHub, so what is online is always something that was pushed. */
async function source(branch) {
  // refs/heads is a must: a bare commit id could also come from a stranger's fork.
  const res = await fetch(`https://codeload.github.com/${REPO}/tar.gz/refs/heads/${branch}`, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 404) throw new DeployError(404, `There is no branch called ${branch} on GitHub`);
  if (!res.ok) throw new DeployError(502, "GitHub could not send that branch");
  const tar = gunzipSync(Buffer.from(await res.arrayBuffer()), { maxOutputLength: MAX_SOURCE });
  const commit = tar.subarray(0, 1024).toString("latin1").match(/comment=([0-9a-f]{40})/)?.[1] ?? "";
  const dir = await mkdtemp(path.join(tmpdir(), "deploy-"));
  try {
    await writeFile(path.join(dir, "source.tar"), tar);
    await promisify(execFile)("tar", ["xf", "source.tar"], { cwd: dir });
    const files = [];
    for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const full = path.join(entry.parentPath, entry.name);
      const file = path.relative(dir, full).split(path.sep).slice(1).join("/"); // drop GitHub's outer folder
      if (file && !SKIP.test(file)) files.push({ file, data: await readFile(full, "base64"), encoding: "base64" });
    }
    return { commit, files };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function vercel(token, route, body) {
  const res = await fetch(`https://api.vercel.com${route}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new DeployError(res.status === 404 ? 404 : 502, `Vercel said: ${answer.error?.message ?? res.status}`);
  return answer;
}

const summary = (d) => ({
  id: d.id ?? d.uid,
  url: `https://${d.url}`,
  state: d.readyState ?? d.state,
  branch: d.meta?.branch ?? null,
  commit: d.meta?.commit ?? null,
  createdAt: new Date(d.createdAt ?? d.created).toISOString(),
});

export async function startDeploy(token, branch) {
  if (typeof branch !== "string" || !/^\w[\w./-]{0,200}$/.test(branch) || branch.includes("..")) throw new DeployError(400, "Give the name of a branch");
  const { commit, files } = await source(branch);
  // No "target", which is what makes it a preview.
  return summary(await vercel(token, "/v13/deployments?skipAutoDetectionConfirmation=1", {
    name: PROJECT,
    project: PROJECT,
    files,
    meta: { branch, commit },
    projectSettings: { framework: "nextjs" },
  }));
}

export async function listDeploys(token) {
  const { deployments } = await vercel(token, `/v7/deployments?limit=10&app=${PROJECT}`);
  return deployments.map(summary);
}

/** One deploy, with the end of its build log. */
export async function showDeploy(token, id) {
  const found = await vercel(token, `/v13/deployments/${id}`);
  if (found.name !== PROJECT) throw new DeployError(404, "No such deploy");
  const events = await vercel(token, `/v3/deployments/${id}/events?builds=1&limit=-1`).catch(() => []);
  const log = (Array.isArray(events) ? events : []).map((e) => e.text ?? e.payload?.text).filter(Boolean).slice(-60);
  return { ...summary(found), error: found.errorMessage ?? null, log };
}
