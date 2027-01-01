import { defineConfig, devices } from "@playwright/test";
import { createHmac } from "node:crypto";

import type { Options } from "./screenshots/test";

// Runs inside screenshots/compose.yml. Start it with `pnpm screenshots`.
const { CI, REST_URL, SESSION_SECRET } = process.env;
if (!REST_URL || !SESSION_SECRET) throw new Error("Run the screenshot tests with `pnpm screenshots`, which needs Docker.");

const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const claims = `${part({ alg: "HS256", typ: "JWT" })}.${part({ role: "service_role" })}`;
const serviceKey = `${claims}.${createHmac("sha256", SESSION_SECRET).update(claims).digest("base64url")}`;

const phone = { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

export default defineConfig<Options>({
  testDir: "screenshots/pages",
  testMatch: "*.shots.ts", // not *.test.ts, which Vitest would pick up
  outputDir: "screenshots/results",
  snapshotPathTemplate: "screenshots/pictures/{projectName}/{arg}{ext}",
  fullyParallel: true, // so CI splits the work by test, not by file
  forbidOnly: !!CI,
  // No retries: a picture that only sometimes matches needs fixing.
  reporter: CI ? [["list"], ["github"], ["html", { outputFolder: "screenshots/report", open: "never" }]] : "list",
  // The usual 0.2 lets a button change from navy to a lighter navy.
  expect: { toHaveScreenshot: { threshold: 0.02 } },
  use: { baseURL: "http://localhost:3000", locale: "en-US", timezoneId: "America/Los_Angeles" },
  projects: [
    { name: "phone", use: phone },
    { name: "phone-large-text", use: { ...phone, largeText: true } },
    { name: "computer", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: "node screenshots/data-api.mjs", url: "http://localhost:7130/rest/v1/" },
    {
      command: "pnpm start",
      url: "http://localhost:3000/login",
      env: { SUPABASE_URL: "http://localhost:7130", SUPABASE_SERVICE_ROLE_KEY: serviceKey },
    },
  ],
});
