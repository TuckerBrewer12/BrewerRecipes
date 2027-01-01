import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { showDeploy, startDeploy } from "./deploys.mjs";

let dir, archive;
beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "deploys-test-"));
  for (const [file, text] of [["package.json", "{}"], ["src/app/(app)/page.tsx", "hi"], ["backend/up.sh", "no"]]) {
    mkdirSync(path.join(dir, "Repo-main", path.dirname(file)), { recursive: true });
    writeFileSync(path.join(dir, "Repo-main", file), text);
  }
  execFileSync("tar", ["czf", "a.tar.gz", "Repo-main"], { cwd: dir });
  archive = readFileSync(path.join(dir, "a.tar.gz"));
});
afterAll(() => rmSync(dir, { recursive: true }));
afterEach(() => vi.unstubAllGlobals());

it("sends the app's files as a preview of the one project", async () => {
  const sent = vi.fn();
  vi.stubGlobal("fetch", async (url, init) => {
    if (url.startsWith("https://codeload.github.com/")) {
      expect(url).toMatch(/\/refs\/heads\/fix\/soup$/);
      return new Response(archive);
    }
    sent(url, JSON.parse(init.body));
    return Response.json({ id: "dpl_1", url: "a.vercel.app", readyState: "QUEUED", createdAt: 0, meta: {} });
  });
  expect(await startDeploy("token", "fix/soup")).toMatchObject({ id: "dpl_1", url: "https://a.vercel.app", state: "QUEUED" });
  const [url, body] = sent.mock.calls[0];
  expect(url).toMatch(/^https:\/\/api\.vercel\.com\/v13\/deployments\?/);
  expect(body.files.map((f) => f.file).sort()).toEqual(["package.json", "src/app/(app)/page.tsx"]);
  expect(body.project).toBe("brewer-recipes-preview");
  expect(body).not.toHaveProperty("target");
});

it("refuses names that aren't a plain branch", async () => {
  vi.stubGlobal("fetch", vi.fn());
  for (const name of [undefined, "", "../x", "a/../../b", "a?b", "-x", "a b"]) await expect(startDeploy("token", name)).rejects.toMatchObject({ status: 400 });
  expect(fetch).not.toHaveBeenCalled();
});

it("doesn't show another project's deploys", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ id: "dpl_2", name: "something-else" }));
  await expect(showDeploy("token", "dpl_2")).rejects.toMatchObject({ status: 404 });
});
