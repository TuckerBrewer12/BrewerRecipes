import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

import { REACTIONS } from "../activity/reaction";
import { CATEGORIES } from "./category";
import type { Recipe } from "./recipe";
import { copyToDraft, emptyDraft, headingsOnce, ingredientLine, moveRow, recipeDraftSchema, recipeToDraft, removeRow } from "./draft";

const schema = readFileSync("supabase/migrations/20261120000000_init.sql", "utf8");
const allowed = (column: string) =>
  [...schema.match(new RegExp(`check \\(${column} in \\(([^)]*)\\)`))![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

it("allows the same categories and reactions as the database", () => {
  expect(allowed("category")).toEqual([...CATEGORIES]);
  expect(allowed("emoji")).toEqual([...REACTIONS]);
});

it("needs a title", () => {
  expect(recipeDraftSchema.safeParse(emptyDraft()).success).toBe(false);
  expect(recipeDraftSchema.safeParse({ ...emptyDraft(), title: "Fudge" }).success).toBe(true);
});

it("writes an ingredient line with its brand and note", () => {
  expect(ingredientLine({ quantity: "1/3", unit: "cup", brand: "Hershey's", name: "cocoa powder", note: "sifted" })).toBe(
    "1/3 cup Hershey's cocoa powder, sifted",
  );
});

const recipe: Recipe = {
  id: "r", title: "Fudge", category: "Dessert", tags: ["chocolate"], makes: "One pan", prepTime: "5 min", cookTime: null,
  source: "Joy of Cooking", notes: "Best in winter", owner: { id: "p", name: "Grandma Brewer" }, uploader: { id: "m", name: "Tucker" },
  editor: null, basedOn: null, createdAt: "", updatedAt: "", originals: [],
  ingredients: [
    { id: "i", section: "For the fudge", quantity: 2, quantityText: "2", unit: "cups", name: "chips", brand: "Nestle", note: "dark", originalText: "2 c chips", linkedRecipe: { id: "x", title: "Chips" } },
  ],
  steps: [
    { id: "s1", section: null, text: "Melt", ingredientIds: ["i"], stepIds: [] },
    { id: "s2", section: "To finish", text: "Chill", ingredientIds: [], stepIds: ["s1"] },
  ],
};

it("turns a saved recipe back into a draft without losing anything the editor saves", () => {
  const draft = recipeToDraft(recipe);
  expect(recipeDraftSchema.parse(draft)).toEqual(draft);
  expect(draft).toMatchObject({
    title: "Fudge", ownerName: "Grandma Brewer", category: "Dessert", tags: ["chocolate"], makes: "One pan", prepTime: "5 min", cookTime: "",
    source: "Joy of Cooking", notes: "Best in winter",
    ingredients: [
      { key: "i", section: "For the fudge", quantity: "2", unit: "cups", name: "chips", brand: "Nestle", note: "dark", originalText: "2 c chips", linkedRecipeId: "x" },
    ],
    steps: [{ key: "s1", uses: ["i"] }, { key: "s2", section: "To finish", uses: ["s1"] }],
  });
});

it("makes a copy that belongs to whoever copied it", () => {
  const copy = copyToDraft(recipe, "Tucker");
  expect(copy).toEqual({ ...recipeToDraft(recipe), title: "Fudge (my version)", ownerName: "Tucker" });
  expect(copyToDraft({ ...recipe, title: copy.title }, "Mom").title).toBe("Fudge (my version)");
});

const rows = ["Crust", "Crust", "Filling", "Filling", null].map((section, i) => ({ key: String(i), section }));

it("shows a heading once per group", () => {
  expect(headingsOnce(rows).map((r) => r.section)).toEqual(["Crust", null, "Filling", null, null]);
});

it("keeps the heading when the first row of a group is removed", () => {
  expect(removeRow(headingsOnce(rows), "0").map((r) => r.section)).toEqual(["Crust", "Filling", null, null]);
  expect(removeRow(headingsOnce(rows), "1").map((r) => r.section)).toEqual(["Crust", "Filling", null, null]);
});

it("leaves headings in place when a row moves past one", () => {
  const moved = moveRow(headingsOnce(rows), 2, 1);
  expect(moved.map((r) => [r.key, r.section])).toEqual([["0", "Crust"], ["2", null], ["1", "Filling"], ["3", null], ["4", null]]);
  expect(moveRow(rows, 0, -1)).toEqual(rows);
});
