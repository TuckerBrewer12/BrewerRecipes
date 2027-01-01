import Link from "next/link";
import { ImageIcon } from "lucide-react";

import type { RecipeCard as Card } from "@/lib/models";
import { cn } from "@/lib/utils";

export function NoPhoto({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
      <ImageIcon aria-hidden className="size-[1.5em]" />
    </div>
  );
}

/** A row on a phone, and a tile on a computer. */
export function RecipeCard({ recipe }: { recipe: Card }) {
  const photo = "aspect-[4/3] w-[104px] shrink-0 rounded-lg sm:w-full";
  const facts = [recipe.owner?.name, recipe.timesMade > 0 && `Made ${recipe.timesMade}×`].filter(Boolean);
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="focus-outline group flex items-center gap-[0.75em] rounded-lg max-sm:py-[0.75em] sm:flex-col sm:items-stretch"
    >
      {recipe.photoPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/small-photo?path=${encodeURIComponent(recipe.photoPath)}`}
          alt=""
          loading="lazy"
          className={cn(photo, "bg-muted object-cover")}
        />
      ) : (
        <NoPhoto className={photo} />
      )}
      <div className="min-w-0">
        <h2 className="font-display text-lg leading-[1.25] group-hover:underline">{recipe.title}</h2>
        {facts.length > 0 && <p className="mt-[0.2em] text-sm text-muted-foreground">{facts.join(" · ")}</p>}
      </div>
    </Link>
  );
}
