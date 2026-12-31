import { tokens } from "../src/lib/recipe/crosscheck";
import type { RecipeDraft } from "../src/lib/models";

/** A card we drew ourselves, so we know exactly which box each word belongs in. */
export type Truth = {
  id: string;
  title: string;
  ingredients: { quantity: string; unit: string; brand: string; name: string }[];
  steps: string[];
  notes: string;
};

/**
 * A real handwritten card. People write in paragraphs, so this lists phrases, not boxes.
 * "[raisens|raisins]" means either is right: the card's own spelling, a word nobody can read
 * for certain, or a short form written out. "[sifted|]" may be left out.
 */
export type RealTruth = {
  id: string;
  /** Exactly what is written, line by line. */
  card: string;
  title: string;
  ingredients: string[];
  steps: string[];
  /** Signatures and remarks. They may end up in any box. */
  anywhere: string[];
};

const words = (text: string) => tokens(text).join(" ");
const line = (i: { quantity: string; unit: string; brand?: string; name: string; note?: string }) =>
  [i.quantity, i.unit, i.brand, i.name, i.note].filter(Boolean).join(" ");

export type Miss = { wanted: string; got: string; flagged: boolean };
export type Score = { right: number; total: number; misses: Miss[] };

/** The words that are in one text and not the other. */
function changed(a: string, b: string): string[] {
  const left = tokens(b);
  const only = tokens(a).filter((t) => {
    const at = left.indexOf(t);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return [...only, ...left];
}

/** A miss counts as flagged only if what the app marked covers every word that is wrong, not just because it marked something. */
function covered(wrong: string[], marks: string[]): boolean {
  const marked = new Set(marks.flatMap(tokens));
  return wrong.length > 0 && wrong.every((t) => marked.has(t));
}

const markedSteps = (draft: RecipeDraft) => draft.steps.filter((s) => s.uncertain).flatMap((s) => [s.text, s.uncertain!]);

/**
 * Compares a scanned recipe with what the card says: title, every ingredient line, every
 * word of the steps in order, and the notes. Each is right or wrong; nothing is "close".
 * A miss is "flagged" if the app would have asked the person to check that spot.
 */
export function scoreDraft(truth: Truth, draft: RecipeDraft, warnings: string[]): Score {
  const misses: Miss[] = [];
  let total = 0;
  const check = (wanted: string, got: string, marks: string[], lineMarked = false) => {
    total++;
    if (words(wanted) !== words(got)) misses.push({ wanted, got, flagged: lineMarked || covered(changed(wanted, got), marks) });
  };
  check(truth.title, draft.title, warnings);
  truth.ingredients.forEach((want, n) => {
    const got = draft.ingredients[n];
    check(line(want), got ? line(got) : "", warnings, Boolean(got?.uncertain));
  });
  for (const extra of draft.ingredients.slice(truth.ingredients.length)) check("", line(extra), warnings, Boolean(extra.uncertain));
  // The app may split a step in two, so compare the words, not where the breaks fall.
  check(truth.steps.join(" "), draft.steps.map((s) => s.text).join(" "), [...warnings, ...markedSteps(draft)]);
  if (truth.notes) check(truth.notes, draft.notes, warnings);
  return { right: total - misses.length, total, misses };
}

/** Every accepted way to read a phrase: "1 cup [raisens|raisins]" → two. The first is the card's own. */
export function readings(phrase: string): string[] {
  const m = phrase.match(/\[([^\]]*)\]/);
  if (!m) return [phrase];
  return m[1].split("|").flatMap((choice) => readings(phrase.replace(m[0], () => choice)));
}

const JOINING = new Set(["a", "an", "the", "of", "and", "with"]);
const plain = (text: string) => tokens(text).filter((t) => !JOINING.has(t));
const bag = (text: string) => plain(text).sort().join(" ");

/**
 * The same all-or-nothing scoring for a real card. An ingredient must have every word of its line and no others,
 * a step's words must be there in order, and nothing may be made up. Which box a remark went in is not judged.
 */
export function scoreRealCard(truth: RealTruth, draft: RecipeDraft, warnings: string[]): Score {
  const misses: Miss[] = [];
  let total = 0;
  const check = (ok: boolean, wanted: string, got: string, flagged: () => boolean) => {
    total++;
    if (!ok) misses.push({ wanted, got, flagged: flagged() });
  };
  const has = (text: string, phrase: string) =>
    readings(phrase).some((r) => ` ${plain(text).join(" ")} `.includes(` ${plain(r).join(" ")} `));

  check(readings(truth.title).some((r) => bag(r) === bag(draft.title)), truth.title, draft.title, () =>
    covered(changed(readings(truth.title)[0], draft.title), warnings),
  );

  const left = draft.ingredients.map((i) => ({ text: line(i), uncertain: i.uncertain, used: false }));
  const unfound = truth.ingredients.filter((phrase) => {
    const want = readings(phrase).map(bag);
    // "Hot water with 1/2 teaspoon soda" is one line on the card and may fairly become two or three.
    for (let size = 1; size <= 3; size++) {
      for (let at = 0; at + size <= left.length; at++) {
        const run = left.slice(at, at + size);
        if (run.some((i) => i.used) || !want.includes(bag(run.map((i) => i.text).join(" ")))) continue;
        for (const i of run) i.used = true;
        total++;
        return false;
      }
    }
    return true;
  });
  for (const phrase of unfound) {
    const want = readings(phrase)[0];
    const shared = (text: string) => plain(want).filter((t) => plain(text).includes(t)).length;
    const near = left.filter((i) => !i.used && shared(i.text) > 0).sort((a, b) => shared(b.text) - shared(a.text))[0];
    if (near) near.used = true;
    check(false, want, near?.text ?? "", () => Boolean(near?.uncertain) || covered(changed(want, near?.text ?? ""), warnings));
  }

  const steps = draft.steps.map((s) => s.text).join(" ");
  for (const phrase of truth.steps) {
    check(has(steps, phrase), readings(phrase)[0], "", () => {
      const missing = plain(readings(phrase)[0]).filter((t) => !plain(steps).includes(t));
      return covered(missing, [...warnings, ...markedSteps(draft)]);
    });
  }

  const sections = [...draft.ingredients, ...draft.steps].map((x) => x.section ?? "");
  const all = [draft.title, draft.ownerName, draft.source, draft.makes, draft.prepTime, draft.cookTime, ...sections, draft.notes, ...left.map((i) => i.text), steps];
  for (const phrase of truth.anywhere) {
    check(all.some((text) => has(text, phrase)), readings(phrase)[0], "", () => covered(plain(readings(phrase)[0]), warnings));
  }

  // An ingredient mentioned only in the method is fine to list. One that isn't on the card is not.
  const onCard = new Set([truth.card, truth.title, ...truth.ingredients, ...truth.steps, ...truth.anywhere].flatMap(readings).flatMap(plain));
  const invented = (text: string) => plain(text).some((t) => !onCard.has(t));
  for (const i of left) if (!i.used && invented(i.text)) check(false, "", i.text, () => Boolean(i.uncertain));
  for (const s of draft.steps) if (invented(s.text)) check(false, "", s.text, () => Boolean(s.uncertain));
  return { right: total - misses.length, total, misses };
}

/** For plain OCR, which only returns text: how many of the card's lines came out exactly right. */
export function scoreText(truth: Truth | RealTruth, text: string): Score {
  const all = ` ${words(text)} `;
  const wanted =
    "card" in truth
      ? truth.card.split("\n")
      : [truth.title, ...truth.ingredients.map(line), ...truth.steps, truth.notes].filter(Boolean);
  const misses = wanted
    .filter((w) => !readings(w).some((r) => all.includes(` ${words(r)} `)))
    .map((w) => ({ wanted: w, got: "", flagged: false }));
  return { right: wanted.length - misses.length, total: wanted.length, misses };
}
