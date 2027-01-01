import type { Ingredient } from "@/lib/models";
import { displayAmount, formatQuantity } from "./quantity";

export type Units = "us" | "metric";
/** How much someone is making. `query` is what a link carries, `text` is what people read. */
export type Size = { scale: number; query: string; text: string };

export function sizeFor(base: number | null, n: number): Size {
  if (base) return { scale: n / base, query: `people=${n}`, text: `for ${n}` };
  return { scale: n, query: `batches=${n}`, text: n === 1 ? "" : n === 0.5 ? "half a batch" : `${n} batches` };
}

/** The number to start from: what the link says, or the recipe as written. */
export function sizeIn(base: number | null, query: Record<string, string | string[] | undefined>): number {
  const n = Number(base ? query.people : query.batches);
  if (!(n > 0 && n <= 100)) return base ?? 1;
  return base ? Math.max(1, Math.round(n)) : n;
}

const COUNTED = /^(cup|can|stick|slice|package|packet|jar|clove|box|bag|bottle|bunch|pound|ounce|quart|pint|gallon|teaspoon|tablespoon|piece|head|stalk|sprig|envelope)(e?s)?$/i;
const WHOLE = /^(can|jar|package|packet|box|bag|bottle|envelope)s?$/i;

const frac = (n: number, step: number) => formatQuantity(Math.round(n / step) * step);

/** An amount real cups and spoons can measure: 0.6 cup is "½ cup plus 1½ Tbsp". Small spoonfuls can be up to 15% off, cups far less. */
function spoons(tsp: number, long: boolean): string {
  const tb = (n: number) => `${frac(n, 0.5)} ${long ? (n > 1 ? "tablespoons" : "tablespoon") : "Tbsp"}`;
  const ts = (n: number) => `${frac(n, n < 0.2 ? 0.125 : 0.25)} ${long ? (n > 1 ? "teaspoons" : "teaspoon") : "tsp"}`;
  if (tsp < 0.1) return "a pinch";
  if (tsp < 2.9) return ts(tsp);
  if (tsp < 11.6) {
    const half = Math.round(tsp / 1.5) / 2;
    if (Math.abs(half * 3 - tsp) <= tsp * 0.05) return tb(half);
    const whole = Math.floor(tsp / 3);
    return `${tb(whole)} plus ${ts(tsp - whole * 3)}`;
  }
  const whole = Math.floor(tsp / 48) * 48;
  const sizes = [0, 12, 16, 24, 32, 36, 48].map((m) => whole + m).filter((m) => m > 0);
  const cups = (t: number) => `${formatQuantity(t / 48)} ${t > 48 ? "cups" : "cup"}`;
  const near = sizes.reduce((a, b) => (Math.abs(b - tsp) < Math.abs(a - tsp) ? b : a));
  if (Math.abs(near - tsp) <= tsp * 0.04) return cups(near);
  const under = sizes.findLast((m) => m <= tsp)!;
  return `${cups(under)} plus ${tb(Math.max(0.5, Math.round((tsp - under) / 1.5) / 2))}`;
}

const teaspoonsIn = (unit: string) => (/^(cups?|c\.?)$/i.test(unit) ? 48 : /^(T|tbsp?s?\.?|tablespoons?)$/.test(unit) || /^(tbsp?s?\.?|tablespoons?)$/i.test(unit) ? 3 : /^(t|tsps?\.?|teaspoons?)$/.test(unit) || /^(tsps?\.?|teaspoons?)$/i.test(unit) ? 1 : 0);

export function amountOf(i: Pick<Ingredient, "quantity" | "quantityText" | "unit"> & { name?: string }, scale: number, units: Units): { amount: string; buy: string | null } {
  const a = displayAmount(i.quantityText, i.quantity, i.unit, scale, units);
  const n = i.quantity == null ? null : i.quantity * scale;
  if (scale !== 1 && n && units === "us") {
    const each = teaspoonsIn((i.unit ?? "").trim());
    if (each) return { amount: spoons(n * each, /spoon/i.test(i.unit!)), buy: null };
    // Nobody cuts an egg in eighths, or a banana.
    if (!i.unit?.trim()) return { amount: /\beggs?\b|\byolks?\b/i.test(i.name ?? "") ? String(Math.max(1, Math.round(n))) : frac(Math.max(n, 0.25), n < 0.4 ? 0.25 : n < 10 ? 0.5 : 1), buy: null };
  }
  let unit = a.unit;
  // "1 can" becomes "3 cans". Only when the amount changed: otherwise it stays as the card has it.
  if (scale !== 1 && n && unit === i.unit && COUNTED.test(unit)) {
    const one = /^(box|bunch)es$/i.test(unit) ? unit.slice(0, -2) : unit.replace(/s$/i, "");
    unit = n <= 1 ? one : /(x|ch)$/i.test(one) ? `${one}es` : `${one}s`;
  }
  // Pounds, cans and the rest: quarters instead of decimals.
  if (scale !== 1 && n && units === "us" && a.amount.includes(".")) a.amount = frac(Math.max(n, 0.25), 0.25);
  const whole = n && Math.ceil(n - 0.01);
  const buy = whole && WHOLE.test(unit) && whole - n > 0.02 ? `Buy ${whole} ${whole === 1 ? unit.replace(/s$/i, "") : /s$/i.test(unit) ? unit : /x$/i.test(unit) ? `${unit}es` : `${unit}s`}` : null;
  return { amount: [a.amount, unit].filter(Boolean).join(" "), buy };
}
