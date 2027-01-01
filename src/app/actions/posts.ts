"use server";

import { refresh } from "next/cache";

import { REACTIONS, type Member, type Reaction } from "@/lib/models";
import { MAX_PHOTOS } from "@/lib/photo-limits";
import { isOwnPhoto } from "@/lib/photos";
import { requireMember } from "@/lib/sign-in/current-member";
import { db } from "@/lib/supabase";

export type Done = { ok: boolean };

const MAX_COMMENT = 2000;
const MAX_CAPTION = 2000;

export type PostDraft = { id: string; caption: string; photos: string[]; recipeIds: string[] };

/** `cookedOn` is today where the person is, or null to leave the cook log alone. */
export async function sharePost(draft: PostDraft, cookedOn: string | null): Promise<Done> {
  const me = await requireMember();
  if (!draft.photos.every((path) => isOwnPhoto("posts", path, me.id))) return { ok: false };
  return savePost(draft, me, { p_new: true, p_cooked_on: cookedOn });
}

/** Only the author can. An admin can delete a post, but not change what someone said. */
export async function editPost(draft: PostDraft): Promise<Done> {
  const me = await requireMember();
  const { data, error } = await db().from("post_photos").select("path").eq("post_id", draft.id);
  if (error) return { ok: false };
  const before = new Set(data.map((p) => p.path));
  if (!draft.photos.every((path) => before.has(path) || isOwnPhoto("posts", path, me.id))) return { ok: false };
  return savePost(draft, me, { p_new: false });
}

async function savePost(draft: PostDraft, me: Member, how: { p_new: boolean; p_cooked_on?: string | null }): Promise<Done> {
  if (draft.photos.length === 0 || draft.photos.length > MAX_PHOTOS) return { ok: false };
  const { data, error } = await db().rpc("save_post", {
    p_id: draft.id,
    p_member: me.id,
    p_caption: draft.caption.trim().slice(0, MAX_CAPTION),
    p_photos: draft.photos,
    p_recipes: draft.recipeIds,
    ...how,
  });
  if (error) console.error("saving a post failed", error);
  return { ok: data === true };
}

export async function setReaction(postId: string, emoji: Reaction["emoji"], on: boolean): Promise<Done> {
  const me = await requireMember();
  if (!REACTIONS.includes(emoji)) return { ok: false };
  const mine = { post_id: postId, member_id: me.id, emoji };
  const { error } = on
    ? await db().from("reactions").upsert(mine, { ignoreDuplicates: true })
    : await db().from("reactions").delete().match(mine);
  if (error) console.error("reaction failed", error);
  refresh();
  return { ok: !error };
}

export async function commentOnPost(postId: string, body: string): Promise<Done> {
  return addComment("posts", postId, body);
}

export async function commentOnRecipe(recipeId: string, body: string): Promise<Done> {
  return addComment("recipes", recipeId, body);
}

async function addComment(table: "posts" | "recipes", id: string, body: string): Promise<Done> {
  const me = await requireMember();
  const text = String(body).trim().slice(0, MAX_COMMENT);
  if (!text) return { ok: false };
  const { data: about, error: unread } = await db().from(table).select("id").eq("id", id).is("deleted_at", null).maybeSingle();
  if (unread || !about) return { ok: false };
  const { error } = await db()
    .from("comments")
    .insert({ [table === "posts" ? "post_id" : "recipe_id"]: about.id, author_id: me.id, body: text });
  if (error) {
    console.error("comment failed", error);
    return { ok: false };
  }
  refresh();
  return { ok: true };
}

/** Only the person who wrote it, or an admin, can. The check is part of the update, so nothing can slip between them. */
async function markDeleted(table: "posts" | "comments", id: string, me: Member): Promise<Done> {
  let update = db().from(table).update({ deleted_at: new Date().toISOString() }).eq("id", id).is("deleted_at", null);
  if (!me.isAdmin) update = update.eq("author_id", me.id);
  const { data, error } = await update.select("id");
  if (error) console.error(`deleting from ${table} failed`, error);
  return { ok: data?.length === 1 };
}

/** Cook log entries stay. The page decides where to go next, because the post's own page is gone. */
export async function deletePost(postId: string): Promise<Done> {
  return markDeleted("posts", postId, await requireMember());
}

/** For comments on posts and on recipes. */
export async function deleteComment(commentId: string): Promise<Done> {
  const done = await markDeleted("comments", commentId, await requireMember());
  if (done.ok) refresh();
  return done;
}
