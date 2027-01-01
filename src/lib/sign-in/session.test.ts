import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { readSession, SESSION_SECONDS, signSession } from "./session";

beforeEach(() => vi.stubEnv("SESSION_SECRET", "a".repeat(32)));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("gives back the member it was made for", async () => {
  expect(await readSession(await signSession("member-1"))).toBe("member-1");
});

it("refuses a missing, changed or forged cookie", async () => {
  const token = await signSession("member-1");
  const [header, , signature] = token.split(".");
  const other = Buffer.from(JSON.stringify({ sub: "member-2", exp: 9999999999 })).toString("base64url");
  expect(await readSession(undefined)).toBeNull();
  expect(await readSession(`${header}.${other}.${signature}`)).toBeNull();
  const unsigned = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url");
  expect(await readSession(`${unsigned}.${other}.`)).toBeNull();
  vi.stubEnv("SESSION_SECRET", "b".repeat(32));
  expect(await readSession(token)).toBeNull();
});

it("runs out after a year", async () => {
  const token = await signSession("member-1");
  vi.useFakeTimers({ now: Date.now() + (SESSION_SECONDS + 60) * 1000 });
  expect(await readSession(token)).toBeNull();
});

it("won't run with a missing or short secret", async () => {
  vi.stubEnv("SESSION_SECRET", "short");
  await expect(readSession(undefined)).rejects.toThrow("SESSION_SECRET");
});
