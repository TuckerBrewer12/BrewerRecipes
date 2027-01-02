import type { Metadata } from "next";

import { Breadcrumb } from "@/components/breadcrumb";
import { ScanRecipe } from "@/components/scan/scan-recipe";
import { peopleNames } from "@/lib/people";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Scan a recipe" };

export default async function ScanPage() {
  await requireMember();
  return (
    <div className="mx-auto max-w-[760px] has-[form_img]:max-w-none">
      <Breadcrumb here="New from photos" />
      <ScanRecipe people={await peopleNames()} />
    </div>
  );
}
