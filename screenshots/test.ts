import { randomUUID } from "node:crypto";
import { expect, test as base } from "@playwright/test";

import { LARGE_TEXT_COOKIE } from "../src/lib/large-text";
import { SESSION_COOKIE, signSession } from "../src/lib/sign-in/session";

// From database/made-up-family.sql.
const MEMBER = "00000000-0000-4000-8000-000000000001";
const LARGE_TEXT_MEMBER = "00000000-0000-4000-8000-000000000002";
const ADMIN = "00000000-0000-4000-8000-000000000003";
const LARGE_TEXT_ADMIN = "00000000-0000-4000-8000-000000000004";

export type Options = {
  /** Set by the project in playwright.config.ts. */
  largeText: boolean;
  /** On unless a file says `test.use({ signedIn: false })`. */
  signedIn: boolean;
  /** Signed in as an admin: `test.use({ admin: true })`. */
  admin: boolean;
};

type Fixtures = {
  /**
   * Compares the page with its saved picture. `whole` takes in everything below the fold too. `photos` is for pages that shrink photos:
   * the browser's sums round differently on different processors, which moves a pixel or two.
   */
  picture: (name: string, options?: { whole?: boolean; photos?: boolean }) => Promise<void>;
};

export const test = base.extend<Options & Fixtures>({
  largeText: [false, { option: true }],
  signedIn: [true, { option: true }],
  admin: [false, { option: true }],

  // Each test is its own visitor, so wrong numbers in one never lock out another.
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": randomUUID() }),

  context: async ({ context, baseURL, largeText, signedIn, admin }, provide) => {
    const cookies = [{ name: LARGE_TEXT_COOKIE, value: largeText ? "1" : "0", url: baseURL! }];
    if (signedIn) {
      const member = admin ? (largeText ? LARGE_TEXT_ADMIN : ADMIN) : largeText ? LARGE_TEXT_MEMBER : MEMBER;
      cookies.push({ name: SESSION_COOKIE, value: await signSession(member), url: baseURL! });
    }
    await context.addCookies(cookies);
    await provide(context);
  },

  picture: async ({ page }, provide) => {
    await provide(async (name, { whole = true, photos = false } = {}) => {
      await page.mouse.move(0, 0); // so no button shows its hover color
      await page.evaluate(async () => {
        await document.fonts.ready;
        // Photos below the fold wait to load until they are scrolled to.
        document.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
        await Promise.all([...document.images].map((img) => img.decode()));
        // Chromium can leave the edge of a letter behind when text moves. Fading the page for a frame redraws it all.
        const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        document.body.style.opacity = "0.99";
        await frame();
        document.body.style.opacity = "";
        await frame();
      });
      await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: whole, maxDiffPixels: photos ? 10 : 0 });
    });
  },
});

export { expect };
