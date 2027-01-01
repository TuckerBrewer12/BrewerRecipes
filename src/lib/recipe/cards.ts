import "server-only";

import type { RecipeCard } from "@/lib/models";
import { db } from "@/lib/supabase";
import { makesWhat, MEALS, tastesOf, totalMinutes, type Taste } from "./facts";
import { findRecipes } from "./find";

export type Card = RecipeCard & { mins: number | null; people: number | null; makes: string | null; tastes: Taste[] };
export type Choices = { q?: string; meal?: string; taste?: string; quick?: boolean; owner?: string };

/** Recipes with the time, size and taste the list shows, cut down to what was picked. */
export async function findCards({ q, meal, taste, quick, owner }: Choices = {}): Promise<Card[]> {
  const { recipes } = await findRecipes({ q, owner: /^[0-9a-f-]{36}$/i.test(owner ?? "") ? owner : undefined }, { limit: 500 });
  if (recipes.length === 0) return [];
  const { data, error } = await db().from("recipes").select("id, makes, prep_time, cook_time, tags").is("deleted_at", null).limit(1000);
  if (error) throw error;
  const more = new Map(data.map((r) => [r.id as string, r]));
  const cards = recipes.map((r): Card => {
    const x = more.get(r.id);
    const { people, text } = makesWhat(x?.makes ?? null);
    return { ...r, people, makes: text, mins: totalMinutes(x?.prep_time ?? null, x?.cook_time ?? null), tastes: tastesOf(x?.tags ?? []) };
  });
  const kinds = meal ? MEALS[meal] : undefined;
  return cards.filter((c) => {
    // Nobody has said how most recipes taste, so go by the kind of dish until they do.
    const tastes: string[] = c.tastes.length ? c.tastes : c.category === "Dessert" ? ["Sweet"] : MEALS.Dinner.includes(c.category) ? ["Salty"] : [];
    return (!kinds || kinds.includes(c.category)) && (!taste || tastes.includes(taste)) && (!quick || (c.mins != null && c.mins < 60));
  });
}
