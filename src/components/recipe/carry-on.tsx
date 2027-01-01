"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cookingNow, type Cooking } from "@/lib/kept";

/** Shows on home, and on the recipe, when someone left in the middle of cooking. */
export function CarryOn({ recipeId }: { recipeId?: string }) {
  const [now, setNow] = useState<(Cooking & { id: string }) | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
  useEffect(() => setNow(cookingNow(recipeId)), [recipeId]);
  if (!now) return null;
  return (
    <Alert title={now.step < now.steps ? `You were on step ${now.step + 1}` : "You finished cooking"}>
      <p className="text-muted-foreground">
        {now.title} {now.sizeText}
      </p>
      <Button asChild>
        <Link href={`/cook/${now.id}?${now.size}`}>Carry on cooking</Link>
      </Button>
    </Alert>
  );
}
