"use client";

import { useActionState, useState, useTransition } from "react";

import { addMember, removeMember, restoreRecipe, setMemberLargeText, updateMember, type AddMemberState } from "@/app/actions/admin";
import { RowText } from "@/components/back";
import { Sure } from "@/components/sure";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Fields({ id, name, phone }: { id: string; name?: string; phone?: string }) {
  return (
    <>
      <Label htmlFor={`${id}-name`}>Name</Label>
      <Input id={`${id}-name`} name="name" defaultValue={name} required maxLength={80} />
      <Label htmlFor={`${id}-phone`}>Phone number</Label>
      <Input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" defaultValue={phone} required />
    </>
  );
}

export function AddMember() {
  const [state, action, pending] = useActionState<AddMemberState, FormData>(addMember, {});
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button">Add someone</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Add someone</DialogTitle>
        <DialogDescription>They sign in with this number.</DialogDescription>
        <form action={action} className="flex flex-col gap-3">
          <Fields id="new" />
          <p role="status" className="font-semibold empty:hidden">
            {state.error ?? state.ok}
          </p>
          <Button type="submit" disabled={pending}>
            Add
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditMember({ id, name, phone, big, isMe }: { id: string; name: string; phone: string; big: boolean; isMe: boolean }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="row">
          <RowText more={phone + (big ? ", bigger letters" : "")}>{name}</RowText>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{name}</DialogTitle>
        <form
          className="flex flex-col gap-3"
          action={(form) =>
            startTransition(async () => {
              const r = await updateMember(id, String(form.get("name")), String(form.get("phone")));
              setError(r.error);
              if (r.error) return;
              const wants = form.get("big") === "on";
              if (wants !== big) await setMemberLargeText(id, wants);
              setOpen(false);
            })
          }
        >
          <Fields id={id} name={name} phone={phone} />
          <Label className="my-2 gap-3 font-normal">
            <Checkbox name="big" defaultChecked={big} />
            Bigger letters
          </Label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending}>
            Save
          </Button>
        </form>
        {!isMe && (
          <Sure title={`Remove ${name}?`} text="They will be signed out and can’t come back in. Their recipes stay." yes="Remove" no="Keep" onYes={() => removeMember(id)}>
            <Button type="button" variant="outline">
              Remove {name}
            </Button>
          </Sure>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function RestoreButton({ recipeId }: { recipeId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button variant="outline" disabled={pending} onClick={() => startTransition(() => restoreRecipe(recipeId))}>
      Bring it back
    </Button>
  );
}
