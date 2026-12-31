import "server-only";

import { suggestSearchTerms } from "@/lib/ai";
import { searchGroups } from "@/lib/recipe/search";
import { db } from "@/lib/supabase";

async function matchIds(groups: string[][]): Promise<string[]> {
  if (groups.length === 0) return [];
  const { data, error } = await db().rpc("search_recipes", { p_groups: groups }).limit(200);
  if (error) throw error;
  return ((data ?? []) as { id: string }[]).map((r) => r.id);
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

/** Recipe id → rank (0 is best). Asks the AI for other words only when the database finds nothing. */
export async function findRecipes(q: string): Promise<Map<string, number>> {
  const groups = searchGroups(q);
  if (groups.length === 0) return new Map(); // only punctuation, or words like "the"
  let ids = await matchIds(groups);
  // The ideas are alternatives, so matching any one of them is enough.
  if (ids.length === 0) ids = await matchIds([await ideasFor(groups.map((g) => g[0]).join(" "))].filter((g) => g.length));
  return new Map(ids.map((id, i) => [id, i]));
}
