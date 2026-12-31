import type { RecipeRef } from "./recipe-ref";

export type Ingredient = {
  id: string;
  section: string | null;
  quantity: number | null;
  quantityText: string | null;
  unit: string | null;
  name: string;
  brand: string | null;
  note: string | null;
  originalText: string;
  linkedRecipe: RecipeRef | null;
};
