import type { Metadata } from "next";
import { CheckIcon } from "lucide-react";

import { Back } from "@/components/back";
import { PeoplePicker } from "@/components/recipe/people-picker";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { requireMember } from "@/lib/auth";
import { listPeople } from "@/lib/queries";
import { MEALS, TASTES } from "@/lib/recipe/facts";

export const metadata: Metadata = { title: "Find a recipe" };

function Pick({ title, name, options, now }: { title: string; name: string; options: [value: string, label: string][]; now?: string }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-xl font-bold">{title}</legend>
      <div className="flex flex-wrap gap-x-2 gap-y-3">
        {[["", "Any"], ...options].map(([value, label]) => (
          <label key={value} className="chip group">
            <input type="radio" name={name} value={value} defaultChecked={(now ?? "") === value} className="sr-only" />
            <CheckIcon aria-hidden className="hidden size-[22px] stroke-3 group-has-checked:block" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default async function FindPage(props: PageProps<"/find">) {
  await requireMember();
  const [sp, people] = await Promise.all([props.searchParams, listPeople()]);
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const same = (v: string): [string, string] => [v, v];
  return (
    <main className="page">
      <Back href="/recipes" />
      <h1 className="sr-only">Find a recipe</h1>
      <form action="/recipes" className="flex flex-col gap-6">
        {str("q") && <input type="hidden" name="q" value={str("q")} />}
        <input type="hidden" name="all" value="1" />
        <PeoplePicker start={Number(str("people")) || null} />
        <Pick title="Meal" name="meal" options={Object.keys(MEALS).map(same)} now={str("meal")} />
        <Pick title="Taste" name="taste" options={TASTES.map(same)} now={str("taste")} />
        <Pick title="Time" name="time" options={[["quick", "Under 1 hour"]]} now={str("time")} />
        {people.length > 0 && (
          <label className="flex flex-col gap-3 text-xl font-bold">
            Whose recipe?
            <NativeSelect name="owner" defaultValue={str("owner") ?? ""} className="font-normal">
              <option value="">Anyone’s</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <Button type="submit">Show recipes</Button>
      </form>
    </main>
  );
}
