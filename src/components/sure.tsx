"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** Asks before something that is hard to undo. */
export function Sure({ title, text, yes, no, onYes, children }: { title: string; text: string; yes: React.ReactNode; no: string; onYes: () => Promise<{ error?: string } | void>; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{error ?? text}</DialogDescription>
        <div className="flex flex-col gap-3">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            {no}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await onYes();
                if (r?.error) setError(r.error);
                else setOpen(false);
              })
            }
          >
            {yes}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
