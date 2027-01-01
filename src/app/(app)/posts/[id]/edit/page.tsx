import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MealForm } from "@/components/feed/meal-form";
import { getPostToEdit, recipeTitles } from "@/lib/feed";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  const me = await requireMember();
  const [post, recipes] = await Promise.all([getPostToEdit((await params).id, me.id), recipeTitles()]);
  if (!post) notFound();
  return (
    <div className="mx-auto flex max-w-[592px] flex-col gap-[1.5em]">
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">Edit post</h1>
      <MealForm memberId={me.id} recipes={recipes} post={post} />
    </div>
  );
}
