import type { Metadata } from "next";

import { RestoreButton } from "@/components/admin/member-controls";
import { Back, Heading } from "@/components/back";
import { requireAdmin } from "@/lib/auth";
import { deletedRecipes } from "@/lib/queries";
import { shortDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Deleted recipes" };

export default async function DeletedPage() {
  await requireAdmin();
  const deleted = await deletedRecipes();
  return (
    <main className="page">
      <Back href="/settings" />
      <Heading sub={deleted.length ? undefined : "Nothing deleted."}>Deleted recipes</Heading>
      <ul className="flex flex-col divide-y empty:hidden">
        {deleted.map((r) => (
          <li key={r.id} className="flex flex-col gap-1 py-6 first:pt-0">
            <p className="text-xl font-semibold">{r.title}</p>
            <p className="mb-2 text-muted-foreground">
              Added by {r.by}. Deleted {shortDate(r.deletedAt)}.
            </p>
            <RestoreButton recipeId={r.id} />
          </li>
        ))}
      </ul>
    </main>
  );
}
