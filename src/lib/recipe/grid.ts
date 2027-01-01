import type { Step } from "@/lib/models";

/** What goes into a step. `alsoIn` is the earlier step that already used this ingredient. */
export type GridInput = { kind: "ingredient"; id: string; alsoIn?: number } | { kind: "step"; number: number };

/** `col` counts from 1. `rowStart` and `rowEnd` are places in `rows`, and the step covers both. */
export type GridStep = { id: string; number: number; text: string; inputs: GridInput[]; col: number; rowStart: number; rowEnd: number };

export type GridLayout = {
  /** Steps before any mixing, such as "Preheat the oven". */
  setup: { id: string; number: number; text: string }[];
  steps: GridStep[];
  /** The left column of the wide grid. A step is listed here only when its result is used a second time. */
  rows: GridInput[];
  /** Ingredients that no step says it uses. They are also the last rows. */
  unused: string[];
  columns: number;
};

/**
 * Lays a recipe out as a grid, or null if no step says what it uses.
 * Rows are ordered so that each step covers exactly what goes into it, and nothing else.
 */
export function layoutGrid(ingredientIds: string[], steps: Pick<Step, "id" | "text" | "ingredientIds" | "stepIds">[]): GridLayout | null {
  type Node = { step: GridStep; from: Node[] };
  const setup: GridLayout["setup"] = [];
  const nodes: Node[] = [];
  const latest = new Map<string, Node>(); // the step, or the "Bake 30 minutes" that came after it
  const firstUse = new Map<string, number>();
  const taken = new Set<Node>();

  steps.forEach(({ id, text, ingredientIds: uses, stepIds }, at) => {
    const number = at + 1;
    const ingredients = ingredientIds.filter((i) => uses.includes(i));
    let before = [...new Set(stepIds.flatMap((s) => latest.get(s) ?? []))].sort((a, b) => a.step.number - b.step.number);
    if (!ingredients.length && !before.length) {
      const previous = nodes.at(-1);
      if (!previous) return void setup.push({ id, number, text });
      before = [previous];
    }
    const inputs: GridInput[] = [
      ...before.map((s) => ({ kind: "step" as const, number: s.step.number })),
      ...ingredients.map((i) => ({ kind: "ingredient" as const, id: i, alsoIn: firstUse.get(i) })),
    ];
    const col = 1 + Math.max(0, ...before.map((s) => s.step.col));
    const node: Node = { step: { id, number, text, inputs, col, rowStart: 0, rowEnd: 0 }, from: before.filter((s) => !taken.has(s)) };
    ingredients.forEach((i) => firstUse.has(i) || firstUse.set(i, number));
    node.from.forEach((s) => taken.add(s));
    if (!stepIds.length && !uses.length) latest.forEach((s, key) => s === before[0] && latest.set(key, node));
    latest.set(id, node);
    nodes.push(node);
  });
  if (!firstUse.size) return null;

  const rows: GridInput[] = [];
  const place = ({ step, from }: Node) => {
    step.rowStart = rows.length;
    for (const input of step.inputs) {
      const whole = input.kind === "step" && from.find((s) => s.step.number === input.number);
      if (whole) place(whole);
      else rows.push(input);
    }
    step.rowEnd = rows.length - 1;
  };
  nodes.filter((n) => !taken.has(n)).forEach(place);
  const unused = ingredientIds.filter((i) => !firstUse.has(i));
  rows.push(...unused.map((id) => ({ kind: "ingredient" as const, id })));

  return { setup, steps: nodes.map((n) => n.step), rows, unused, columns: Math.max(...nodes.map((n) => n.step.col)) };
}

/** The empty parts of each column, top to bottom. */
export function gridGaps({ steps, rows, columns }: GridLayout) {
  const gaps: { col: number; rowStart: number; rowEnd: number }[] = [];
  for (let col = 1; col <= columns; col++) {
    let next = 0;
    const here = steps.filter((s) => s.col === col).sort((a, b) => a.rowStart - b.rowStart);
    for (const { rowStart, rowEnd } of [...here, { rowStart: rows.length, rowEnd: rows.length }]) {
      if (rowStart > next) gaps.push({ col, rowStart: next, rowEnd: rowStart - 1 });
      next = rowEnd + 1;
    }
  }
  return gaps;
}
