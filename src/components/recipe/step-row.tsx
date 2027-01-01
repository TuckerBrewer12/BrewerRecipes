"use client";

import { useState } from "react";
import { PlusIcon, Trash2Icon, XIcon } from "lucide-react";

import { CheckNote } from "@/components/recipe/check-note";
import { Button } from "@/components/ui/button";
import { CheckboxRow } from "@/components/ui/checkbox";
import { DashedButton } from "@/components/ui/dashed-button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { ingredientLine, type IngredientDraft, type StepDraft } from "@/lib/models";

type Props = {
  step: StepDraft;
  number: number;
  ingredients: IngredientDraft[];
  earlier: StepDraft[];
  onChange: (patch: Partial<StepDraft>) => void;
  onRemove: () => void;
};

export function StepRow({ step, number, ingredients, earlier, onChange, onRemove }: Props) {
  const [picking, setPicking] = useState(false);
  const chips = step.uses.flatMap((key) => {
    const at = earlier.findIndex((s) => s.key === key);
    const label = at >= 0 ? `Step ${at + 1}` : ingredients.find((i) => i.key === key)?.name.trim();
    return label ? [{ key, label }] : [];
  });

  return (
    <div className="flex flex-col gap-[0.5em] border-t pt-[0.5em] pb-[0.9em]">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Step {number}</h3>
        <Button type="button" variant="ghost" size="icon" aria-label={`Remove step ${number}`} className="-mr-2.5 w-[48px]" onClick={onRemove}>
          <Trash2Icon aria-hidden />
        </Button>
      </div>
      <Field label={`Step ${number} text`} hideLabel>
        <Textarea
          rows={1}
          value={step.text}
          className={step.uncertain ? "min-h-[48px] border-2 border-warning" : "min-h-[48px]"}
          onChange={(e) => onChange({ text: e.target.value, uncertain: null })}
        />
      </Field>
      <CheckNote reason={step.uncertain} />
      <div className="flex flex-wrap items-center gap-[0.4em] text-sm">
        <span className="mr-[0.25em] text-muted-foreground">Uses</span>
        {chips.map(({ key, label }) => (
          <span key={key} className="inline-flex min-h-[48px] max-w-full items-center rounded-md border border-input pl-[0.7em] font-medium">
            <span className="min-w-0 truncate">{label}</span>
            <button
              type="button"
              aria-label={`Remove ${label} from step ${number}`}
              className="focus-outline flex h-[48px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              onClick={() => onChange({ uses: step.uses.filter((u) => u !== key) })}
            >
              <XIcon aria-hidden className="size-[1em]" />
            </button>
          </span>
        ))}
        <DashedButton aria-label={`Add what step ${number} uses`} onClick={() => setPicking(true)}>
          <PlusIcon aria-hidden />
          Add
        </DashedButton>
      </div>
      <Dialog open={picking} onOpenChange={setPicking}>
        {picking && (
          <UsesDialog
            step={step}
            number={number}
            ingredients={ingredients.filter((i) => i.name.trim())}
            earlier={earlier}
            onCancel={() => setPicking(false)}
            onDone={(uses) => {
              onChange({ uses });
              setPicking(false);
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function UsesDialog({
  step,
  number,
  ingredients,
  earlier,
  onDone,
  onCancel,
}: Pick<Props, "step" | "number" | "ingredients" | "earlier"> & { onDone: (uses: string[]) => void; onCancel: () => void }) {
  const [uses, setUses] = useState(step.uses);
  const row = (key: string, label: string) => (
    <CheckboxRow
      key={key}
      checked={uses.includes(key)}
      onCheckedChange={(on) => setUses(on ? [...uses, key] : uses.filter((u) => u !== key))}
    >
      {label}
    </CheckboxRow>
  );
  return (
    <DialogContent title={`What does step ${number} use?`} description={step.text || "Pick everything that goes into this step."}>
      {earlier.length > 0 && (
        <section className="border-t pt-[0.75em]">
          <h3 className="font-medium">Earlier steps</h3>
          {earlier.map((s, i) => row(s.key, [`Step ${i + 1}`, s.text].filter(Boolean).join(": ")))}
        </section>
      )}
      {ingredients.length > 0 && (
        <section className="border-t pt-[0.75em]">
          <h3 className="font-medium">Ingredients</h3>
          {ingredients.map((i) => row(i.key, ingredientLine({ ...i, note: "" })))}
        </section>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" onClick={() => onDone(uses)}>
          Done
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
