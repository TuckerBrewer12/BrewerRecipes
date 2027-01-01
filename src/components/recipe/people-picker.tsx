"use client";

import { useState } from "react";
import { ChevronDownIcon, MinusIcon, PlusIcon } from "lucide-react";

const BUTTON = "flex min-h-[76px] w-[92px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[20px] border-2 border-input py-1.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-40 in-data-[text=large]:w-[116px]";

/** Fewer, the number, More. Tapping the number lets people jump straight to one. */
export function Stepper({ label, text, options, value, onPick }: { label: string; text: string; options: { value: number; label: string }[]; value: number; onPick: (v: number) => void }) {
  const at = options.findIndex((o) => o.value === value);
  const to = (i: number) => options[i] && onPick(options[i].value);
  // A number that is not in the list still moves to the nearest one on that side.
  const down = at >= 0 ? at - 1 : options.findLastIndex((o) => o.value < value);
  const up = at >= 0 ? at + 1 : options.findIndex((o) => o.value > value);
  return (
    <div role="group" aria-label={label} className="stepper flex items-center justify-between gap-2">
      <button type="button" className={BUTTON} disabled={down < 0} onClick={() => to(down)}>
        <MinusIcon aria-hidden className="size-[30px] stroke-3" />
        Fewer
      </button>
      <label className="relative flex min-h-14 cursor-pointer items-center gap-1 text-center text-2xl font-bold focus-within:ring-3 focus-within:ring-ring/50">
        <span aria-live="polite">{text}</span>
        <ChevronDownIcon aria-hidden className="size-6 shrink-0 stroke-[2.4]" />
        <select aria-label={label} value={value} onChange={(e) => onPick(Number(e.target.value))} className="absolute inset-0 w-full cursor-pointer appearance-none text-lg opacity-0">
          {at < 0 && <option value={value}>{text}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={BUTTON} disabled={up < 0 || up >= options.length} onClick={() => to(up)}>
        <PlusIcon aria-hidden className="size-[30px] stroke-3" />
        More
      </button>
    </div>
  );
}

export const peopleText = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
export const PEOPLE = Array.from({ length: 50 }, (_, i) => ({ value: i + 1, label: peopleText(i + 1) }));
const ANY = [{ value: 0, label: "Any number" }, ...PEOPLE];

export function PeoplePicker({ start }: { start: number | null }) {
  const [n, setN] = useState(start ?? 0);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">How many people?</h2>
      <input type="hidden" name="people" value={n || ""} />
      <Stepper label="How many people" text={n ? peopleText(n) : "Any"} options={ANY} value={n} onPick={(v) => setN(n === 0 && v === 1 ? 4 : v)} />
    </section>
  );
}
