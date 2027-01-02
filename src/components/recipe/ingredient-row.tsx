"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, PlusIcon, Trash2Icon, Undo2Icon } from "lucide-react";

import { CheckNote } from "@/components/recipe/check-note";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { IngredientDraft, Reading } from "@/lib/models";
import { cn } from "@/lib/utils";

const WIDE_COLUMNS = "@[40rem]:grid-cols-[auto_5.25em_5em_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_auto]";

export function IngredientRow({
  ingredient,
  number,
  onChange,
  onMove,
  onRemove,
  onPick,
  onUndo,
}: {
  ingredient: IngredientDraft;
  number: number;
  onChange: (patch: Partial<IngredientDraft>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  onPick?: (reading: Reading) => void;
  /** Set on the last line that a picked reading put here. */
  onUndo?: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const mark = ingredient.uncertain ? "border-2 border-warning" : undefined;
  const showBrand = showAll || !!ingredient.brand;
  const showNote = showAll || !!ingredient.note;

  const input = (key: "quantity" | "unit" | "name" | "brand" | "note", label: string, className?: string) => (
    <Field label={`${label}, ingredient ${number}`} hideLabel className={cn("min-w-0", className)}>
      <Input
        value={ingredient[key] ?? ""}
        placeholder={label}
        autoComplete="off"
        className={mark}
        onChange={(e) => onChange({ [key]: e.target.value })}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-[0.4em] border-t py-[0.75em] @[40rem]:border-0 @[40rem]:py-[0.25em]">
      {ingredient.section != null && (
        <Field label="Section name" className="mb-[0.4em]">
          <Input
            value={ingredient.section}
            placeholder="For the crust"
            className="font-semibold"
            onChange={(e) => onChange({ section: e.target.value, uncertain: ingredient.uncertain })}
          />
        </Field>
      )}
      <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-[0.4em]", WIDE_COLUMNS)}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Move ingredient ${number}`} className="-mr-2 -ml-3.5 w-[48px]">
              <GripVerticalIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => onMove(-1)}>
              <ArrowUpIcon aria-hidden />
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onMove(1)}>
              <ArrowDownIcon aria-hidden />
              Move down
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {input("quantity", "Amount")}
        {input("unit", "Unit")}
        {input("name", "Ingredient", "col-span-4 @[40rem]:col-span-1")}
        {input("brand", "Brand", cn("col-span-4 @[40rem]:col-span-1", !showBrand && "@max-[40rem]:hidden"))}
        {input("note", "Note", cn("col-span-4 @[40rem]:col-span-1", !showNote && "@max-[40rem]:hidden"))}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${ingredient.name || `ingredient ${number}`}`}
          className="col-start-4 row-start-1 -mr-2.5 w-[48px] @[40rem]:col-auto @[40rem]:row-auto"
          onClick={onRemove}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </div>
      {!(showBrand && showNote) && (
        <Button type="button" variant="ghost" className="self-start px-[0.4em] text-muted-foreground @[40rem]:hidden" onClick={() => setShowAll(true)}>
          <PlusIcon aria-hidden />
          {showBrand ? "Add note" : showNote ? "Add brand" : "Add brand or note"}
        </Button>
      )}
      <CheckNote reason={ingredient.uncertain} readings={ingredient.readings} onPick={onPick} />
      {onUndo && (
        <Button type="button" variant="outline" className="self-start" onClick={onUndo}>
          <Undo2Icon aria-hidden />
          Undo
        </Button>
      )}
    </div>
  );
}
