import type { Metadata } from "next";

import { BulkScan } from "@/components/recipe/bulk-scan";
import { requireMember } from "@/lib/auth";
import { listPeople } from "@/lib/queries";

export const metadata: Metadata = { title: "Scan recipes" };

export default async function ScanPage() {
  const me = await requireMember();
  const people = await listPeople();
  return (
    <main className="mx-auto max-w-[58rem] px-[16px] pt-6 pb-16 sm:px-6 sm:pt-8">
      <BulkScan people={people.map((p) => p.name)} storageKey={`scan-queue:${me.id}`} />
    </main>
  );
}
