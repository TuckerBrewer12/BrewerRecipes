"use client";

import { useOptimistic, useState, useTransition } from "react";
import { SmileIcon } from "lucide-react";

import { setReaction } from "@/app/actions/posts";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { REACTIONS, type Reaction } from "@/lib/models";
import { cn } from "@/lib/utils";

const NAMES: Record<Reaction["emoji"], string> = { "❤️": "Love it", "😋": "Yum", "👏": "Well done" };

export function Reactions({ postId, meId, reactions }: { postId: string; meId: string; reactions: Reaction[] }) {
  const [, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [shown, change] = useOptimistic(reactions, (now, { emoji, on }: { emoji: Reaction["emoji"]; on: boolean }) => {
    const others = now.filter((r) => r.emoji !== emoji || r.memberId !== meId);
    return on ? [...others, { emoji, memberId: meId }] : others;
  });
  const isMine = (emoji: Reaction["emoji"]) => shown.some((r) => r.emoji === emoji && r.memberId === meId);

  const toggle = (emoji: Reaction["emoji"]) =>
    startTransition(async () => {
      const on = !isMine(emoji);
      change({ emoji, on });
      const done = await setReaction(postId, emoji, on).catch(() => ({ ok: false }));
      setFailed(!done.ok);
    });

  return (
    <div className="flex flex-col gap-[0.5em] border-t pt-[0.625em]">
      <div className="flex flex-wrap items-center gap-[0.25em]">
        {REACTIONS.map((emoji) => {
          const count = shown.filter((r) => r.emoji === emoji).length;
          if (count === 0) return null;
          return (
            <button
              key={emoji}
              type="button"
              aria-pressed={isMine(emoji)}
              aria-label={`${NAMES[emoji]}, ${count}`}
              onClick={() => toggle(emoji)}
              className={cn(
                "focus-outline inline-flex h-[48px] min-w-[48px] cursor-pointer items-center justify-center gap-[0.35em] rounded-md px-[0.55em] hover:bg-accent",
                isMine(emoji) && "bg-muted",
              )}
            >
              <span aria-hidden>{emoji}</span>
              <span className="text-muted-foreground">{count}</span>
            </button>
          );
        })}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="px-[0.5em]">
              <SmileIcon aria-hidden />
              React
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[12em]">
            {REACTIONS.map((emoji) => (
              <DropdownMenuItem key={emoji} onSelect={() => toggle(emoji)}>
                <span aria-hidden>{emoji}</span>
                {isMine(emoji) ? `Undo “${NAMES[emoji]}”` : NAMES[emoji]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {failed && <Alert kind="error" title="That didn’t save. Try again." />}
    </div>
  );
}
