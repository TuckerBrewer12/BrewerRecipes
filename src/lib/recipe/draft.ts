import { z } from "zod";

import type { Recipe } from "@/lib/models";

export const CATEGORIES = [
  "Breakfast",
  "Main",
  "Side",
  "Soup",
  "Salad",
  "Dessert",
  "Bread",
  "Drink",
  "Holiday",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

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

export type IngredientDraft = z.infer<typeof ingredientDraftSchema>;
export type StepDraft = z.infer<typeof stepDraftSchema>;
export type RecipeDraft = z.infer<typeof recipeDraftSchema>;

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

export function ingredientLine(i: Pick<IngredientDraft, "quantity" | "unit" | "name" | "note" | "brand">) {
  return [i.quantity, i.unit, i.brand, i.name].filter(Boolean).join(" ") + (i.note ? `, ${i.note}` : "");
}

export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** A step can only use steps before it. Moving one past a step it uses removes that link and says so. */
export function moveStep(steps: StepDraft[], from: number, to: number): StepDraft[] {
  const next = move(steps, from, to);
  const seen = new Set<string>();
  const all = new Set(steps.map((s) => s.key));
  return next.map((s) => {
    const uses = s.uses.filter((u) => !all.has(u) || seen.has(u));
    seen.add(s.key);
    if (uses.length === s.uses.length) return s;
    return { ...s, uses, uncertain: "this step used one that now comes after it, so that link was removed" };
  });
}

/** Keeps a heading only on the first row of its group, so editing it renames the whole group. */
export function headingsOnce<T extends { section?: string | null }>(rows: T[]): T[] {
  let current: string | null = null;
  return rows.map((r) => {
    if (!r.section || r.section === current) return { ...r, section: null };
    current = r.section;
    return r;
  });
}

/** Removes a row. If it carried a heading, the next row in the group takes it over. */
export function removeRow<T extends { key: string; section?: string | null }>(rows: T[], key: string): T[] {
  const at = rows.findIndex((r) => r.key === key);
  return rows
    .map((r, i) => (i === at + 1 && at >= 0 && r.section == null ? { ...r, section: rows[at].section } : r))
    .filter((r) => r.key !== key);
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
    notes: recipe.sideNotes ?? "",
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
