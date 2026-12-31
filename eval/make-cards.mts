// Draws the test cards in eval/cards from truth.json: cursive fonts, tilted, with paper grain.
// These stand in for real handwriting until the family adds photos of real cards.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { chromium } from "playwright-core";

import type { Truth } from "./score";

const require = createRequire(import.meta.url);
const FONTS = [
  { id: "homemade-apple", size: 27 },
  { id: "la-belle-aurore", size: 36 },
  { id: "cedarville-cursive", size: 32 },
  { id: "dancing-script", size: 36 },
];
const truths: Truth[] = JSON.parse(readFileSync(join(import.meta.dirname, "truth.json"), "utf8"));
const out = join(import.meta.dirname, "cards");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 } });
for (const [n, t] of truths.entries()) {
  for (const [k, font] of [FONTS[n % 4], FONTS[(n + 2) % 4]].entries()) {
    const file = require.resolve(`@fontsource/${font.id}/files/${font.id}-latin-400-normal.woff2`);
    const data = readFileSync(file).toString("base64");
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const ink = k ? "#1f2a55" : "#2b2622";
    await page.setContent(`<style>
      @font-face { font-family: Hand; src: url(data:font/woff2;base64,${data}) }
      body { margin: 0; height: 1500px; background: #6d5a48; display: grid; place-items: center }
      main { width: 960px; padding: 60px 50px; background: ${k ? "#fdfaf0" : "#f6ecd2"}; transform: rotate(${[1.4, -1.1][k]}deg);
             font: 400 ${font.size}px/1.55 Hand; color: ${ink}; box-shadow: 0 10px 40px #0006 }
      h1 { font-size: 1.35em; font-weight: 400; margin: 0 0 14px; border-bottom: 2px solid #c98 } p { margin: 0 }
      .gap { height: 20px }
      svg { position: fixed; inset: 0; width: 100%; height: 100%; opacity: .16; mix-blend-mode: multiply }
    </style><main><h1>${esc(t.title)}</h1>
      ${t.ingredients.map((i) => `<p>${esc([i.quantity, i.unit, i.brand, i.name].filter(Boolean).join(" "))}</p>`).join("")}
      <div class="gap"></div>${t.steps.map((s) => `<p>${esc(s)}</p>`).join("")}
      <div class="gap"></div><p>${esc(t.notes)}</p></main>
      <svg><filter id="g"><feTurbulence baseFrequency=".8" numOctaves="2"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`);
    await page.evaluate(() => document.fonts.load("20px Hand"));
    await page.screenshot({ path: join(out, `${t.id}.${font.id}.jpg`), type: "jpeg", quality: 72 });
  }
}
await browser.close();
