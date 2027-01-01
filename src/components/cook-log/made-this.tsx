"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CheckIcon } from "lucide-react";

import { logCook } from "@/app/actions/cook-log";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { localDay } from "@/lib/cooked-on";
import type { RecipeRef } from "@/lib/models";

/** The button on a recipe. Afterwards the page opens again with `?just=made`, which shows CookAdded. */
export function MadeThis({ recipe }: { recipe: RecipeRef }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");
  const [day, setDay] = useState("");
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);
  const [adding, startTransition] = useTransition();
  const added = useRef(false);

  function change(opening: boolean) {
    if (adding) return;
    if (opening) {
      // Worked out now, because the page may have been open since yesterday. A note that wasn't added is kept.
      const now = localDay(new Date());
      setToday(now);
      setDay(now);
      setFailed(false);
      added.current = false;
    }
    setOpen(opening);
  }

  const add = () =>
    startTransition(async () => {
      const { id } = await logCook(recipe.id, day, note).catch(() => ({ id: null }));
      setFailed(!id);
      if (!id) return;
      added.current = true;
      setOpen(false);
      setNote("");
      router.replace(`/recipes/${recipe.id}?just=made&cook=${id}`);
    });

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button variant="butter" className="max-sm:w-full">
          <CheckIcon aria-hidden />I made this
        </Button>
      </DialogTrigger>
      <DialogContent
        title="I made this"
        description={recipe.title}
        // Going back to the button would scroll away from CookAdded, at the top of the page.
        onCloseAutoFocus={(e) => added.current && e.preventDefault()}
      >
        <form
          className="flex flex-col gap-[1.25em]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!adding) add();
          }}
        >
          {failed && (
            <Alert kind="error" title="We couldn’t add this to the cook log">
              Your note is still here, so try again.
            </Alert>
          )}
          <Field label="When">
            <Input type="date" required max={today} value={day} readOnly={adding} onChange={(e) => setDay(e.target.value)} />
          </Field>
          <div>
            <Field label="Note">
              <Textarea rows={3} maxLength={2000} placeholder="How did it turn out?" value={note} readOnly={adding} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <p className="mt-[0.4em] text-sm text-muted-foreground">Optional. Everyone sees notes on the recipe page.</p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={adding}>
              {adding ? "Adding" : "Add to cook log"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
