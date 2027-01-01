import type { Metadata } from "next";

import { AddMember, EditMember } from "@/components/admin/member-controls";
import { Back, Heading } from "@/components/back";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/phone";
import { listMembers } from "@/lib/queries";

export const metadata: Metadata = { title: "Family members" };

export default async function MembersPage() {
  const me = await requireAdmin();
  const members = await listMembers();
  return (
    <main className="page">
      <Back href="/settings" />
      <Heading sub="Only these phone numbers can sign in.">Family members</Heading>
      <div className="flex flex-col gap-3">
        {members.map((m) => (
          <EditMember key={m.id + m.name + m.phone} id={m.id} name={m.name} phone={formatPhone(m.phone)} big={m.largeText} isMe={m.id === me.id} />
        ))}
      </div>
      <AddMember />
    </main>
  );
}
