import "server-only";

import type { CookLog, MemberRef, PersonRef, Post, Reaction, RecipeRef } from "@/lib/models";
import { db, signedUrls } from "@/lib/supabase";

const POST = `id, caption, created_at, edited_at,
  author:members!posts_author_id_fkey(id, name),
  post_photos(path, position),
  post_recipes(recipe:recipes(id, title, deleted_at)),
  reactions(emoji, member_id),
  comments(id, body, created_at, author:members!comments_author_id_fkey(id, name))`;

type PostRow = {
  id: string;
  caption: string;
  created_at: string;
  edited_at: string | null;
  author: MemberRef;
  post_photos: { path: string }[];
  post_recipes: { recipe: RecipeRef & { deleted_at: string | null } }[];
  reactions: { emoji: Reaction["emoji"]; member_id: string }[];
  comments: { id: string; body: string; created_at: string; author: MemberRef }[];
};

const posts = () =>
  db()
    .from("posts")
    .select(POST)
    .is("deleted_at", null)
    .is("comments.deleted_at", null)
    .order("position", { referencedTable: "post_photos" })
    .order("created_at", { referencedTable: "comments" });

const linkedRecipes = (row: PostRow): RecipeRef[] =>
  row.post_recipes.flatMap(({ recipe }) => (recipe.deleted_at ? [] : { id: recipe.id, title: recipe.title }));

async function toPosts(rows: PostRow[]): Promise<Post[]> {
  const urls = await signedUrls(rows.flatMap((r) => r.post_photos.map((p) => p.path)));
  return rows.map((r) => ({
    id: r.id,
    author: r.author,
    caption: r.caption,
    photos: r.post_photos.flatMap((p) => urls[p.path] ?? []),
    recipes: linkedRecipes(r),
    reactions: r.reactions.map((x) => ({ emoji: x.emoji, memberId: x.member_id })),
    comments: r.comments.map((c) => ({ id: c.id, author: c.author, body: c.body, createdAt: c.created_at })),
    createdAt: r.created_at,
    editedAt: r.edited_at,
  }));
}

/** The newest posts, and whether there are older ones. */
export const getFeed = (count: number) => newestPosts(posts(), count);

export const getPostsBy = (memberId: string, count: number) => newestPosts(posts().eq("author_id", memberId), count);

async function newestPosts(from: ReturnType<typeof posts>, count: number): Promise<{ posts: Post[]; more: boolean }> {
  const { data, error } = await from
    .order("created_at", { ascending: false })
    .order("id")
    .limit(count + 1);
  if (error) throw new Error(`Couldn't read the feed: ${error.message}`);
  const rows = data as unknown as PostRow[];
  return { posts: await toPosts(rows.slice(0, count)), more: rows.length > count };
}

export async function getPost(id: string): Promise<Post | null> {
  const { data, error } = await posts().eq("id", id).maybeSingle();
  if (error?.code === "22P02") return null; // not an id at all
  if (error) throw new Error(`Couldn't read the post: ${error.message}`);
  return data ? (await toPosts([data as unknown as PostRow]))[0] : null;
}

export async function recentRecipes(count: number): Promise<(RecipeRef & { owner: PersonRef | null })[]> {
  const { data, error } = await db()
    .from("recipes")
    .select("id, title, owner:people!recipes_owner_person_id_fkey(id, name)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(count);
  if (error) throw new Error(`Couldn't read the newest recipes: ${error.message}`);
  return data as unknown as (RecipeRef & { owner: PersonRef | null })[];
}

export async function cookedThisWeek(count: number): Promise<Omit<CookLog, "note">[]> {
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
  const { data, error } = await db()
    .from("cook_logs")
    .select("id, cookedOn:cooked_on, member:members(id, name), recipe:recipes!inner(id, title)")
    .is("recipe.deleted_at", null)
    .gte("cooked_on", weekAgo.toISOString().slice(0, 10))
    .order("cooked_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(count);
  if (error) throw new Error(`Couldn't read the cook log: ${error.message}`);
  return data as unknown as Omit<CookLog, "note">[];
}

/** What the Share a meal form needs to change a post. Null unless it is this member's. */
export async function getPostToEdit(id: string, memberId: string) {
  const { data, error } = await posts().eq("id", id).eq("author_id", memberId).maybeSingle();
  if (error?.code === "22P02") return null;
  if (error) throw new Error(`Couldn't read the post: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as PostRow;
  const urls = await signedUrls(row.post_photos.map((p) => p.path));
  return {
    id: row.id,
    caption: row.caption,
    photos: row.post_photos.flatMap(({ path }) => (urls[path] ? { id: path, path, url: urls[path] } : [])),
    recipes: linkedRecipes(row),
  };
}

/** Every recipe's title, for choosing what was made. */
export async function recipeTitles(): Promise<RecipeRef[]> {
  const { data, error } = await db().from("recipes").select("id, title").is("deleted_at", null).order("title").limit(5000);
  if (error) throw new Error(`Couldn't read the recipes: ${error.message}`);
  return data;
}
