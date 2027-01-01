"use client";

import { useState, useTransition } from "react";
import { CheckIcon } from "lucide-react";

import { logCook } from "@/app/actions/recipes";
import { RowText } from "@/components/back";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function MadeThis({ recipeId, title }: { recipeId: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="row">
          <CheckIcon />
          <RowText>I made this</RowText>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>You made {title}</DialogTitle>
          <DialogDescription>The family will see that you made it, and your note.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="cook-note">Note, if you like</Label>
            <Textarea
              id="cook-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Used half the sugar. Still great."
              rows={3}
              maxLength={1000}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cook-date">When</Label>
            <Input id="cook-date" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)}  />
          </div>
        </div>
        {error && (
          <Alert kind="error" title={error} />
        )}
        <DialogFooter>
          <Button
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await logCook({ recipeId, note, cookedOn: date || undefined }).catch(() => ({ error: "Couldn’t save. Try again." }));
                setError(result.error ?? null);
                if (result.error) return;
                setNote("");
                setOpen(false);
              })
            }
          >
            Save
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Not now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
