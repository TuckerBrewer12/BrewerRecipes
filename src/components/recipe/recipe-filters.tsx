"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { ListFilterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";

export type Choice = { value: string; label: string; count: number };

export function RecipeFilters(props: { q?: string; sort?: string; owner?: string; category?: string; owners: Choice[]; categories: Choice[] }) {
  const { q, sort, owner, category, owners, categories } = props;
  const [open, setOpen] = useState(false);
  const on = [owner, category].filter(Boolean).length;
  const options = (choices: Choice[]) =>
    choices.map((c) => (
      <option key={c.value} value={c.value}>
        {c.label} ({c.count})
      </option>
    ));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="max-sm:w-full">
          <ListFilterIcon aria-hidden />
          Filters{on > 0 && ` (${on})`}
        </Button>
      </DialogTrigger>
      <DialogContent title="Filters" description="Choose which recipes to show.">
        <Form action="/recipes" onSubmit={() => setOpen(false)} className="flex flex-col gap-[1.25em]">
          {q && <input type="hidden" name="q" value={q} />}
          <Field label="Sort by">
            <NativeSelect name="sort" defaultValue={sort ?? ""}>
              <option value="">{q ? "Best match" : "Recently added"}</option>
              {q && <option value="recent">Recently added</option>}
              <option value="title">A to Z</option>
              <option value="most-made">Most made</option>
            </NativeSelect>
          </Field>
          <Field label="Whose recipe">
            <NativeSelect name="owner" defaultValue={owner ?? ""}>
              <option value="">Anyone’s</option>
              {options(owners)}
            </NativeSelect>
          </Field>
          <Field label="Category">
            <NativeSelect name="category" defaultValue={category ?? ""}>
              <option value="">All categories</option>
              {options(categories)}
            </NativeSelect>
          </Field>
          <DialogFooter>
            <Button asChild variant="outline">
              <Link href={q ? `/recipes?q=${encodeURIComponent(q)}` : "/recipes"} onClick={() => setOpen(false)}>
                Clear filters
              </Link>
            </Button>
            <Button type="submit">Show recipes</Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
