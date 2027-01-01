"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { removeMember, restoreRecipe, setMemberLargeText, undoRemoveMember } from "@/app/actions/admin";
import { AddMemberForm } from "@/components/admin/add-member-form";
import { MemberRow, memberColumns } from "@/components/admin/member-row";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DeletedRecipe } from "@/lib/admin";
import { showLargeText } from "@/lib/large-text";
import type { Member, MemberRef } from "@/lib/models";
import { cn } from "@/lib/utils";

type Notice =
  | { kind: "added"; name: string; phone: string }
  | { kind: "removed"; member: MemberRef }
  | { kind: "restored"; recipe: { id: string; title: string } }
  | { kind: "failed" };

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

export function AdminPanel({ me, members, deleted }: { me: Member; members: Member[]; deleted: DeletedRecipe[] }) {
  const [notice, setNotice] = useState<Notice>();
  const [pending, startTransition] = useTransition();

  // The notice is at the top, and the button that caused it may be far down the page.
  useEffect(() => {
    if (notice) window.scrollTo(0, 0);
  }, [notice]);

  const run = (change: () => Promise<{ done: boolean }>, then?: Notice) =>
    startTransition(async () => {
      const { done } = await change().catch(() => ({ done: false }));
      setNotice(done ? then : { kind: "failed" });
    });

  const inOrder = [...members.filter((m) => m.id === me.id), ...members.filter((m) => m.id !== me.id)];

  return (
    <div className="mx-auto flex max-w-[952px] flex-col gap-[1.5em]">
      <div className="empty:hidden">
        {notice?.kind === "added" && (
          <Alert kind="success" title={`${notice.name} can sign in now`}>
            Text them the website address. {notice.phone} is all that’s needed to sign in.
          </Alert>
        )}
        {notice?.kind === "removed" && (
          <Alert kind="success" title={`${notice.member.name} was removed`}>
            <p>Their recipes and posts are still here.</p>
            <Button variant="outline" className="mt-3" disabled={pending} onClick={() => run(() => undoRemoveMember(notice.member.id))}>
              Undo
            </Button>
          </Alert>
        )}
        {notice?.kind === "restored" && (
          <Alert kind="success" title={`${notice.recipe.title} is back in the library`}>
            <p>Everyone can see it again.</p>
            <Button asChild variant="outline" className="mt-3">
              <Link href={`/recipes/${notice.recipe.id}`}>Open the recipe</Link>
            </Button>
          </Alert>
        )}
        {notice?.kind === "failed" && (
          <Alert kind="error" title="That didn’t work">
            Nothing was changed. Check your connection and try again.
          </Alert>
        )}
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Admin</h1>
        <p className="mt-[0.4em] text-muted-foreground">
          {members.some((m) => m.isAdmin && m.id !== me.id) ? "Only admins can see this page." : "Only you can see this page."}
        </p>
      </div>

      <section className="@container">
        <h2 className="mb-[0.75em] text-lg leading-[1.3] font-semibold">Members</h2>
        <AddMemberForm onAdded={({ name, phone }) => setNotice({ kind: "added", name, phone })} />
        <div aria-hidden className={cn(memberColumns, "hidden pb-[0.6em] text-sm font-medium text-muted-foreground @[40rem]:grid")}>
          <span>Name</span>
          <span>Phone number</span>
          <span>Large text</span>
        </div>
        <ul>
          {inOrder.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              pending={pending}
              onLargeText={(on) =>
                run(async () => {
                  const result = await setMemberLargeText(member.id, on);
                  if (result.done && member.id === me.id) showLargeText(on);
                  return result;
                })
              }
              onRemove={member.id === me.id ? undefined : () => run(() => removeMember(member.id), { kind: "removed", member })}
            />
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-[0.75em] text-lg leading-[1.3] font-semibold">Deleted recipes</h2>
        {deleted.length === 0 ? (
          <p className="text-muted-foreground">No deleted recipes.</p>
        ) : (
          <ul className="border-b">
            {deleted.map((recipe) => (
              <li key={recipe.id} className="flex items-center gap-[0.75em] border-t py-[0.75em]">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-[1.25] break-words">{recipe.title}</p>
                  <p className="mt-[0.15em] text-sm text-muted-foreground">
                    Deleted {recipe.deletedBy && `by ${recipe.deletedBy}, `}
                    {day.format(new Date(recipe.deletedAt))}
                  </p>
                </div>
                <Button
                  variant="outline"
                  disabled={pending}
                  aria-label={`Restore ${recipe.title}`}
                  onClick={() => run(() => restoreRecipe(recipe.id), { kind: "restored", recipe })}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
