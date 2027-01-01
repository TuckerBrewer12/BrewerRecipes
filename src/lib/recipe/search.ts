import type { RecipeDraft } from "../models";

/** Everything about a recipe worth finding it by, besides the title. */
export function buildSearchText(d: RecipeDraft): string {
  return [
    d.ownerName,
    d.category,
    ...d.tags,
    ...d.ingredients.flatMap((i) => [i.brand ?? "", i.name, i.note]),
    d.source,
    d.notes,
    ...d.steps.map((s) => s.text),
  ]
    .map((t) => t.trim())
    .filter(Boolean)
    .join(" ");
}

// Words that mean the same thing in a kitchen. Each line is one family; add to it freely.
// Mostly US ↔ Irish/British names, old-card names, and how people describe a dish.
const SAME: string[][] = [
  ["scallion", "green onion", "spring onion"],
  ["cilantro", "coriander"],
  ["eggplant", "aubergine"],
  ["zucchini", "courgette"],
  ["arugula", "rocket"],
  ["ground beef", "hamburger", "hamburger meat", "minced beef", "beef mince", "mince"],
  ["shrimp", "prawn"],
  ["garbanzo bean", "chickpea"],
  ["confectioners sugar", "powdered sugar", "icing sugar"],
  ["cornstarch", "cornflour"],
  ["baking soda", "bicarbonate of soda", "bread soda"],
  ["heavy cream", "whipping cream", "double cream"],
  ["all purpose flour", "plain flour"],
  ["molasses", "treacle"],
  ["oleo", "margarine"],
  ["crisco", "shortening"],
  ["cookie", "biscuit"],
  ["fries", "chips"],
  ["soda", "pop", "coke", "cola"],
  ["bell pepper", "capsicum"],
  ["beet", "beetroot"],
  ["pasta", "noodle", "spaghetti", "macaroni"],
  ["grandma", "granny", "grandmother", "nana", "mamaw"],
  ["grandpa", "grandfather", "papaw"],
  ["stew", "casserole", "hotdish"],
];

// One way only: "sweet" should find desserts, but "cake" should not find every dessert.
const HINTS: Record<string, string[]> = {
  sweet: ["dessert", "sugar"],
  sweets: ["dessert"],
  treat: ["dessert"],
  pudding: ["dessert"],
  dinner: ["main"],
  supper: ["main"],
  entree: ["main"],
  brunch: ["breakfast"],
  christmas: ["holiday"],
  thanksgiving: ["holiday"],
  easter: ["holiday"],
  chocolatey: ["chocolate", "cocoa"],
  chocolate: ["cocoa"],
  cheesy: ["cheese"],
  meat: ["beef", "pork", "chicken", "ham", "sausage", "turkey"],
  coffee: ["espresso"],
  drinks: ["drink"],
};

const FILLER = new Set(
  "a an and any for from i in is it make makes me my of on or our recipe recipes some something that the thing to with want what we how do your".split(" "),
);

// Only used to look words up, so "cookie", "cookies" and "cooky" just have to come out the same.
const singular = (w: string) => {
  if (w.length > 5 && /ies?$/.test(w)) return w.replace(/ies?$/, "y");
  return w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
};

const LOOKUP = new Map<string, string[]>();
for (const family of SAME) for (const word of family) LOOKUP.set(word.split(" ").map(singular).join(" "), family);
const LONGEST = Math.max(...[...LOOKUP.keys()].map((k) => k.split(" ").length));

/**
 * Turns what someone typed into one group per idea, each group being the word plus its synonyms.
 * "scallion soup" → [["scallion", "green onion", "spring onion"], ["soup"]]
 */
export function searchGroups(q: string): string[][] {
  const words = q
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    // Hyphens and apostrophes split words, as they do in the database: "pot-roast" is "pot roast".
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 12);
  const groups: string[][] = [];
  for (let i = 0; i < words.length; ) {
    let used = 0;
    for (let n = Math.min(LONGEST, words.length - i); n > 0; n--) {
      const phrase = words.slice(i, i + n);
      const family = LOOKUP.get(phrase.map(singular).join(" "));
      if (family) {
        groups.push([...new Set([phrase.join(" "), ...family])]);
        used = n;
        break;
      }
    }
    if (!used) {
      const w = words[i];
      if (!FILLER.has(w)) groups.push([w, ...(HINTS[w] ?? [])]);
      used = 1;
    }
    i += used;
  }
  return groups;
}
