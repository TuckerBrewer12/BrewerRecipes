import type { RecipeDraft } from "../models";

// Two models read the same photo separately. This compares them in plain code,
// so a mistake has to be made twice, the same way, to get past without a flag.

const FRACTIONS: Record<string, string> = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅕": "1/5", "⅙": "1/6",
};

const UNIT_NAMES: [string, string[]][] = [
  ["tsp", ["tsp", "tsps", "teasp", "teaspoon", "teaspoons", "teaspoonful", "teaspoonfuls"]],
  ["tbsp", ["tbsp", "tbsps", "tablesp", "tbs", "tblsp", "tablespoon", "tablespoons", "tablespoonful", "tablespoonfuls"]],
  ["cup", ["cup", "cups", "c", "cupful", "cupfuls"]],
  ["oz", ["oz", "ozs", "ounce", "ounces"]],
  ["lb", ["lb", "lbs", "pound", "pounds"]],
  ["qt", ["qt", "qts", "quart", "quarts"]],
  ["pt", ["pt", "pts", "pint", "pints"]],
  ["g", ["g", "gram", "grams"]],
  ["ml", ["ml", "milliliter", "milliliters"]],
  ["pkg", ["pkg", "pkgs", "package", "packages"]],
  ["can", ["can", "cans"]],
  ["stick", ["stick", "sticks"]],
  ["clove", ["clove", "cloves"]],
  ["min", ["min", "mins", "minute", "minutes"]],
  ["hr", ["hr", "hrs", "hour", "hours"]],
];
const UNITS = new Map(UNIT_NAMES.flatMap(([to, names]) => names.map((n) => [n, to] as const)));
export const COOKING_UNITS = new Set(["tsp", "tbsp", "cup", "oz", "lb", "qt", "pt", "g", "ml", "pkg", "can", "stick", "clove"]);

const NUMBER_WORDS = new Map("one two three four five six seven eight nine ten eleven twelve".split(" ").map((w, i) => [w, String(i + 1)]));
/** "two (2) cups" is one amount written twice. */
const WRITTEN_TWICE = new RegExp(`\\b(${[...NUMBER_WORDS.keys()].join("|")})\\s*\\(\\s*(\\d+)\\s*\\)`, "g");

/** Lowercase words with amounts and units written one standard way. */
export function tokens(text: string): string[] {
  return text
    .replace(/(\d)?\s*([¼½¾⅓⅔⅛⅜⅝⅞⅕⅙])/g, (_, d, f) => `${d ? d + " " : ""}${FRACTIONS[f]}`)
    .replace(/[⁄∕]/g, "/")
    .replace(/[’‘]/g, "'")
    // On old cards a lone "T" is a tablespoon and "t" a teaspoon. Settle that before lowercasing.
    .replace(/(\d)\s*T\b\.?/g, "$1 tbsp")
    .replace(/(\d)\s*t\b\.?/g, "$1 tsp")
    // "1/4 #" is a quarter pound. "#10 can" is not.
    .replace(/(\d)\s*#(?!\d)/g, "$1 lb ")
    .toLowerCase()
    .replace(WRITTEN_TWICE, (both, word, n) => (NUMBER_WORDS.get(word) === n ? n : both))
    .replace(/\b(tea|table)[\s-]+(?=spoon)/g, "$1")
    .replace(/(\d)\s*[-–—]\s*(\d)/g, "$1 to $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9/.' ]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.'/]+|[.'/]+$/g, ""))
    .filter(Boolean)
    .map((t) => UNITS.get(t) ?? NUMBER_WORDS.get(t) ?? t);
}

const isNumber = (t: string) => /^\d/.test(t);
const numbersIn = (ts: string[]) => ts.filter(isNumber);
const unitsIn = (ts: string[]) => ts.filter((t) => COOKING_UNITS.has(t));
const wordsIn = (ts: string[]) => ts.filter((t) => !isNumber(t) && !UNITS.has(t) && t.length > 1);
const bag = (ts: string[]) => [...ts].sort().join(" ");

function overlap(a: string[], b: string[]) {
  if (a.length === 0) return 0;
  const pool = new Set(b);
  return a.filter((t) => pool.has(t)).length / a.length;
}

/** "3. Bake" is step three, not an amount. "3. cups" would be. */
const withoutListNumber = (raw: string) => raw.replace(/^\(?\d{1,2}[.)]\s+(?=[A-Z][a-z])/, "");

const DITTO = `(?:["“”″〃]|''|,,)`;

/** Cards write "1 cup flour" and then ‘1 " sugar’. Puts the word back that each ditto mark stands for. */
function fillDittos(raws: string[]): string[] {
  let unit = "";
  return raws.map((raw) => {
    const filled = raw
      .replace(new RegExp(`\\b(tea|table)\\s*${DITTO}`, "i"), "$1spoon")
      .replace(new RegExp(`([\\d/¼½¾⅓⅔⅛⅜⅝⅞⅕⅙⁄]+)(?:\\s*${DITTO})+(?=\\s)`), `$1 ${unit}`);
    unit = unitsIn(tokens(filled))[0] ?? unit;
    return filled;
  });
}

const FILLER = new Set("a an and the of to in into on for with it is or then until your from at by".split(" "));
const contentWords = (ts: string[]) => wordsIn(ts).filter((t) => !FILLER.has(t));
const JOINING = new Set(["a", "an", "the", "of", "and", "with"]);
const pairs = (ts: string[]) => ts.slice(1).map((t, n) => `${ts[n]} ${t}`);

export type CrossCheck = { draft: RecipeDraft; warnings: string[] };

/** Flags anything in the draft that the second reading does not back up. */
export function crossCheck(draft: RecipeDraft, secondReading: string): CrossCheck {
  const raws = secondReading
    .replace(/([a-z])-[ \t]*\r?\n\s*(?=[a-z])/g, "$1") // a word split over two lines
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter(Boolean);
  const lines = fillDittos(raws.map(withoutListNumber)).map((text) => ({ text, tokens: tokens(text), used: false, flagged: false }));
  const everything = lines.flatMap((l) => l.tokens);

  // On cards written as a paragraph an ingredient can start on one line and end on the next,
  // so first look for its words, in order, anywhere on the card.
  const running = lines.flatMap((line) => line.tokens.filter((t) => !JOINING.has(t)).map((t) => ({ t, line, taken: false })));
  const findWhole = (mine: string[]) => {
    const want = mine.filter((t) => !JOINING.has(t));
    if (want.length === 0) return false;
    for (let at = 0; at + want.length <= running.length; at++) {
      const run = running.slice(at, at + want.length);
      if (!run.every((r, n) => !r.taken && r.t === want[n])) continue;
      // "1/2 cup" sits inside "1 1/2 cups", but it is not the same amount.
      const before = running[at - 1];
      if (isNumber(want[0]) && before && before.line === run[0].line && isNumber(before.t)) continue;
      // A line with no amount must not hide the amount in front of it.
      if (!isNumber(want[0]) && before && before.line === run[0].line && (isNumber(before.t) || COOKING_UNITS.has(before.t))) continue;
      for (const r of run) r.taken = r.line.used = true;
      return true;
    }
    return false;
  };

  const ingredients = draft.ingredients.map((ing) => {
    const mine = tokens([ing.quantity, ing.unit, ing.brand, ing.name, ing.note].filter(Boolean).join(" "));
    if (findWhole(mine)) return ing;
    const name = wordsIn(tokens([ing.brand, ing.name].filter(Boolean).join(" ")));
    const amount = [...numbersIn(tokens(ing.quantity + " " + ing.unit)), ...unitsIn(tokens(ing.quantity + " " + ing.unit))];
    let best: (typeof lines)[number] | null = null;
    let bestScore = 0;
    for (const line of lines) {
      const score = overlap(name, line.tokens) + 0.5 * overlap(amount, line.tokens) - (line.used ? 0.4 : 0);
      if (score > bestScore) [best, bestScore] = [line, score];
    }
    const flag = (why: string) => ({ ...ing, uncertain: ing.uncertain || why });
    if (!best || overlap(name, best.tokens) < 0.5) return flag("a second reading didn’t find this line");
    best.used = true;
    const sameAmount =
      amount.every((t) => best.tokens.includes(t)) &&
      // The whole line's numbers must agree too, so a dropped "1" in "1 1/2" is caught.
      bag(numbersIn(mine)) === bag(numbersIn(best.tokens)) &&
      bag(unitsIn(mine)) === bag(unitsIn(best.tokens));
    if (!sameAmount || overlap(name, best.tokens) < 1) {
      best.flagged = true;
      return flag(`a second reading saw “${best.text}”`);
    }
    const madeUp = contentWords(tokens(ing.note)).filter((t) => !everything.includes(t));
    if (madeUp.length) return flag(`a second reading didn’t see “${madeUp.join(" ")}”`);
    return ing;
  });

  const steps = draft.steps.map((step) => {
    const missing = numbersIn(tokens(step.text)).filter((n) => !everything.includes(n));
    if (missing.length) return { ...step, uncertain: step.uncertain || `a second reading didn’t see ${missing.join(", ")}` };
    if (overlap(wordsIn(tokens(step.text)), everything) < 0.6) {
      return { ...step, uncertain: step.uncertain || "a second reading worded this differently" };
    }
    return step;
  });

  const warnings: string[] = [];

  // The title, yield and times have no line of their own in the draft to mark, so they become warnings.
  const details = [["title", draft.title], ["yield", draft.makes], ["prep time", draft.prepTime], ["cook time", draft.cookTime]] as const;
  for (const [label, value] of details) {
    if (!tokens(value).some((t) => !everything.includes(t))) continue;
    warnings.push(`A second reading didn’t see the ${label} “${value}”`);
    // The line it came from is covered by this warning, so it doesn't need another.
    for (const line of lines) if (overlap(contentWords(line.tokens), tokens(value)) >= 0.5) line.flagged = true;
  }

  // Anything only the second reading saw: an ingredient line, a number such as an oven temperature,
  // or words such as "Salt to taste".
  const elsewhere = [draft.title, draft.makes, draft.prepTime, draft.cookTime, draft.source, draft.notes, ...draft.steps.map((s) => s.text)].join(" \n ");
  const inOrder = [
    ...draft.ingredients.map((i) => `${i.section ?? ""} ${i.quantity} ${i.unit} ${i.brand ?? ""} ${i.name} ${i.note}`),
    ...draft.steps.map((s) => `${s.section ?? ""} ${s.text}`),
    [draft.title, draft.ownerName, draft.makes, draft.prepTime, draft.cookTime, draft.source, draft.notes].join(" "),
  ].flatMap((t) => contentWords(tokens(t)));
  const draftWords = new Set(inOrder);
  const draftPairs = new Set(pairs(inOrder));
  const take = (from: string[], n: string) => {
    const at = from.indexOf(n);
    if (at >= 0) from.splice(at, 1);
    return at >= 0;
  };
  const numbersLeft = numbersIn(tokens(elsewhere));
  const amountsLeft = draft.ingredients.flatMap((i) => numbersIn(tokens(`${i.quantity} ${i.unit} ${i.name} ${i.note}`)));
  // "1 cup sugar" is lost if the only sugar left is "2 cups brown sugar", though every word is still there.
  const rows = draft.ingredients.map((i) => tokens(`${i.quantity} ${i.unit} ${i.brand ?? ""} ${i.name} ${i.note}`));
  const method = ` ${tokens(elsewhere).filter((t) => !JOINING.has(t)).join(" ")} `;
  const lostAmounts = new Set(
    running.flatMap(({ t, line }, n) => {
      const amount = [t, running[n + 1]?.t, running[n + 2]?.t];
      if (!isNumber(t) || !COOKING_UNITS.has(amount[1]) || !amount[2] || isNumber(amount[2])) return [];
      return rows.some((row) => amount.every((a) => row.includes(a))) || method.includes(` ${amount.join(" ")} `) ? [] : [line];
    }),
  );
  for (const line of lines.filter((l) => !l.flagged).sort((a, b) => Number(b.used) - Number(a.used))) {
    const words = contentWords(line.tokens);
    const lostWord = words.some((w) => !draftWords.has(w));
    const unseen = numbersIn(line.tokens).filter((n) => !(line.used && take(amountsLeft, n)) && !take(numbersLeft, n));
    // "Add salt" can be lost even when both words are used elsewhere, so look at which words sit together too.
    const together = pairs(words);
    const scattered = !line.used && together.length > 0 && together.filter((p) => draftPairs.has(p)).length * 2 < together.length;
    if (unseen.length || lostWord || scattered || lostAmounts.has(line)) warnings.push(`A second reading saw something that isn’t here: “${line.text}”`);
  }

  return { draft: { ...draft, ingredients, steps }, warnings };
}

export function needsALook(draft: RecipeDraft, warnings: string[]): number {
  return warnings.length + draft.ingredients.filter((i) => i.uncertain).length + draft.steps.filter((s) => s.uncertain).length;
}
