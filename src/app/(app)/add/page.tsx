import type { Metadata } from "next";
import { CameraIcon, MicIcon, PencilIcon } from "lucide-react";

import { Heading, RowLink } from "@/components/back";
import { requireMember } from "@/lib/auth";
import { hasKey } from "@/lib/keys";

export const metadata: Metadata = { title: "Add a recipe" };

export default async function AddPage() {
  await requireMember();
  const [scans, listens] = await Promise.all([hasKey("ANTHROPIC_API_KEY"), hasKey("OPENAI_API_KEY")]);
  return (
    <main className="page">
      <Heading sub="Pick the easiest way for you.">Add a recipe</Heading>
      <div className="flex flex-col gap-4">
        {scans && (
          <RowLink href="/recipes/scan" icon={<CameraIcon />} more="Of a card, a page or a book. We read it for you.">
            Take a photo
          </RowLink>
        )}
        <RowLink href="/recipes/new" icon={<PencilIcon />} more="Fill in the name, ingredients and steps.">
          Type it in
        </RowLink>
        {scans && listens && (
          <RowLink href="/recipes/new?mode=voice" icon={<MicIcon />} more="Read it to the phone. We write it down.">
            Say it out loud
          </RowLink>
        )}
      </div>
      <p className="text-muted-foreground">You can check and change everything before it is saved.</p>
    </main>
  );
}
