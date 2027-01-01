import "server-only";

import { suggestSearchTerms } from "@/lib/ai";
import type { RecipeCard } from "@/lib/models";
import { searchGroups } from "./search";
import { db } from "@/lib/supabase";

export type RecipeFilters = {
  q?: string;
  category?: string;
  owner?: string;
  uploader?: string;
  /** Left out: best match for a search, newest first otherwise. */
  sort?: "recent" | "title" | "most-made";
};

type Row = {
  id: string; title: string; category: RecipeCard["category"]; created_at: string;
  owner_id: string | null; owner_name: string | null; uploader_id: string; uploader_name: string;
  times_made: number; photo_path: string | null; total: number;
};

async function page(groups: string[][] | null, f: RecipeFilters, limit: number, offset: number) {
  const { data, error } = await db().rpc("list_recipes", {
    p_groups: groups,
    p_category: f.category || null,
    p_owner: f.owner || null,
    p_uploader: f.uploader || null,
    p_sort: f.sort || null,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  const recipes = rows.map((r): RecipeCard => ({
    id: r.id,
    title: r.title,
    category: r.category,
    owner: r.owner_id ? { id: r.owner_id, name: r.owner_name! } : null,
    uploader: { id: r.uploader_id, name: r.uploader_name },
    timesMade: r.times_made,
    photoPath: r.photo_path,
    createdAt: r.created_at,
  }));
  return { recipes, total: rows[0]?.total ?? 0 };
}

// The same search is only sent to the AI once while the server is running.
const asked = new Map<string, Promise<string[]>>();
function ideasFor(words: string): Promise<string[]> {
  const before = asked.get(words);
  if (before) return before;
  if (asked.size >= 500) asked.clear();
  const answer = suggestSearchTerms(words).catch(() => {
    asked.delete(words); // a failure is worth another try
    return [];
  });
  asked.set(words, answer);
  return answer;
}

/**
 * One page of the recipe list. `total` counts every match, not just this page.
 * Asks the AI for other words only when the database finds nothing for the search itself.
 */
export async function findRecipes(f: RecipeFilters = {}, { limit = 60, offset = 0 } = {}): Promise<{ recipes: RecipeCard[]; total: number }> {
  if (!f.q?.trim()) return page(null, f, limit, offset);
  const groups = searchGroups(f.q);
  if (groups.length === 0) return { recipes: [], total: 0 }; // only punctuation, or words like "the"
  const found = await page(groups, f, limit, offset);
  if (found.total > 0) return found;
  // Past the last page, or the filters hid every match: other words would be the wrong answer.
  if (offset > 0) return found;
  if ((f.category || f.owner || f.uploader) && (await page(groups, {}, 1, 0)).total > 0) return found;
  // The ideas are alternatives, so matching any one of them is enough.
  const ideas = await ideasFor(groups.map((g) => g[0]).join(" "));
  return ideas.length ? page([ideas], f, limit, offset) : found;
}
