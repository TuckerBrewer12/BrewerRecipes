import type { Metadata } from "next";
import { Trash2Icon, UserIcon, UsersIcon } from "lucide-react";

import { Heading, RowLink } from "@/components/back";
import { LetterSize, SignOut, UnitsChoice } from "@/components/settings";
import { requireMember } from "@/lib/auth";
import { getUnits } from "@/lib/units";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [me, units] = await Promise.all([requireMember(), getUnits()]);
  return (
    <main className="page">
      <Heading>Settings</Heading>
      <LetterSize big={me.largeText} />
      <UnitsChoice units={units} />
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">You</h2>
        <RowLink href="/settings/name" icon={<UserIcon />} more="Change your name">
          {me.name}
        </RowLink>
      </section>
      {me.isAdmin && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">For the person in charge</h2>
          <RowLink href="/admin" icon={<UsersIcon />}>
            Family members
          </RowLink>
          <RowLink href="/admin/deleted" icon={<Trash2Icon />}>
            Deleted recipes
          </RowLink>
        </section>
      )}
      <SignOut />
    </main>
  );
}
