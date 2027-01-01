import { COOKING_UNITS, tokens } from "../src/lib/recipe/crosscheck";
import { emptyDraft, type RecipeDraft } from "../src/lib/models";

/**
 * What a handwritten card says. People write in paragraphs, so this lists phrases, not boxes.
 * "[raisens|raisins]" means either is right: the card's own spelling, a word nobody can read
 * for certain, or a short form written out. "[sifted|]" may be left out.
 */
export type Truth = {
  id: string;
  /** Exactly what is written, line by line. */
  card: string;
  title: string;
  ingredients: string[];
  steps: string[];
  /** Signatures and remarks. They may end up in any box. */
  anywhere: string[];
  /** Phrases where the photo cuts off the rest of the line. The app must ask about those, and a guess it asked about is fine. */
  cutOff?: string[];
};

const words = (text: string) => tokens(text).join(" ");
const line = (i: { quantity: string; unit: string; brand?: string; name: string; note?: string }) =>
  [i.quantity, i.unit, i.brand, i.name, i.note].filter(Boolean).join(" ");

/** "wording": every word and amount is there, only moved or reordered. "reading": something is wrong, lost or made up. */
export type Miss = { wanted: string; got: string; flagged: boolean; kind: "reading" | "wording" };
export type Score = { right: number; total: number; misses: Miss[] };

/** The words that are in one text and not the other. */
const changed = (a: string, b: string) => [...without(tokens(a), tokens(b)), ...without(tokens(b), tokens(a))];

/** A miss counts as flagged only if what the app marked covers every word that is wrong, not just because it marked something. */
function covered(wrong: string[], marks: string[]): boolean {
  const marked = new Set(marks.flatMap(tokens));
  return wrong.length > 0 && wrong.every((t) => marked.has(t));
}

const markedSteps = (draft: RecipeDraft) => draft.steps.filter((s) => s.uncertain).flatMap((s) => [s.text, s.uncertain!]);

/** Every accepted way to read a phrase: "1 cup [raisens|raisins]" → two. The first is the card's own. */
export function readings(phrase: string): string[] {
  const m = phrase.match(/\[([^\]]*)\]/);
  if (!m) return [phrase];
  return m[1].split("|").flatMap((choice) => readings(phrase.replace(m[0], () => choice)));
}

const JOINING = new Set(["a", "an", "the", "of", "and", "with"]);
const plain = (text: string) => tokens(text).filter((t) => !JOINING.has(t));
const bag = (text: string) => plain(text).sort().join(" ");
const isAmount = (t: string) => /^\d/.test(t) || COOKING_UNITS.has(t);
const inOrder = (text: string[], phrase: string[]) => ` ${text.join(" ")} `.includes(` ${phrase.join(" ")} `);

/** What is in one list and not the other, in order. */
function without(a: string[], b: string[]): string[] {
  const left = [...b];
  return a.filter((t) => {
    const at = left.indexOf(t);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

/** Whether words missing in one place are somewhere else. A lone amount never counts, because "2" or "cup" is always somewhere. */
function elsewhere(words: string[], texts: string[][]): boolean {
  if (words.length >= 3 && texts.some((t) => inOrder(t, words))) return true;
  return words.every((w) => !isAmount(w) && texts.some((t) => t.includes(w)));
}

/** Whether one place has every word of a phrase, in any order, with its amounts in the same order. */
function reordered(phrase: string[], text: string[]): boolean {
  if (without(phrase, text).length) return false;
  let at = -1;
  return phrase.filter(isAmount).every((t) => (at = text.indexOf(t, at + 1)) >= 0);
}

/**
 * Compares a scanned recipe with what the card says. Each line is right or wrong; nothing is "close". An ingredient must have every word of its line and no others,
 * a step's words must be there in order, and nothing may be made up. Which box a remark went in is not judged.
 * A miss is "flagged" if the app would have asked the person to check that spot.
 */
export function scoreDraft(truth: Truth, draft: RecipeDraft, warnings: string[]): Score {
  const misses: Miss[] = [];
  let total = 0;
  const check = (ok: boolean, wanted: string, got: string, flagged: () => boolean, onlyWording: () => boolean) => {
    total++;
    if (!ok) misses.push({ wanted, got, flagged: flagged(), kind: onlyWording() ? "wording" : "reading" });
  };
  const never = () => false;
  const has = (text: string, phrase: string) => readings(phrase).some((r) => inOrder(plain(text), plain(r)));

  const left = draft.ingredients.map((i) => ({ text: line(i), uncertain: i.uncertain, used: false }));
  const steps = draft.steps.map((s) => s.text).join(" ");
  const sections = [...draft.ingredients, ...draft.steps].map((x) => x.section ?? "");
  const all = [draft.title, draft.ownerName, draft.source, draft.makes, draft.prepTime, draft.cookTime, ...sections, draft.notes, ...left.map((i) => i.text), steps];
  const cardWords = [truth.card, truth.title, ...truth.ingredients, ...truth.steps, ...truth.anywhere].flatMap(readings).map(plain);
  const onCard = new Set(cardWords.flat());

  // Words may also have moved within a few steps, or to another box.
  const places = [...all.slice(0, -1), ...draft.steps.map((_, n) => draft.steps.slice(n, n + 3).map((s) => s.text).join(" "))].map(plain);
  const movedPhrase = (phrase: string) => readings(phrase).some((r) => places.some((p) => reordered(plain(r), p)));
  const movedWords = (phrase: string, got: string) => {
    const others = all.filter((text) => text !== got).map(plain);
    return readings(phrase).some((r) => elsewhere(without(plain(r), plain(got)), others) && elsewhere(without(plain(got), plain(r)), cardWords));
  };

  check(
    readings(truth.title).some((r) => bag(r) === bag(draft.title)),
    readings(truth.title)[0],
    draft.title,
    () => covered(changed(readings(truth.title)[0], draft.title), warnings),
    () => movedWords(truth.title, draft.title),
  );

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
    const got = near?.text ?? "";
    check(false, want, got, () => Boolean(near?.uncertain) || covered(changed(want, got), warnings), () => got !== "" && movedWords(phrase, got));
  }

  for (const phrase of truth.steps) {
    const flagged = () => {
      const missing = plain(readings(phrase)[0]).filter((t) => !plain(steps).includes(t));
      return covered(missing, [...warnings, ...markedSteps(draft)]);
    };
    check(has(steps, phrase), readings(phrase)[0], "", flagged, () => movedPhrase(phrase));
  }
  for (const phrase of truth.anywhere) {
    const flagged = () => covered(plain(readings(phrase)[0]), warnings);
    check(all.some((text) => has(text, phrase)), readings(phrase)[0], "", flagged, () => movedPhrase(phrase));
  }

  const asked = [...warnings, ...markedSteps(draft)];
  const cutOff = truth.cutOff ?? [];
  for (const phrase of cutOff) {
    check(asked.some((text) => has(text, phrase)), `a question about what follows “${phrase}”`, "", never, never);
  }

  // An ingredient mentioned only in the method is fine to list. One that isn't on the card is not.
  const invented = (text: string) => plain(text).some((t) => !onCard.has(t));
  for (const i of left) if (!i.used && invented(i.text)) check(false, "", i.text, () => Boolean(i.uncertain), never);
  for (const s of draft.steps) {
    const askedGuess = Boolean(s.uncertain) && cutOff.some((phrase) => has(s.text, phrase));
    if (!askedGuess && invented(s.text)) check(false, "", s.text, () => Boolean(s.uncertain), never);
  }
  return { right: total - misses.length, total, misses };
}

/** What a scan that got everything right would give. Each answer key must score 100% against it. */
export function perfectDraft(t: Truth): RecipeDraft {
  return {
    ...emptyDraft(),
    title: readings(t.title)[0],
    ingredients: t.ingredients.map((i, n) => ({ key: String(n), quantity: "", unit: "", name: readings(i)[0], note: "" })),
    steps: t.steps.map((s, n) => ({ key: `s${n}`, text: readings(s)[0], uses: [], uncertain: t.cutOff?.includes(s) ? "The photo cuts off the rest." : null })),
    notes: t.anywhere.map((a) => readings(a)[0]).join(". "),
  };
}

/** For plain OCR, which only returns text: how many of the card's lines came out exactly right. */
export function scoreText(truth: Truth, text: string): Score {
  const all = ` ${words(text)} `;
  const wanted = truth.card.split("\n").filter((w) => words(w));
  const misses = wanted.filter((w) => !all.includes(` ${words(w)} `)).map((w) => ({ wanted: w, got: "", flagged: false, kind: "reading" as const }));
  return { right: wanted.length - misses.length, total: wanted.length, misses };
}
