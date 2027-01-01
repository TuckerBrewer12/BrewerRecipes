// Puts a folder of typed-out recipes and their photos into the app. The recipes stay outside this repo, which is public.
//   pnpm recipes:load DIR                 checks the folder and says what it would add. Changes nothing
//   pnpm recipes:load DIR --as=Tucker     adds them, published by that member, who can then edit them
// DIR holds recipes.json: a list of recipe drafts, each with `photos`, the names of its pictures in the same folder.
// Running it again skips every recipe that is already there.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { z } from "zod";

// Loaded this way because the app's files aren't marked as modules, and this one is.
const { recipeDraftSchema } = await import("../src/lib/models");
const { writeRecipe } = await import("../src/lib/recipe/save");
const { db, PHOTO_BUCKET } = await import("../src/lib/supabase");

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const dir = process.argv.slice(2).find((a) => !a.startsWith("--"));
const as = process.argv.find((a) => a.startsWith("--as="))?.slice("--as=".length);
if (!dir) throw new Error("Say which folder: pnpm recipes:load DIR --as=NAME");

const schema = recipeDraftSchema.omit({ originalImagePaths: true }).extend({ photos: z.array(z.string()) }).strict();
const recipes = z
  .array(schema)
  .parse(JSON.parse(readFileSync(join(dir, "recipes.json"), "utf8")))
  .map(({ photos, ...draft }) => ({
    draft,
    photos: photos.map((name) => {
      const bytes = readFileSync(join(dir, name));
      const ext = extname(name);
      if (!TYPES[ext]) throw new Error(`${name} isn't a JPEG, PNG or WebP`);
      // Named after its contents, so loading the same photo twice keeps one copy.
      return { bytes, type: TYPES[ext], path: `cards/${createHash("sha256").update(bytes).digest("hex")}${ext}` };
    }),
  }));

const members = await db().from("members").select("id, name").is("removed_at", null);
if (members.error) throw members.error;
const matches = members.data.filter((m) => m.name.toLowerCase() === as?.toLowerCase());
if (as && matches.length !== 1) {
  throw new Error(`${matches.length} members are called ${as}. The members are: ${members.data.map((m) => m.name).join(", ") || "none"}`);
}
const member = matches[0];

const there = await db().from("recipes").select("title, owner:people!recipes_owner_person_id_fkey(name)").is("deleted_at", null);
if (there.error) throw there.error;
const key = (title: string, owner = "") => `${title.trim()}|${owner.trim()}`.toLowerCase();
const known = new Set((there.data as unknown as { title: string; owner: { name: string } | null }[]).map((r) => key(r.title, r.owner?.name)));

for (const { draft, photos } of recipes) {
  const about = `${draft.title} (${draft.ingredients.length} ingredients, ${draft.steps.length} steps, ${photos.length} photos)`;
  if (known.has(key(draft.title, draft.ownerName))) {
    console.log(`already there  ${about}`);
    continue;
  }
  if (!member) {
    console.log(`would add      ${about}`);
    continue;
  }
  for (const { path, bytes, type } of photos) {
    const { error } = await db().storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: type, upsert: true });
    if (error) throw error;
  }
  await writeRecipe({ ...draft, originalImagePaths: photos.map((p) => p.path) }, member.id);
  console.log(`added          ${about}`);
}
if (!member) console.log("\nNothing was changed. Add --as=NAME to load them, published by that member.");
