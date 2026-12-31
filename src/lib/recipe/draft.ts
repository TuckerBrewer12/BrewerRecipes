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

export function ingredientLine(i: Pick<IngredientDraft, "quantity" | "unit" | "brand" | "name" | "note">) {
  return [i.quantity, i.unit, i.brand, i.name].filter(Boolean).join(" ") + (i.note ? `, ${i.note}` : "");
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
