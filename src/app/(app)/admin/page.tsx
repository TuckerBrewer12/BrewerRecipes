import type { Metadata } from "next";

import { AdminPanel } from "@/components/admin/admin-panel";
import { listDeletedRecipes, listMembers } from "@/lib/admin";
import { requireAdmin } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const me = await requireAdmin();
  const [members, deleted] = await Promise.all([listMembers(), listDeletedRecipes()]);
  return <AdminPanel me={me} members={members} deleted={deleted} />;
}
