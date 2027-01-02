// Reads photos of real family cards and compares them with what the cards really say.
// The cards stay out of this public repo. Put their folder in SCAN_CARDS in .env.local, or pass --cards=DIR.
//   pnpm eval:scan             the app's own scan, before and after its second look (needs ANTHROPIC_API_KEY, and costs money)
//   pnpm eval:scan --check     free: checks the photos and answers fit together, without reading anything
//   pnpm eval:scan --tesseract the free Tesseract OCR model, for comparison
//   pnpm eval:scan pumpkin     only cards with "pumpkin" in the name
// Passes only at 100%. "Silent" misses are the ones the app would not have asked about.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { loadCards } from "./cards";
import { perfectDraft, scoreDraft, scoreText, type Score, type Truth } from "./score";

const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
const folder = process.argv.find((a) => a.startsWith("--cards="))?.slice("--cards=".length) || process.env.SCAN_CARDS;
if (!folder) {
  console.error("Say where the family cards are: set SCAN_CARDS in .env.local, or pass --cards=DIR. Nothing was tested.");
  process.exit(2);
}
let firstRight = 0, marks = 0;
const cards = loadCards(folder).filter((c) => c.name.includes(only ?? ""));
const checkOnly = process.argv.includes("--check");
const free = process.argv.includes("--tesseract");

type Photo = { data: Uint8Array; mediaType: string };
let read: (truth: Truth, photos: Photo[]) => Promise<Score>;
let done = async () => {};
if (checkOnly) {
  read = async (truth) => scoreDraft(truth, perfectDraft(truth), []);
} else if (free) {
  const { createWorker } = await import("tesseract.js");
  const langPath = join(dirname(createRequire(import.meta.url).resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");
  const worker = await createWorker("eng", 1, { langPath, cacheMethod: "none" });
  done = async () => void (await worker.terminate());
  read = async (truth, photos) => {
    const texts: string[] = [];
    for (const p of photos) texts.push((await worker.recognize(Buffer.from(p.data))).data.text);
    return scoreText(truth, texts.join("\n"));
  };
} else {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Set ANTHROPIC_API_KEY first (see .env.example). Nothing was tested.");
    process.exit(2);
  }
  const { scanRecipe, READ_ONCE } = await import("../src/lib/ai");
  read = async (truth, photos) => {
    let first: Score | undefined;
    const { draft, warnings } = await scanRecipe(photos, [], undefined, (d) => (first = scoreDraft(truth, d, [])));
    if (warnings.includes(READ_ONCE)) throw new Error("the second look failed, so this card was not really tested");
    firstRight += first!.right;
    marks += warnings.length + [...draft.ingredients, ...draft.steps].filter((row) => row.uncertain).length;
    return scoreDraft(truth, draft, warnings);
  };
}

let right = 0, total = 0, silent = 0, reworded = 0, perfect = 0, failed = 0;
const times: number[] = [];
const queue = [...cards];
await Promise.all(
  Array.from({ length: free ? 1 : 4 }, async () => {
    for (let card = queue.shift(); card; card = queue.shift()) {
      const start = performance.now();
      try {
        const s = await read(
          card.truth,
          card.photos.map((p) => ({ data: new Uint8Array(readFileSync(p)), mediaType: /png$/i.test(p) ? "image/png" : "image/jpeg" })),
        );
        const secs = (performance.now() - start) / 1000;
        times.push(secs);
        right += s.right;
        total += s.total;
        if (s.misses.length === 0) perfect++;
        reworded += s.misses.filter((m) => m.kind === "wording").length;
        silent += s.misses.filter((m) => !m.flagged).length;
        console.log(`${s.misses.length ? "MISS" : "ok  "} ${card.name}  ${s.right}/${s.total}  ${secs.toFixed(1)}s`);
        if (!free) for (const m of s.misses) console.log(`       ${m.flagged ? "flagged" : "SILENT "}  ${m.kind}  wanted “${m.wanted}”  got “${m.got}”`);
      } catch (err) {
        failed++;
        console.log(`FAIL ${card.name}  ${err instanceof Error ? err.message : err}`);
      }
    }
  }),
);
await done();
times.sort((a, b) => a - b);
console.log(`\n${right}/${total} lines right (${total ? ((100 * right) / total).toFixed(1) : 0}%), ${perfect}/${cards.length} cards perfect, ${failed} failed`);
if (!free) console.log(`${total - right - reworded} misread, lost or made up, ${reworded} only moved or reordered. ${silent} silent misses`);
if (marks || firstRight) console.log(`${firstRight} lines right before the second look. ${marks} things marked for a person to check`);
if (times.length) console.log(`median ${times[Math.floor(times.length / 2)].toFixed(1)}s a card, slowest ${times.at(-1)!.toFixed(1)}s`);
process.exit(cards.length > 0 && failed === 0 && right === total ? 0 : 1);
