import type { Metadata } from "next";

import { MealForm } from "@/components/feed/meal-form";
import { recipeTitles } from "@/lib/feed";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Share a meal" };

/** `?recipe=` starts with that recipe chosen, for links from a recipe's page. */
export default async function SharePage({ searchParams }: PageProps<"/share">) {
  const me = await requireMember();
  const [recipes, { recipe }] = await Promise.all([recipeTitles(), searchParams]);
  return (
    <div className="mx-auto flex max-w-[592px] flex-col gap-[1.5em]">
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">Share a meal</h1>
      <MealForm memberId={me.id} recipes={recipes} chosen={recipes.filter((r) => r.id === recipe)} />
    </div>
  );
}
