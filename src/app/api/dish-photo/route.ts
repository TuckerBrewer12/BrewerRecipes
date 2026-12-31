import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentMember } from "@/lib/auth";
import { db, uploadPhoto } from "@/lib/supabase";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const form = await request.formData();
  const id = z.string().uuid().safeParse(form.get("recipeId"));
  const image = form.get("image");
  if (!id.success || !(image instanceof File)) return NextResponse.json({ error: "Pick a photo." }, { status: 400 });
  if (!image.type.startsWith("image/") || image.size > MAX_BYTES) {
    return NextResponse.json({ error: "Photos only, under 8 MB." }, { status: 400 });
  }
  const { data: recipe } = await db().from("recipes").select("id").eq("id", id.data).is("deleted_at", null).maybeSingle();
  if (!recipe) return NextResponse.json({ error: "Recipe not found." }, { status: 404 });

  try {
    const path = await uploadPhoto(`dishes/${id.data}/${crypto.randomUUID()}.jpg`, image);
    const { error } = await db().from("recipe_images").insert({ recipe_id: id.data, path, kind: "photo", created_by: me.id });
    if (error) throw error;
  } catch (err) {
    console.error("dish photo failed", err);
    return NextResponse.json({ error: "Couldn’t save that photo. Try again." }, { status: 502 });
  }
  revalidatePath("/recipes");
  revalidatePath(`/recipes/${id.data}`);
  return NextResponse.json({ ok: true });
}
