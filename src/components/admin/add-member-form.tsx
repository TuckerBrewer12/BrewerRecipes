"use client";

import { useActionState } from "react";
import { PlusIcon } from "lucide-react";

import { addMember, type AddMemberState } from "@/app/actions/admin";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function AddMemberForm({ onAdded }: { onAdded: (added: { name: string; phone: string }) => void }) {
  const [state, action, pending] = useActionState<AddMemberState, FormData>(
    async (before, form) => {
      const next = await addMember(before, form).catch(() => ({
        name: String(form.get("name")),
        phone: String(form.get("phone")),
        failed: true,
      }));
      if ("added" in next && next.added) onAdded(next.added);
      return next;
    },
    { name: "", phone: "" },
  );
  return (
    <form
      action={action}
      noValidate
      className="mb-[1.25em] flex flex-col gap-[1em] rounded-xl border border-input p-[16px] shadow-xs @[40rem]:flex-row @[40rem]:flex-wrap @[40rem]:items-start @[40rem]:p-[24px]"
    >
      <Field label="Name" error={state.nameProblem} className="min-w-0 @[40rem]:flex-1">
        <Input name="name" placeholder="Cousin Sam" autoComplete="off" defaultValue={state.name} />
      </Field>
      <Field label="Phone number" error={state.phoneProblem} className="min-w-0 @[40rem]:flex-1">
        <Input name="phone" type="tel" placeholder="(555) 555-0123" autoComplete="off" defaultValue={state.phone} />
      </Field>
      <Button type="submit" disabled={pending} className="@[40rem]:mt-[1.9em]">
        <PlusIcon aria-hidden />
        {pending ? "Adding" : "Add member"}
      </Button>
      {state.failed && (
        <Alert kind="error" title="We couldn’t add them">
          Check your connection and try again.
        </Alert>
      )}
    </form>
  );
}
