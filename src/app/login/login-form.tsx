"use client";

import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [phone, setPhone] = useState("");
  return (
    <form action={action} className="flex flex-col gap-6">
      {state.error && (
        <Alert kind="error" title={state.title ?? "That did not work"}>
          <p id="phone-error" className="text-muted-foreground">
            {state.error}
          </p>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        <Label htmlFor="phone">Phone number</Label>
        <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required aria-describedby={state.error ? "phone-error" : undefined} />
      </div>
      <Label className="gap-3 font-normal">
        <Checkbox name="remember" defaultChecked />
        Keep me signed in
      </Label>
      <Button type="submit" disabled={pending}>
        {pending ? "Checking…" : state.error ? "Try again" : "Sign in"}
      </Button>
    </form>
  );
}
