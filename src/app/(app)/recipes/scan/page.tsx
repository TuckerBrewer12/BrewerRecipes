import type { Metadata } from "next";

import { BulkScan } from "@/components/recipe/bulk-scan";
import { Alert } from "@/components/ui/alert";
import { requireMember } from "@/lib/auth";
import { hasKey } from "@/lib/keys";
import { listPeople } from "@/lib/queries";

export const metadata: Metadata = { title: "Scan recipes" };

export default async function ScanPage() {
  const me = await requireMember();
  const [people, scans] = await Promise.all([listPeople(), hasKey("ANTHROPIC_API_KEY")]);
  return (
    <main className="page">
      {!scans && (
        <Alert kind="warning" title="Reading photos isn’t connected yet">
          <p>We can keep your photo, but we can’t read the recipe from it yet. You can type it in next to the photo.</p>
        </Alert>
      )}
      <BulkScan people={people.map((p) => p.name)} storageKey={`scan-queue:${me.id}`} />
    </main>
  );
}
