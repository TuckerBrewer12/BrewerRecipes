import Link from "next/link";

import { When } from "@/components/when";
import type { CookLog } from "@/lib/models";

/** `who` names the cook on each one. A profile leaves it out, because they are all the same person's. */
export function CookList({ cooks, who = false }: { cooks: CookLog[]; who?: boolean }) {
  return (
    <ul>
      {cooks.map((c) => (
        <li key={c.id} className="relative border-b py-[0.85em]">
          {who && (
            <p className="leading-[1.4]">
              {/* Above the recipe's link, which covers the whole row. The padding makes it easier to tap. */}
              <Link href={`/members/${c.member.id}`} className="focus-outline relative z-10 -my-[0.5em] inline-block rounded-sm py-[0.5em] font-medium hover:underline">
                {c.member.name}
              </Link>{" "}
              made
            </p>
          )}
          <Link href={`/recipes/${c.recipe.id}`} className="focus-outline rounded-sm font-display text-lg leading-[1.3] after:absolute after:inset-0 hover:underline">
            {c.recipe.title}
          </Link>
          <p className="mt-[0.15em] text-sm text-muted-foreground">
            <When at={c.cookedOn} weekday={who} />
          </p>
          {c.note && <p className="mt-[0.2em] wrap-anywhere whitespace-pre-line">{c.note}</p>}
        </li>
      ))}
    </ul>
  );
}
