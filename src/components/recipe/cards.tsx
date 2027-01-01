import Link from "next/link";

import { Photo } from "@/components/photo";
import { smallPhotoUrl } from "@/lib/small-photo";
import type { Card } from "@/lib/recipe/cards";
import { timeText } from "@/lib/recipe/facts";
import { possessive } from "@/lib/utils";

/** "2 hours, feeds 8" */
export function facts(c: Pick<Card, "mins" | "people" | "makes">) {
  const s = [timeText(c.mins), c.people ? `feeds\u00a0${c.people}` : c.makes && `makes ${c.makes.replace(/^makes\s+/i, "")}`].filter(Boolean).join(", ");
  return s && s[0].toUpperCase() + s.slice(1);
}

function forPeople(c: Card, people: number) {
  if (!c.people) return [facts(c)];
  if (c.people === people) return [timeText(c.mins), `Feeds ${people} as written`];
  return [timeText(c.mins), `Written for ${c.people}. We ${people > c.people ? "raise" : "lower"} the amounts.`];
}

export function BigCard({ card }: { card: Card }) {
  return (
    <Link href={`/recipes/${card.id}`} className="flex flex-col gap-4">
      <Photo src={smallPhotoUrl(card.photoPath)} className="h-[184px] w-full rounded-[24px] sm:h-64" eager />
      <span className="flex flex-col gap-1">
        <span className="text-[1.3rem] leading-tight font-semibold">{card.title}</span>
        <span className="text-muted-foreground">{facts(card)}</span>
      </span>
    </Link>
  );
}

export function CardRow({ card, people, whose }: { card: Card; people?: number; whose?: boolean }) {
  const lines = [whose && card.owner ? `${possessive(card.owner.name)} recipe` : null, ...(people ? forPeople(card, people) : [facts(card)])].filter(Boolean);
  return (
    <Link href={`/recipes/${card.id}${people && card.people ? `?people=${people}` : ""}`} className="flex items-center gap-4">
      <Photo src={smallPhotoUrl(card.photoPath)} className="size-[92px] shrink-0 rounded-[20px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xl font-semibold">{card.title}</span>
        {lines.map((l) => (
          <span key={l} className="text-[1rem] leading-[1.3] text-muted-foreground">
            {l}
          </span>
        ))}
      </span>
    </Link>
  );
}
