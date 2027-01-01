"use client";

import { useOptimistic, startTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { Member } from "@/lib/models";
import { formatPhone } from "@/lib/sign-in/phone";
import { cn } from "@/lib/utils";

/** Shared with the headings above the rows. On a phone each member is a small block instead. */
export const memberColumns = "@[40rem]:grid-cols-[1.4fr_1.2fr_0.8fr_8rem] @[40rem]:gap-x-[1rem]";

export function MemberRow({
  member,
  pending,
  onLargeText,
  onRemove,
}: {
  member: Member;
  pending: boolean;
  onLargeText: (on: boolean) => void;
  /** Left out for the admin who is looking: nobody can remove themselves. */
  onRemove?: () => void;
}) {
  const [large, setLarge] = useOptimistic(member.largeText);
  return (
    <li className={cn(memberColumns, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[0.5em] border-t py-[0.7em]")}>
      <p className="min-w-0 break-words">
        <span className="font-medium">{member.name}</span>
        {member.isAdmin && <span className="text-muted-foreground"> · Admin</span>}
      </p>
      <p className="text-muted-foreground @max-[40rem]:col-start-1">{formatPhone(member.phone)}</p>
      <label className="flex min-h-[48px] cursor-pointer items-center justify-between @max-[40rem]:col-span-2">
        <span className="@[40rem]:sr-only">Large text</span>
        <Switch
          aria-label={`Large text for ${member.name}`}
          checked={large}
          disabled={pending}
          onCheckedChange={(on) =>
            startTransition(() => {
              setLarge(on);
              onLargeText(on);
            })
          }
        />
      </label>
      <div className="flex justify-end @max-[40rem]:col-start-2 @max-[40rem]:row-span-2 @max-[40rem]:row-start-1">
        {onRemove && (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={pending} aria-label={`Remove ${member.name}`}>
                Remove
              </Button>
            </DialogTrigger>
            <DialogContent
              title={`Remove ${member.name}?`}
              description="They’ll be signed out and can’t sign back in. Their recipes, posts and comments stay on the site."
            >
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Keep</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="destructive" className="h-auto min-h-[max(2.5em,48px)] py-[0.4em] whitespace-normal" onClick={onRemove}>
                    Remove {member.name}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </li>
  );
}
