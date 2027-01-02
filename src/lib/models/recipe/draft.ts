import { z } from "zod";

import { CATEGORIES } from "./category";
import type { Recipe } from "./recipe";

export const ingredientDraftSchema = z.object({
  key: z.string(),
  section: z.string().nullish(),
  quantity: z.string(),
  unit: z.string(),
  name: z.string(),
  brand: z.string().optional(),
  note: z.string(),
  originalText: z.string().nullish(),
  linkedRecipeId: z.string().nullish(),
  uncertain: z.string().nullish(),
});

export const stepDraftSchema = z.object({
  key: z.string(),
  section: z.string().nullish(),
  text: z.string(),
  uses: z.array(z.string()),
  uncertain: z.string().nullish(),
});

export const recipeDraftSchema = z.object({
  title: z.string().trim().min(1, "Give the recipe a title."),
  ownerName: z.string().trim(),
  category: z.enum(CATEGORIES),
  tags: z.array(z.string()),
  makes: z.string(),
  prepTime: z.string(),
  cookTime: z.string(),
  source: z.string(),
  notes: z.string(),
  ingredients: z.array(ingredientDraftSchema),
  steps: z.array(stepDraftSchema),
  originalImagePaths: z.array(z.string()),
});

/** Another way to read an ingredient line, and the lines to use if it's the right one. */
export type Reading = { label: string; lines: Pick<IngredientDraft, "quantity" | "unit" | "name" | "brand" | "note">[] };
/** `readings` are only for the review page. The schema drops them, so they are never saved. */
export type IngredientDraft = z.infer<typeof ingredientDraftSchema> & { readings?: Reading[] };
export type StepDraft = z.infer<typeof stepDraftSchema>;
export type RecipeDraft = Omit<z.infer<typeof recipeDraftSchema>, "ingredients"> & { ingredients: IngredientDraft[] };

export function newKey() {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyDraft(ownerName = ""): RecipeDraft {
  return {
    title: "",
    ownerName,
    category: "Main",
    tags: [],
    makes: "",
    prepTime: "",
    cookTime: "",
    source: "",
    notes: "",
    ingredients: [{ key: newKey(), quantity: "", unit: "", name: "", note: "" }],
    steps: [{ key: newKey(), text: "", uses: [] }],
    originalImagePaths: [],
  };
}

const plain = (text: string) =>
  text
    .replace(/(?<![\p{L}'’])T(?!\p{L})/gu, "tbsp")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}/#]+/gu, " ")
    .trim();

/** Ignores capitals and punctuation, except that T is a tablespoon and t a teaspoon, and # is a pound. */
export const sameWords = (a: string, b: string) => plain(a) === plain(b);

export function ingredientLine(i: Pick<IngredientDraft, "quantity" | "unit" | "brand" | "name" | "note">) {
  return [i.quantity, i.unit, i.brand, i.name].filter(Boolean).join(" ") + (i.note ? `, ${i.note}` : "");
}

type Row = { key: string; section?: string | null };

/** Keeps a heading only on the first row of its group, so editing it renames the whole group. */
export function headingsOnce<T extends Row>(rows: T[]): T[] {
  let current: string | null = null;
  return rows.map((r) => {
    if (!r.section || r.section === current) return { ...r, section: null };
    current = r.section;
    return r;
  });
}

/** Removes a row. If it carried a heading, the next row in the group takes it over. */
export function removeRow<T extends Row>(rows: T[], key: string): T[] {
  const at = rows.findIndex((r) => r.key === key);
  return rows
    .map((r, i) => (i === at + 1 && at >= 0 && r.section == null ? { ...r, section: rows[at].section } : r))
    .filter((r) => r.key !== key);
}

/** Swaps a row with its neighbor. Headings stay where they are. */
export function moveRow<T extends Row>(rows: T[], from: number, to: number): T[] {
  if (to < 0 || to >= rows.length) return rows;
  const next = [...rows];
  next[from] = { ...rows[to], section: rows[from].section };
  next[to] = { ...rows[from], section: rows[to].section };
  return next;
}

export function recipeToDraft(recipe: Recipe): RecipeDraft {
  return {
    title: recipe.title,
    ownerName: recipe.owner?.name ?? "",
    category: recipe.category,
    tags: recipe.tags,
    makes: recipe.makes ?? "",
    prepTime: recipe.prepTime ?? "",
    cookTime: recipe.cookTime ?? "",
    source: recipe.source ?? "",
    notes: recipe.notes ?? "",
    ingredients: recipe.ingredients.map((i) => ({
      key: i.id,
      section: i.section,
      quantity: i.quantityText ?? "",
      unit: i.unit ?? "",
      name: i.name,
      brand: i.brand ?? "",
      note: i.note ?? "",
      originalText: i.originalText,
      linkedRecipeId: i.linkedRecipe?.id ?? null,
    })),
    steps: recipe.steps.map((s) => ({ key: s.id, section: s.section, text: s.text, uses: [...s.ingredientIds, ...s.stepIds] })),
    originalImagePaths: [],
  };
}

/** A member's own version, to save as a new recipe. Photos of the card stay with the original. */
export function copyToDraft(recipe: Recipe, ownerName: string): RecipeDraft {
  const mine = " (my version)";
  return { ...recipeToDraft(recipe), ownerName, title: recipe.title.endsWith(mine) ? recipe.title : recipe.title + mine };
}
