import type { RecipeDraft } from "./draft";

// Two models read the same photo separately. This compares them in plain code,
// so a mistake has to be made twice, the same way, to get past without a flag.

const FRACTIONS: Record<string, string> = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅕": "1/5", "⅙": "1/6",
};

const UNIT_NAMES: [string, string[]][] = [
  ["tsp", ["tsp", "tsps", "teaspoon", "teaspoons"]],
  ["tbsp", ["tbsp", "tbsps", "tbs", "tblsp", "tablespoon", "tablespoons"]],
  ["cup", ["cup", "cups", "c"]],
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
const COOKING_UNITS = new Set(["tsp", "tbsp", "cup", "oz", "lb", "qt", "pt", "g", "ml", "pkg", "can", "stick", "clove"]);

/** Lowercase words with amounts and units written one standard way. */
export function tokens(text: string): string[] {
  return text
    .replace(/(\d)?\s*([¼½¾⅓⅔⅛⅜⅝⅞⅕⅙])/g, (_, d, f) => `${d ? d + " " : ""}${FRACTIONS[f]}`)
    .replace(/[⁄∕]/g, "/")
    .replace(/[’‘]/g, "'")
    // On old cards a lone "T" is a tablespoon and "t" a teaspoon. Settle that before lowercasing.
    .replace(/(\d)\s*T\b\.?/g, "$1 tbsp")
    .replace(/(\d)\s*t\b\.?/g, "$1 tsp")
    .toLowerCase()
    .replace(/(\d)\s*[-–—]\s*(\d)/g, "$1 to $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9/.' ]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.'/]+|[.'/]+$/g, ""))
    .filter(Boolean)
    .map((t) => UNITS.get(t) ?? t);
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

export type CrossCheck = { draft: RecipeDraft; warnings: string[] };

/** Flags anything in the draft that the second reading does not back up. */
export function crossCheck(draft: RecipeDraft, secondReading: string): CrossCheck {
  const lines = secondReading
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => ({ raw, tokens: tokens(withoutListNumber(raw)), used: false }));
  const everything = lines.flatMap((l) => l.tokens);

  const ingredients = draft.ingredients.map((ing) => {
    const mine = tokens([ing.quantity, ing.unit, ing.brand, ing.name, ing.note].filter(Boolean).join(" "));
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
    if (!sameAmount || overlap(name, best.tokens) < 1) return flag(`a second reading saw “${best.raw}”`);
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
    if (tokens(value).some((t) => !everything.includes(t))) warnings.push(`A second reading didn’t see the ${label} “${value}”`);
  }

  // Anything only the second reading saw: an ingredient line, or a number such as an oven temperature.
  const elsewhere = [draft.title, draft.makes, draft.prepTime, draft.cookTime, draft.source, draft.notes, ...draft.steps.map((s) => s.text)].join(" \n ");
  const draftWords = new Set([...tokens(elsewhere), ...draft.ingredients.flatMap((i) => tokens(`${i.brand ?? ""} ${i.name} ${i.note}`))]);
  const numbersLeft = numbersIn(tokens(elsewhere));
  for (const line of lines.filter((l) => !l.used)) {
    const unseen = numbersIn(line.tokens).filter((n) => {
      const at = numbersLeft.indexOf(n);
      if (at >= 0) numbersLeft.splice(at, 1);
      return at < 0;
    });
    const ingredientLeftOut =
      isNumber(line.tokens[0] ?? "") && unitsIn(line.tokens).length > 0 && wordsIn(line.tokens).some((w) => !draftWords.has(w));
    if (unseen.length || ingredientLeftOut) warnings.push(`A second reading saw something that isn’t here: “${line.raw}”`);
  }

  return { draft: { ...draft, ingredients, steps }, warnings };
}

export function needsALook(draft: RecipeDraft, warnings: string[]): number {
  return warnings.length + draft.ingredients.filter((i) => i.uncertain).length + draft.steps.filter((s) => s.uncertain).length;
}
