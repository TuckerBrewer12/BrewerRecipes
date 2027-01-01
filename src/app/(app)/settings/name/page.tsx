import type { Metadata } from "next";

import { Back, Heading } from "@/components/back";
import { NameForm } from "@/components/settings";
import { requireMember } from "@/lib/auth";

export const metadata: Metadata = { title: "Your name" };

export default async function NamePage() {
  const me = await requireMember();
  return (
    <main className="page">
      <Back href="/settings" />
      <Heading sub="This is what the family sees.">Your name</Heading>
      <NameForm name={me.name} />
    </main>
  );
}
