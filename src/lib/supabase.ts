import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

let client: SupabaseClient | undefined;

// Bypasses RLS. Callers must check who is signed in first.
export function db(): SupabaseClient {
  client ??= createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export const PHOTO_BUCKET = "photos";
const SIGNED_URL_TTL = 60 * 60;

/** Path → a link that shows the photo for an hour. The bucket is private. */
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths)];
  if (unique.length === 0) return {};
  const { data, error } = await db().storage.from(PHOTO_BUCKET).createSignedUrls(unique, SIGNED_URL_TTL);
  if (error) throw error;
  return Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
}
