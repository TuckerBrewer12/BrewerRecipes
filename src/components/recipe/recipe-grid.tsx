import { SmartphoneIcon } from "lucide-react";

import { gridGaps, type GridInput, type GridLayout } from "@/lib/recipe/grid";
import { cn } from "@/lib/utils";

/** `ingredient` draws one ingredient's amount and name. */
type Props = { layout: GridLayout; ingredient: (id: string) => React.ReactNode };

export function RecipeGrid({ layout, ingredient }: Props) {
  const input = (i: GridInput) =>
    i.kind === "step" ? (
      `From step ${i.number}`
    ) : (
      <span>
        {ingredient(i.id)}
        {i.alsoIn && <span className="text-muted-foreground"> · also in step {i.alsoIn}</span>}
      </span>
    );
  return (
    <>
      <Stacked layout={layout} input={input} />
      <Wide layout={layout} input={input} />
    </>
  );
}

type ViewProps = { layout: GridLayout; input: (i: GridInput) => React.ReactNode };

const num = "text-sm text-muted-foreground";
// Most steps are a sentence. Only a word or two, such as "Fold in", is bold.
const stepText = (text: string) => cn("wrap-anywhere", text.trim().split(/\s+/).length <= 2 && "font-semibold");

/** On a phone held upright: one block for each step, with what goes into it on the left. */
function Stacked({ layout, input }: ViewProps) {
  const line = "flex min-h-[48px] flex-[1_0_auto] items-center px-[0.65em] py-[0.6em]";
  return (
    <div className="sm:hidden">
      <p className="mt-[1.25em] flex items-start gap-[0.5em] text-sm text-muted-foreground">
        <SmartphoneIcon aria-hidden className="size-[1.4em] shrink-0 rotate-90" />
        Turn your phone sideways for the wide grid.
      </p>
      <ol className="mt-[1em] divide-y divide-input overflow-hidden rounded-xl border border-input leading-[1.4]">
        {layout.setup.map((s) => (
          <li key={s.id} className="flex items-baseline gap-[0.6em] px-[0.65em] py-[0.7em]">
            <span className={num}>{s.number}</span>
            <span className="min-w-0">{s.text}</span>
          </li>
        ))}
        {layout.steps.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_fit-content(50%)]">
            <div className="flex flex-col divide-y">
              {s.inputs.map((i, n) => (
                <div key={n} className={cn(line, i.kind === "step" && "bg-muted text-muted-foreground")}>
                  {input(i)}
                </div>
              ))}
            </div>
            <div className="flex min-w-[6em] flex-col items-center justify-center gap-[0.1em] border-l px-[0.4em] py-[0.6em] text-center">
              <span className={num}>{s.number}</span>
              <span className={stepText(s.text)}>{s.text}</span>
            </div>
          </li>
        ))}
        {layout.unused.length > 0 && (
          <li className="flex flex-col divide-y">
            <div className={cn(line, "bg-muted text-muted-foreground")}>Not in a step</div>
            {layout.unused.map((id) => (
              <div key={id} className={line}>
                {input({ kind: "ingredient", id })}
              </div>
            ))}
          </li>
        )}
      </ol>
    </div>
  );
}

/** Anywhere wider: ingredients down the left, and each step covers everything that goes into it. */
function Wide({ layout, input }: ViewProps) {
  const top = layout.setup.length + 1;
  const rows = (from: number, to: number) => `${top + from} / ${top + to + 1}`;
  const cell = "bg-background px-[0.85em] py-[0.7em]";
  return (
    <div className="mt-[1.75em] max-sm:hidden">
      <div tabIndex={0} role="group" aria-label="Recipe grid" className="focus-outline overflow-x-auto rounded-xl border border-input print:overflow-visible">
        <div
          className="grid gap-px bg-input leading-[1.4]"
          style={{ gridTemplateColumns: `minmax(11em, 2.6fr) repeat(${layout.columns}, minmax(7em, 1fr))` }}
        >
          {layout.setup.map((s, n) => (
            <div key={s.id} className={cn(cell, "text-center")} style={{ gridColumn: "1 / -1", gridRow: n + 1 }}>
              <span className={cn(num, "mr-[0.6em]")}>{s.number}</span>
              {s.text}
            </div>
          ))}
          {layout.rows.map((r, n) => (
            <div key={n} className={cn(cell, "flex items-center", r.kind === "step" && "text-muted-foreground")} style={{ gridColumn: 1, gridRow: top + n }}>
              {input(r)}
            </div>
          ))}
          {layout.steps.map((s) => (
            <div
              key={s.id}
              className={cn(cell, "flex flex-col items-center justify-center gap-[0.15em] text-center")}
              style={{ gridColumn: s.col + 1, gridRow: rows(s.rowStart, s.rowEnd) }}
            >
              <span className={num}>{s.number}</span>
              <span className={stepText(s.text)}>{s.text}</span>
            </div>
          ))}
          {gridGaps(layout).map((g) => (
            <div key={`${g.col}-${g.rowStart}`} className="bg-muted" style={{ gridColumn: g.col + 1, gridRow: rows(g.rowStart, g.rowEnd) }} />
          ))}
        </div>
      </div>
      <p className="mt-[0.75em] text-sm text-muted-foreground">Read left to right. Each step combines everything it spans.</p>
    </div>
  );
}
