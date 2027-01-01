import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ReadAloud } from "@/components/aloud/read-aloud";
import { Breadcrumb } from "@/components/breadcrumb";
import { peopleNames } from "@/lib/people";
import { requireMember } from "@/lib/sign-in/current-member";
import { canReadAloud } from "@/lib/voice";

export const metadata: Metadata = { title: "Read a recipe aloud" };

export default async function ReadAloudPage() {
  await requireMember();
  const [ready, people] = await Promise.all([canReadAloud(), peopleNames()]);
  if (!ready) redirect("/recipes/new");
  return (
    <div className="mx-auto max-w-[760px] has-[form_[data-heard]]:max-w-none">
      <Breadcrumb here="Read aloud" />
      <ReadAloud people={people} />
    </div>
  );
}
