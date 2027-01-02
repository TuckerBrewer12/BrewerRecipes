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
