"use client";

import { useState, useTransition } from "react";

import type { Done } from "@/app/actions/posts";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter } from "@/components/ui/dialog";

/** Asks first, and stays open with a message if it couldn't be deleted. */
export function DeleteDialog({
  open,
  onOpenChange,
  what,
  description,
  onDelete,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  what: "post" | "comment";
  description: string;
  onDelete: () => Promise<Done>;
  onDeleted?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [deleting, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const done = await onDelete().catch(() => ({ ok: false }));
      setFailed(!done.ok);
      if (!done.ok) return;
      onOpenChange(false);
      onDeleted?.();
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`Delete this ${what}?`} description={description}>
        {failed && <Alert kind="error" title={`We couldn’t delete this ${what}. Try again.`} />}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button variant="destructive" disabled={deleting} onClick={remove}>
            {deleting ? "Deleting" : `Delete ${what}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
