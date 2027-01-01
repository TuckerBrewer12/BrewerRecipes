"use client";

import Link from "next/link";

import { CardRow } from "@/components/recipe/cards";
import { Button } from "@/components/ui/button";
import type { Card } from "@/lib/recipe/cards";
import { useSaved } from "@/lib/saved";

export function SavedList({ memberId, cards }: { memberId: string; cards: Card[] }) {
  const { ids } = useSaved(memberId);
  if (!ids) return null;
  const list = ids.flatMap((id) => cards.find((c) => c.id === id) ?? []);
  if (list.length === 0)
    return (
      <div className="flex flex-col gap-6">
        <p className="text-lg">Nothing here yet. When you like a recipe, tap Save at the top of it. It will wait for you here.</p>
        <Button asChild>
          <Link href="/recipes?all=1">Find a recipe</Link>
        </Button>
      </div>
    );
  return (
    <ul className="flex flex-col gap-6">
      {list.map((c) => (
        <li key={c.id}>
          <CardRow card={c} />
        </li>
      ))}
    </ul>
  );
}
