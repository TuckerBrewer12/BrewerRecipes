import "server-only";

import type { Category, Comment, CookLog, MemberRef, PersonRef, Recipe, RecipeRef } from "@/lib/models";
import { db, signedUrls } from "@/lib/supabase";

/** A recipe with everything its page shows around it. */
export type RecipePage = Recipe & {
  photoUrl: string | null;
  hasDishPhoto: boolean;
  timesMade: number;
  lastMade: string | null;
  cookNotes: Omit<CookLog, "recipe">[];
  comments: Comment[];
};

type Linked = (RecipeRef & { deleted_at: string | null }) | null;
type Photo = { path: string; position: number };

// One request: seven separate ones made the page wait twice.
const SELECT = `
  id, title, category, tags, makes, prep_time, cook_time, source, notes, created_at, updated_at,
  owner:people!recipes_owner_person_id_fkey(id, name),
  uploader:members!recipes_uploader_id_fkey(id, name),
  editor:members!recipes_last_edited_by_fkey(id, name),
  based_on:based_on_recipe_id(id, title, deleted_at, owner:people!recipes_owner_person_id_fkey(name)),
  ingredients!ingredients_recipe_id_fkey(id, position, section, quantity, quantity_text, unit, name, brand, note, original_text,
    linked:recipes!ingredients_linked_recipe_id_fkey(id, title, deleted_at)),
  steps(id, position, section, text, step_inputs!step_inputs_step_id_fkey(ingredient_id, input_step_id)),
  recipe_images(path, kind, position, created_at),
  post_recipes(posts(created_at, deleted_at, post_photos(path, position))),
  cook_logs(id, note, cooked_on, created_at, member:members(id, name)),
  comments(id, body, created_at, deleted_at, author:members(id, name))`;

type Row = {
  id: string; title: string; category: Category; tags: string[]; makes: string | null; prep_time: string | null; cook_time: string | null;
  source: string | null; notes: string | null; created_at: string; updated_at: string;
  owner: PersonRef | null; uploader: MemberRef; editor: MemberRef | null;
  based_on: (NonNullable<Linked> & { owner: { name: string } | null }) | null;
  ingredients: {
    id: string; position: number; section: string | null; quantity: number | null; quantity_text: string | null; unit: string | null;
    name: string; brand: string | null; note: string | null; original_text: string; linked: Linked;
  }[];
  steps: { id: string; position: number; section: string | null; text: string; step_inputs: { ingredient_id: string | null; input_step_id: string | null }[] }[];
  recipe_images: (Photo & { kind: "original" | "photo"; created_at: string })[];
  post_recipes: { posts: { created_at: string; deleted_at: string | null; post_photos: Photo[] } | null }[];
  cook_logs: { id: string; note: string | null; cooked_on: string; created_at: string; member: MemberRef }[];
  comments: { id: string; body: string; created_at: string; deleted_at: string | null; author: MemberRef }[];
};

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
const newest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);
// A link to a deleted recipe would only lead to "not found".
const live = (r: Linked): RecipeRef | null => (r && !r.deleted_at ? { id: r.id, title: r.title } : null);

// The same choice list_recipes makes: a photo of the finished dish, then a shared meal, then the scanned card.
function mainPhoto(r: Row): string | null {
  const latest = (kind: string) => r.recipe_images.filter((i) => i.kind === kind).sort((a, b) => newest(a, b) || byPosition(a, b))[0]?.path;
  const meals = r.post_recipes.flatMap((p) => (p.posts && !p.posts.deleted_at && p.posts.post_photos.length ? [p.posts] : [])).sort(newest);
  return latest("photo") ?? meals[0]?.post_photos.sort(byPosition)[0].path ?? latest("original") ?? null;
}

/** Null if there is no such recipe, or it was deleted. */
export async function getRecipe(id: string): Promise<RecipePage | null> {
  const { data, error } = await db().from("recipes").select(SELECT).eq("id", id).is("deleted_at", null).maybeSingle();
  // A mistyped link (22P02, not a uuid) is "not found". Anything else is a real failure: show it.
  if (error && error.code !== "22P02") throw error;
  if (!data) return null;
  const r = data as unknown as Row;
  const basedOn = live(r.based_on);
  const logs = r.cook_logs.sort((a, b) => b.cooked_on.localeCompare(a.cooked_on) || newest(a, b));
  const originals = r.recipe_images.filter((i) => i.kind === "original").sort(byPosition).map((i) => i.path);
  const photo = mainPhoto(r);
  const urls = await signedUrls(photo ? [...originals, photo] : originals);

  return {
    id: r.id,
    title: r.title,
    category: r.category,
    tags: r.tags,
    makes: r.makes,
    prepTime: r.prep_time,
    cookTime: r.cook_time,
    source: r.source,
    notes: r.notes,
    owner: r.owner,
    uploader: r.uploader,
    editor: r.editor,
    basedOn: basedOn && { ...basedOn, ownerName: r.based_on?.owner?.name ?? null },
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    ingredients: r.ingredients.sort(byPosition).map((i) => ({
      id: i.id,
      section: i.section,
      quantity: i.quantity,
      quantityText: i.quantity_text,
      unit: i.unit,
      name: i.name,
      brand: i.brand,
      note: i.note,
      originalText: i.original_text,
      linkedRecipe: live(i.linked),
    })),
    steps: r.steps.sort(byPosition).map((s) => ({
      id: s.id,
      section: s.section,
      text: s.text,
      ingredientIds: s.step_inputs.flatMap((x) => x.ingredient_id ?? []),
      stepIds: s.step_inputs.flatMap((x) => x.input_step_id ?? []),
    })),
    originals: originals.map((path) => ({ path, url: urls[path] })).filter((o) => o.url),
    photoUrl: (photo && urls[photo]) || null,
    hasDishPhoto: r.recipe_images.some((i) => i.kind === "photo"),
    timesMade: logs.length,
    lastMade: logs[0]?.cooked_on ?? null,
    cookNotes: logs
      .filter((l) => l.note)
      .slice(0, 10)
      .map((l) => ({ id: l.id, member: l.member, cookedOn: l.cooked_on, note: l.note })),
    comments: r.comments
      .filter((c) => !c.deleted_at)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((c) => ({ id: c.id, author: c.author, body: c.body, createdAt: c.created_at })),
  };
}
