"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";

import { deleteRecipe } from "@/app/actions/recipes";
import { RecipeForm } from "@/components/recipe/recipe-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import type { RecipeDraft } from "@/lib/models";
import type { Editing } from "@/lib/recipe/save";

export function EditRecipe({ editing, initial, people, cards }: { editing: Editing; initial: RecipeDraft; people: string[]; cards: string[] }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      setFailed(false);
      const { done } = await deleteRecipe(editing.id).catch(() => ({ done: false }));
      if (done) router.replace("/recipes");
      else setFailed(true);
    });

  return (
    <>
      <RecipeForm
        heading="Edit recipe"
        editing={editing}
        initial={initial}
        people={people}
        cards={cards}
        onSaved={() => router.push(`/recipes/${editing.id}?just=edited`)}
      />
      <div className="mt-[1.75em] flex flex-col gap-[1em] border-t pt-[1.25em]">
        {failed && (
          <Alert kind="error" title="We couldn’t delete this recipe">
            Nothing was changed. Check your connection and try again.
          </Alert>
        )}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" disabled={pending} className="sm:self-start">
              <Trash2Icon aria-hidden />
              Delete recipe
            </Button>
          </DialogTrigger>
          <DialogContent
            title={`Delete ${initial.title}?`}
            description="It will disappear from the library for everyone. An admin can bring it back from the Admin page."
          >
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep it</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive" onClick={remove}>
                  Delete recipe
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
