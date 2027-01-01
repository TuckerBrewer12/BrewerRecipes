"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckIcon } from "lucide-react";

import { logout, setLargeText, setMyName, setUnits } from "@/app/actions/account";
import { Sure } from "@/components/sure";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Units } from "@/lib/recipe/size";

function Two({ title, note, options, now, onPick }: { title: string; note: string; options: [string, string][]; now: string; onPick: (v: string) => Promise<void> }) {
  const [pending, startTransition] = useTransition();
  return (
    <fieldset className="flex flex-col" disabled={pending}>
      <legend className="mb-3 text-xl font-bold">{title}</legend>
      <div className="flex flex-wrap gap-3">
        {options.map(([v, label]) => (
          <label key={v} className="chip group">
            <input type="radio" name={title} checked={now === v} onChange={() => startTransition(() => onPick(v))} className="sr-only" />
            <CheckIcon aria-hidden className="hidden size-[22px] stroke-3 group-has-checked:block" />
            {label}
          </label>
        ))}
      </div>
      <p className="mt-3 text-muted-foreground">{note}</p>
    </fieldset>
  );
}

export const LetterSize = ({ big }: { big: boolean }) => (
  <Two title="Letter size" note="This changes every page right away." options={[["", "Regular"], ["big", "Bigger"]]} now={big ? "big" : ""} onPick={(v) => setLargeText(v === "big")} />
);
export const UnitsChoice = ({ units }: { units: Units }) => (
  <Two title="Amounts" note="Grams and millilitres are worked out from the cups and pounds." options={[["us", "Cups, pounds"], ["metric", "Grams, ml"]]} now={units} onPick={(v) => setUnits(v as Units)} />
);

export const SignOut = () => (
  <Sure title="Sign out?" text="You will need your phone number to come back in." yes="Sign out" no="Stay signed in" onYes={logout}>
    <Button type="button" variant="outline" className="w-full">
      Sign out
    </Button>
  </Sure>
);

export function NameForm({ name }: { name: string }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <form
      className="flex flex-col gap-4"
      action={(form) =>
        startTransition(async () => {
          const r = await setMyName(String(form.get("name")));
          setError(r.error);
          if (!r.error) router.push("/settings");
        })
      }
    >
      <Label htmlFor="name">Name</Label>
      <Input id="name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" />
      {error && <Alert kind="error" title="Not saved yet">{error}</Alert>}
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
