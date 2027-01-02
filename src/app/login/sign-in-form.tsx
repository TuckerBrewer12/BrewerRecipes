"use client";

import { useActionState } from "react";

import { signIn, type SignInState } from "@/app/login/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CheckboxRow } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const PHONE_ERRORS: Partial<Record<NonNullable<SignInState["problem"]>, string>> = {
  "not-a-number": "Enter all 10 digits. Outside the US, start with + and the country code.",
  "not-on-list": "This number isn’t on the family list.",
};

export function SignInForm({ next }: { next: string }) {
  const [{ phone, remember, askPassword, problem }, action, pending] = useActionState<SignInState, FormData>(signIn, {
    phone: "",
    remember: true,
  });
  return (
    <>
      <form action={action} className="mt-8 rounded-xl border border-input p-5 text-left shadow-xs sm:p-8">
        <input type="hidden" name="next" value={next} />
        <Field label="Phone number" error={problem && PHONE_ERRORS[problem]}>
          <Input name="phone" type="tel" autoComplete="tel" placeholder="(555) 555-0123" required defaultValue={phone} />
        </Field>
        {askPassword && (
          <Field label="Password" error={problem === "wrong-password" && "That password isn’t right."} className="mt-[1em]">
            <Input name="password" type="password" autoComplete="current-password" required autoFocus />
          </Field>
        )}
        <div className="my-2">
          <CheckboxRow key={String(remember)} name="remember" defaultChecked={remember}>
            Keep me signed in on this device
          </CheckboxRow>
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Checking" : problem ? "Try again" : "Continue"}
        </Button>
      </form>
      <div className="mt-6 text-left">
        {problem === "not-on-list" ? (
          <Alert title="Need to be added?">Check the number for typos first. If it’s right, text Tucker and ask to be added.</Alert>
        ) : problem === "too-many-tries" ? (
          <Alert kind="warning" title="Too many tries">Wait 15 minutes and try again, or text Tucker for help.</Alert>
        ) : problem === "no-answer" ? (
          <Alert kind="error" title="We couldn’t check your number">
            Nothing is wrong with the number. Wait a minute and try again.
          </Alert>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            Only numbers on the family list can sign in.
            <br />
            Not working? Text Tucker to get added.
          </p>
        )}
      </div>
    </>
  );
}
