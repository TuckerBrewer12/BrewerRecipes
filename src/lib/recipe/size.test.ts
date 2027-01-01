import { describe, expect, it } from "vitest";
import { amountOf } from "./size";

const at = (quantity: number, unit: string | null, scale: number, name = "x", units: "us" | "metric" = "us") => amountOf({ quantity, quantityText: null, unit, name }, scale, units).amount;

describe("amounts people can measure", () => {
  it.each([
    [0.8, "cup", 0.75, "½ cup plus 1½ Tbsp"],
    [1 / 3, "cup", 0.875, "¼ cup plus ½ Tbsp"],
    [2, "cups", 0.875, "1¾ cups"],
    [1, "cup", 0.125, "2 Tbsp"],
    [0.5, "tsp", 0.875, "½ tsp"],
    [1, "tsp", 4, "1 Tbsp plus 1 tsp"],
    [2, "tablespoons", 2, "¼ cup"],
    [1, "tablespoon", 2, "2 tablespoons"],
    [0.125, "tsp", 0.25, "a pinch"],
    [2, "cups", 1.5, "3 cups"],
  ])("%s %s times %s is %s", (q, u, s, text) => expect(at(q, u, s)).toBe(text));
  it("keeps eggs whole and other counted things to halves", () => {
    expect(at(3, null, 0.875, "egg yolks")).toBe("3");
    expect(at(1, null, 0.25, "egg")).toBe("1");
    expect(at(6, null, 0.875, "bananas")).toBe("5½");
    expect(at(1, null, 0.1, "onion")).toBe("¼");
  });
  it("leaves the written amount and grams alone", () => {
    expect(at(0.75, "cup", 1)).toBe("¾ cup");
    expect(at(1, "cup", 2, "x", "metric")).toBe("475 ml");
  });
  it("uses quarters for pounds", () => expect(at(1, "pound", 0.57)).toBe("½ pound"));
  it("is never more than 15% off", () => {
    const val = (s: string) => s.split(" plus ").reduce((t, p) => {
      const [, n, u] = p.match(/^(\S+) (.+)$/)!;
      const f: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
      const m = n.match(/^(\d*)(\D?)$/)!;
      return t + (Number(m[1] || 0) + (f[m[2]] ?? 0)) * (u.startsWith("cup") ? 48 : u === "Tbsp" ? 3 : 1);
    }, 0);
    let worst = 0;
    for (let t = 1; t < 400; t += 0.13) worst = Math.max(worst, Math.abs(val(at(t, "tsp", 1.0000001)) - t) / t);
    expect(worst).toBeLessThan(0.15);
  });
});
