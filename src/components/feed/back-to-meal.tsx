"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { waitingMeal } from "@/lib/waiting-meal";

/** Shown after saving a recipe, if the person came from sharing a meal. */
export function BackToMeal() {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    void waitingMeal().then((meal) => meal && setHref(meal.postId ? `/posts/${meal.postId}/edit` : "/share"));
  }, []);
  if (!href) return null;
  return (
    <Button asChild>
      <Link href={href}>Back to your meal</Link>
    </Button>
  );
}
