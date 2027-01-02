"use client";

import { CameraIcon, PencilIcon, SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { RecipeRef } from "@/lib/models";

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}\s]/gu, "");

/** `onAddFirst` is for a recipe that isn't on the site. It gets the page to go to. */
export function RecipePicker({
  recipes,
  chosen,
  search,
  onSearch,
  onChange,
  onAddFirst,
}: {
  recipes: RecipeRef[];
  chosen: RecipeRef[];
  search: string;
  onSearch: (text: string) => void;
  onChange: (chosen: RecipeRef[]) => void;
  onAddFirst: (href: string) => void;
}) {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const found = words.length > 0 ? recipes.filter((r) => words.every((w) => plain(r.title).includes(w))) : [];
  const matches = found.filter((r) => !chosen.some((c) => c.id === r.id)).slice(0, 6);

  const choose = (recipe: RecipeRef) => {
    onChange([...chosen, recipe]);
    onSearch("");
  };

  return (
    <div>
      <div className="relative">
        <Field label="What did you make?">
          <Input
            value={search}
            placeholder="Search recipes…"
            autoComplete="off"
            enterKeyHint="search"
            className="pl-[2.2em]"
            onChange={(e) => onSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // or the meal would be posted
              if (matches.length === 1) choose(matches[0]);
            }}
          />
        </Field>
        <SearchIcon aria-hidden className="pointer-events-none absolute bottom-[max(0.75em,15px)] left-[0.65em] size-[1em] text-muted-foreground" />
      </div>

      {matches.length > 0 && (
        <ul aria-label="Recipes found" className="mt-[0.5em] rounded-xl border border-input p-1.5">
          {matches.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="focus-outline flex min-h-[48px] w-full cursor-pointer items-center rounded-md px-[0.75em] text-left font-medium hover:bg-accent"
                onClick={() => choose(r)}
              >
                {r.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      {chosen.length > 0 && (
        <ul aria-label="Recipes you made" className="mt-[0.5em]">
          {chosen.map((r) => (
            <li key={r.id} className="flex items-center gap-[0.5em] border-b py-[0.25em]">
              <span className="min-w-0 flex-1 font-display text-lg leading-[1.25]">{r.title}</span>
              <Button
                type="button"
                variant="ghost"
                className="-mr-[0.5em] px-[0.5em]"
                aria-label={`Remove ${r.title}`}
                onClick={() => onChange(chosen.filter((c) => c.id !== r.id))}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {words.length > 0 && found.length === 0 && (
        <div className="mt-[0.75em] rounded-xl border border-input p-[16px]">
          <p className="font-medium wrap-anywhere">“{search.trim()}” isn’t on the site yet</p>
          <p className="mt-[0.2em] mb-[0.75em] text-sm text-muted-foreground">Add the recipe now and come back, or post without it.</p>
          <div className="flex flex-col gap-[0.5em] sm:flex-row">
            <Button type="button" variant="outline" onClick={() => onAddFirst("/recipes/new/scan")}>
              <CameraIcon aria-hidden />
              Scan the recipe
            </Button>
            <Button type="button" variant="outline" onClick={() => onAddFirst("/recipes/new")}>
              <PencilIcon aria-hidden />
              Type it in
            </Button>
          </div>
          <p className="mt-[0.75em] text-sm text-muted-foreground">Your photos and caption will be waiting here.</p>
        </div>
      )}
    </div>
  );
}
