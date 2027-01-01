"use client";

import { useState } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

const NEW = "new person";

export function PersonSelect({
  label,
  people,
  value,
  onChange,
}: {
  label: string;
  people: string[];
  value: string;
  onChange: (name: string) => void;
}) {
  const [typing, setTyping] = useState(false);
  const names = !typing && value && !people.includes(value) ? [value, ...people] : people;
  return (
    <div className="flex flex-col gap-[1em]">
      <Field label={label}>
        <NativeSelect
          value={typing ? NEW : value}
          onChange={(e) => {
            const isNew = e.target.value === NEW;
            setTyping(isNew);
            onChange(isNew ? "" : e.target.value);
          }}
        >
          <option value="">Choose a person</option>
          {names.map((n) => (
            <option key={n}>{n}</option>
          ))}
          <option value={NEW}>Someone else</option>
        </NativeSelect>
      </Field>
      {typing && (
        <Field label="Their name">
          <Input value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" autoFocus />
        </Field>
      )}
    </div>
  );
}
