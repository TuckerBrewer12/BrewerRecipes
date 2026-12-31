"use client";

import { useOptimistic, useTransition } from "react";
import { MessageSquareIcon } from "lucide-react";

import { toggleReaction } from "@/app/actions/posts";
import { REACTIONS, type Reaction } from "@/lib/models";
import { cn } from "@/lib/utils";

export function Reactions({
  postId,
  meId,
  reactions,
  commentCount,
}: {
  postId: string;
  meId: string;
  reactions: Reaction[];
  commentCount: number;
}) {
  const [, startTransition] = useTransition();
  const [optimistic, toggle] = useOptimistic(reactions, (state, emoji: Reaction["emoji"]) => {
    const others = state.filter((r) => r.emoji !== emoji || r.memberId !== meId);
    return others.length < state.length ? others : [...state, { emoji, memberId: meId }];
  });
  const tallies = REACTIONS.map((emoji) => {
    const from = optimistic.filter((r) => r.emoji === emoji);
    return { emoji, count: from.length, mine: from.some((r) => r.memberId === meId) };
  });

  return (
    <div className="-mx-1 flex items-center gap-1 border-t pt-2.5">
      {tallies.map((r) => (
        <button
          key={r.emoji}
          type="button"
          aria-pressed={r.mine}
          aria-label={`${r.emoji} ${r.count}`}
          onClick={() =>
            startTransition(async () => {
              toggle(r.emoji);
              await toggleReaction(postId, r.emoji);
            })
          }
          className={cn(
            "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm transition-colors hover:bg-accent",
            r.mine && "bg-muted",
          )}
        >
          <span aria-hidden>{r.emoji}</span>
          {r.count > 0 && <span className="text-muted-foreground tabular-nums">{r.count}</span>}
        </button>
      ))}
      <span className="ml-auto inline-flex items-center gap-1.5 px-1 text-sm text-muted-foreground">
        <MessageSquareIcon className="size-4" />
        <span className="tabular-nums">{commentCount}</span>
        <span className="sr-only">comments</span>
      </span>
    </div>
  );
}
