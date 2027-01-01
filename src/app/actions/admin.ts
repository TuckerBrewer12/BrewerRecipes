"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/sign-in/current-member";
import { formatPhone, normalizePhone } from "@/lib/sign-in/phone";
import { db } from "@/lib/supabase";

export type AddMemberState = {
  name: string;
  phone: string;
  nameProblem?: string;
  phoneProblem?: string;
  failed?: boolean;
  added?: { name: string; phone: string };
};

export async function addMember(_before: AddMemberState, form: FormData): Promise<AddMemberState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const typed = String(form.get("phone") ?? "").slice(0, 40);
  const phone = normalizePhone(typed);
  if (!name || !phone) {
    return {
      name,
      phone: typed,
      nameProblem: name ? undefined : "Add their name.",
      phoneProblem: phone ? undefined : "Enter all 10 digits. Outside the US, start with + and the country code.",
    };
  }
  const { data, error } = await db().rpc("add_member", { p_name: name, p_phone: phone });
  if (error) {
    console.error("Couldn't add a member:", error.message);
    return { name, phone: typed, failed: true };
  }
  const { takenBy } = data as { takenBy?: string };
  if (takenBy) return { name, phone: typed, phoneProblem: `${takenBy} already has this number.` };
  revalidatePath("/admin");
  return { name: "", phone: "", added: { name, phone: formatPhone(phone) } };
}

/** They are signed out at once, because every request reads the member again. */
export async function removeMember(memberId: string): Promise<{ done: boolean }> {
  const me = await requireAdmin();
  if (memberId === me.id) return { done: false }; // so there is always an admin left
  return change("members", memberId, { removed_at: new Date().toISOString() });
}

export async function undoRemoveMember(memberId: string): Promise<{ done: boolean }> {
  await requireAdmin();
  return change("members", memberId, { removed_at: null });
}

export async function setMemberLargeText(memberId: string, on: boolean): Promise<{ done: boolean }> {
  await requireAdmin();
  return change("members", memberId, { large_text: on === true });
}

export async function restoreRecipe(recipeId: string): Promise<{ done: boolean }> {
  await requireAdmin();
  return change("recipes", recipeId, { deleted_at: null, deleted_by: null });
}

async function change(table: "members" | "recipes", id: string, values: Record<string, unknown>) {
  const { data, error } = await db().from(table).update(values).eq("id", id).select("id");
  if (error) console.error(`Couldn't change ${table}:`, error.message);
  const done = !error && data.length === 1;
  if (done) revalidatePath("/", "layout");
  return { done };
}
