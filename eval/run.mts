// Reads every test card and compares it with what the card really says:
// the ones we drew (eval/cards, eval/truth.json) and real handwriting (eval/real).
//   pnpm eval:scan             the app's own two-reader scan (needs ANTHROPIC_API_KEY)
//   pnpm eval:scan --tesseract the free Tesseract OCR model, for comparison
//   pnpm eval:scan orange      only cards with "orange" in the name
//   pnpm eval:scan --cards=DIR a folder of real cards kept out of this repo, laid out like eval/real
// Passes only at 100%. "Silent" misses are the ones the app would not have asked about.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { scoreDraft, scoreRealCard, scoreText, type RealTruth, type Score, type Truth } from "./score";

type AnyTruth = Truth | RealTruth;
const load = (dir: string, truthFile: string) => {
  const truths: AnyTruth[] = JSON.parse(readFileSync(truthFile, "utf8"));
  const files = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/.test(f));
  const unread = truths.filter((t) => !files.some((f) => f.startsWith(t.id + ".")));
  if (unread.length) throw new Error(`No picture in ${dir} for: ${unread.map((t) => t.id).join(", ")}`);
  return files.map((file) => {
    const truth = truths.find((t) => file.startsWith(t.id + "."));
    if (!truth) throw new Error(`Nothing in ${truthFile} for ${file}`);
    return { file, path: join(dir, file), truth };
  });
};
const here = import.meta.dirname;
const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
const folder = process.argv.find((a) => a.startsWith("--cards="))?.slice("--cards=".length);
const cards = (
  folder
    ? load(folder, join(folder, "truth.json"))
    : [...load(join(here, "cards"), join(here, "truth.json")), ...load(join(here, "real"), join(here, "real", "truth.json"))]
).filter((c) => !only || c.file.includes(only));
const free = process.argv.includes("--tesseract");

let read: (truth: AnyTruth, image: Buffer) => Promise<Score>;
let done = async () => {};
if (free) {
  const { createWorker } = await import("tesseract.js");
  const langPath = join(dirname(createRequire(import.meta.url).resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");
  const worker = await createWorker("eng", 1, { langPath, cacheMethod: "none" });
  done = async () => void (await worker.terminate());
  read = async (truth, image) => scoreText(truth, (await worker.recognize(image)).data.text);
} else {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Set ANTHROPIC_API_KEY first (see .env.example). Nothing was tested.");
    process.exit(2);
  }
  const { scanRecipe, READ_ONCE } = await import("../src/lib/ai");
  read = async (truth, image) => {
    const { draft, warnings } = await scanRecipe([{ data: new Uint8Array(image), mediaType: "image/jpeg" }], []);
    if (warnings.includes(READ_ONCE)) throw new Error("only one of the two models read it, so this card was not really tested");
    return "card" in truth ? scoreRealCard(truth, draft, warnings) : scoreDraft(truth, draft, warnings);
  };
}

let right = 0, total = 0, silent = 0, perfect = 0, failed = 0;
const times: number[] = [];
const queue = [...cards];
await Promise.all(
  Array.from({ length: free ? 1 : 4 }, async () => {
    for (let card = queue.shift(); card; card = queue.shift()) {
      const start = performance.now();
      try {
        const s = await read(card.truth, readFileSync(card.path));
        const secs = (performance.now() - start) / 1000;
        times.push(secs);
        right += s.right;
        total += s.total;
        if (s.misses.length === 0) perfect++;
        silent += s.misses.filter((m) => !m.flagged).length;
        console.log(`${s.misses.length ? "MISS" : "ok  "} ${card.file}  ${s.right}/${s.total}  ${secs.toFixed(1)}s`);
        if (!free) for (const m of s.misses) console.log(`       ${m.flagged ? "flagged" : "SILENT "}  wanted “${m.wanted}”  got “${m.got}”`);
      } catch (err) {
        failed++;
        console.log(`FAIL ${card.file}  ${err instanceof Error ? err.message : err}`);
      }
    }
  }),
);
await done();
times.sort((a, b) => a - b);
console.log(`\n${right}/${total} lines right (${total ? ((100 * right) / total).toFixed(1) : 0}%), ${perfect}/${cards.length} cards perfect, ${failed} failed`);
if (!free) console.log(`${silent} silent misses`);
if (times.length) console.log(`median ${times[Math.floor(times.length / 2)].toFixed(1)}s a card, slowest ${times.at(-1)!.toFixed(1)}s`);
process.exit(cards.length > 0 && failed === 0 && right === total ? 0 : 1);
