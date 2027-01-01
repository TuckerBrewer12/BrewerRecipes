import type { Metadata } from "next";

import { Heading } from "@/components/back";
import { SavedList } from "@/components/recipe/saved-list";
import { requireMember } from "@/lib/auth";
import { findCards } from "@/lib/recipe/cards";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const me = await requireMember();
  return (
    <main className="page">
      <Heading sub="Only you see this list. It stays on this device.">Saved</Heading>
      <SavedList memberId={me.id} cards={await findCards()} />
    </main>
  );
}
