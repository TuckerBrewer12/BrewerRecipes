import { describe, expect, it } from "vitest";

import type { Truth } from "../../../eval/score";
import truth from "../../../eval/truth.json";
import { crossCheck, needsALook, tokens } from "./crosscheck";
import { emptyDraft, type RecipeDraft } from "../models";

const CARD = `Aunt Ruth's Biscuits
2 cups White Lily flour
1 1/2 tsp salt
1 T sugar
3/4 c. buttermilk
Bake at 450 for 12 minutes.`;

function draft(): RecipeDraft {
  const ing = (quantity: string, unit: string, name: string, brand = "") => ({ key: name, quantity, unit, name, brand, note: "" });
  return {
    ...emptyDraft(),
    title: "Aunt Ruth's Biscuits",
    ingredients: [
      ing("2", "cups", "flour", "White Lily"),
      ing("1 1/2", "tsp", "salt"),
      ing("1", "T", "sugar"),
      ing("3/4", "cup", "buttermilk"),
    ],
    steps: [{ key: "s", text: "Bake at 450 for 12 minutes.", uses: [] }],
  };
}
const change = (n: number, patch: object) => {
  const d = draft();
  d.ingredients[n] = { ...d.ingredients[n], ...patch };
  return d;
};
const flags = (d: RecipeDraft, second = CARD) => {
  const r = crossCheck(d, second);
  return needsALook(r.draft, r.warnings);
};

describe("tokens", () => {
  it("writes amounts and units one way", () => {
    expect(tokens("1½ Tablespoons")).toEqual(tokens("1 1/2 tbsp."));
    expect(tokens("2 T")).toEqual(["2", "tbsp"]);
    expect(tokens("2 t.")).toEqual(["2", "tsp"]);
    expect(tokens("2–3 c.")).toEqual(tokens("2-3 cups"));
  });
});

describe("crossCheck", () => {
  it("stays quiet when both readings agree", () => expect(flags(draft())).toBe(0));
  it("catches a wrong amount", () => expect(flags(change(0, { quantity: "3" }))).toBe(1));
  it("catches a dropped whole number", () => expect(flags(change(1, { quantity: "1/2" }))).toBe(1));
  it("catches a teaspoon read as a tablespoon", () => expect(flags(change(2, { unit: "t" }))).toBe(1));
  it("catches a wrong ingredient", () => expect(flags(change(3, { name: "butter" }))).toBeGreaterThan(0));
  it("catches a wrong brand", () => expect(flags(change(0, { brand: "White Lake" }))).toBe(1));
  it("catches a wrong oven temperature", () => {
    const d = draft();
    d.steps[0].text = "Bake at 350 for 12 minutes.";
    expect(flags(d)).toBeGreaterThan(0);
  });
  it("catches a line left out", () => {
    const d = draft();
    d.ingredients.pop();
    expect(crossCheck(d, CARD).warnings).toHaveLength(1);
  });
  it("catches a line that was made up", () => {
    const d = draft();
    d.ingredients.push({ key: "x", quantity: "1", unit: "cup", name: "raisins", note: "" });
    expect(flags(d)).toBe(1);
  });
  it("catches an oven temperature only the second reading saw", () => {
    const d = draft();
    d.steps = [{ key: "s", text: "Bake for 12 minutes.", uses: [] }];
    expect(crossCheck(d, CARD).warnings).toEqual([expect.stringContaining("Bake at 450")]);
  });
  it("catches a whole step left out", () => {
    const d = draft();
    d.steps = [];
    expect(flags(d)).toBeGreaterThan(0);
  });
  it.each([
    ["title", { title: "Aunt Rita's Biscuits" }],
    ["yield", { makes: "Serves 6" }],
    ["prep time", { prepTime: "15 min" }],
    ["cook time", { cookTime: "1 hour" }],
  ])("catches a wrong %s", (label, patch) => {
    expect(crossCheck({ ...draft(), ...patch }, CARD).warnings).toEqual([expect.stringContaining(label)]);
  });
  it.each(["Bake until golden brown.", "Salt to taste", "Sift flour, sugar."])("catches “%s” when only the second reading saw it", (lost) => {
    expect(crossCheck(draft(), `${CARD}\n${lost}`).warnings).toEqual([expect.stringContaining(lost)]);
  });
  it("catches a word dropped from an ingredient line", () => {
    expect(flags(draft(), CARD.replace("buttermilk", "cold buttermilk"))).toBe(1);
  });
  it("catches a made-up note", () => {
    expect(flags(change(3, { note: "softened" }))).toBe(1);
  });
  it("catches a wrong amount written as a word", () => {
    expect(flags(change(0, { quantity: "Two" }))).toBe(0);
    expect(flags(change(0, { quantity: "Three" }))).toBe(1);
  });
  it("reads ditto marks as the unit above", () => {
    const card = CARD.replace("1 T sugar", '1 " sugar').replace("1 1/2 tsp salt", '1 1/2 " " salt');
    const d = draft();
    d.ingredients[1].unit = "cups";
    d.ingredients[2].unit = "cup";
    expect(flags(d, card)).toBe(0);
    d.ingredients[2].unit = "T";
    expect(flags(d, card)).toBe(1);
  });
  it("catches a lost pound sign", () => {
    expect(flags(change(2, { unit: "lb" }), CARD.replace("1 T sugar", "1 # sugar"))).toBe(0);
    expect(flags(change(2, { unit: "" }), CARD.replace("1 T sugar", "1 # sugar"))).toBe(1);
  });
  describe("a card written as a paragraph", () => {
    const card = "Frappe\nOne quart of peeled\napricots. Same of cold\nwater. One pint of\nsugar. Crush fruit and freeze.";
    const ing = (name: string) => ({ key: name, quantity: "", unit: "", name, note: "" });
    const frappe = (...names: string[]): RecipeDraft => ({
      ...emptyDraft(), title: "Frappe", ingredients: names.map(ing), steps: [{ key: "s", text: "Crush fruit and freeze.", uses: [] }],
    });
    it("finds ingredients that run over two lines", () => {
      expect(flags(frappe("One quart of peeled apricots", "Same of cold water", "One pint of sugar"), card)).toBe(0);
    });
    it("notices each one that is dropped", () => {
      expect(flags(frappe("One quart of peeled apricots", "Same of cold water"), card)).toBeGreaterThan(0);
      expect(flags(frappe("Same of cold water", "One pint of sugar"), card)).toBeGreaterThan(0);
    });
    it("does not take half an amount for a whole one", () => {
      expect(flags(frappe("1/2 cup sugar"), "Frappe\n1 1/2 cup sugar\nCrush fruit and freeze.")).toBeGreaterThan(0);
      expect(flags(frappe("sugar"), "Frappe\n1 cup sugar\nCrush fruit and freeze.")).toBeGreaterThan(0);
    });
  });
  it("notices a dropped line whose words are all used elsewhere", () => {
    const d = draft();
    d.ingredients[2] = { ...d.ingredients[2], quantity: "2", unit: "cups", name: "brown sugar" };
    expect(flags(d, CARD.replace("1 T sugar", "2 cups brown sugar\n1 cup sugar"))).toBe(1);
  });
  it("joins a word split over two lines", () => {
    const d = draft();
    d.steps.unshift({ key: "a", text: "Stir constantly.", uses: [] });
    expect(flags(d, `${CARD}\nStir con-\nstantly.`)).toBe(0);
  });
  it("does not take step numbers for amounts", () => {
    expect(flags(draft(), CARD.replace("Bake", "1. Bake"))).toBe(0);
  });
  it("stays quiet on every test card read correctly", () => {
    for (const t of truth as Truth[]) {
      const line = (i: Truth["ingredients"][number]) => [i.quantity, i.unit, i.brand, i.name].filter(Boolean).join(" ");
      const card = [t.title, ...t.ingredients.map(line), ...t.steps, t.notes].join("\n");
      const d = {
        ...emptyDraft(),
        title: t.title,
        notes: t.notes,
        ingredients: t.ingredients.map((i, n) => ({ key: String(n), note: "", ...i })),
        steps: t.steps.map((text, n) => ({ key: `s${n}`, text, uses: [] })),
      };
      const r = crossCheck(d, card);
      expect([t.id, r.warnings, needsALook(r.draft, r.warnings)]).toEqual([t.id, [], 0]);
    }
  });
});
