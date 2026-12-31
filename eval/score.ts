import { tokens } from "../src/lib/recipe/crosscheck";
import type { RecipeDraft } from "../src/lib/recipe/draft";

export type Truth = {
  id: string;
  title: string;
  ingredients: { quantity: string; unit: string; brand: string; name: string }[];
  steps: string[];
  notes: string;
};

const same = (a: string, b: string) => tokens(a).join(" ") === tokens(b).join(" ");
const line = (i: { quantity: string; unit: string; brand?: string; name: string; note?: string }) =>
  [i.quantity, i.unit, i.brand, i.name, i.note].filter(Boolean).join(" ");

export type Miss = { wanted: string; got: string; flagged: boolean };
export type Score = { right: number; total: number; misses: Miss[] };

/**
 * Compares a scanned recipe with what the card says: title, every ingredient line, every
 * word of the steps in order, and the notes. Each is right or wrong; nothing is "close".
 * A miss is "flagged" if the app would have asked the person to check that spot.
 */
export function scoreDraft(truth: Truth, draft: RecipeDraft, warnings: string[]): Score {
  const misses: Miss[] = [];
  let total = 0;
  const check = (wanted: string, got: string, flagged: boolean) => {
    total++;
    if (!same(wanted, got)) misses.push({ wanted, got, flagged });
  };
  check(truth.title, draft.title, false);
  truth.ingredients.forEach((want, n) => {
    const got = draft.ingredients[n];
    check(line(want), got ? line(got) : "(missing)", Boolean(got?.uncertain) || warnings.length > 0);
  });
  for (const extra of draft.ingredients.slice(truth.ingredients.length)) check("(nothing)", line(extra), Boolean(extra.uncertain));
  // The app may split a step in two, so compare the words, not where the breaks fall.
  check(truth.steps.join(" "), draft.steps.map((s) => s.text).join(" "), draft.steps.some((s) => s.uncertain));
  if (truth.notes) check(truth.notes, draft.notes, false);
  return { right: total - misses.length, total, misses };
}

/** For plain OCR, which only returns text: how many of the card's lines came out exactly right. */
export function scoreText(truth: Truth, text: string): Score {
  const read = text.split(/\r?\n/).map((l) => tokens(l).join(" "));
  const all = ` ${read.join(" ")} `;
  const wanted = [truth.title, ...truth.ingredients.map(line), ...truth.steps, truth.notes].filter(Boolean);
  const misses = wanted.filter((w) => !all.includes(` ${tokens(w).join(" ")} `)).map((w) => ({ wanted: w, got: "", flagged: false }));
  return { right: wanted.length - misses.length, total: wanted.length, misses };
}
