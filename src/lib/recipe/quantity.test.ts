import { describe, expect, it } from "vitest";

import { displayAmount, formatQuantity, parseQuantity } from "./quantity";

describe("parseQuantity", () => {
  it.each([
    ["1", 1],
    ["1/4", 0.25],
    ["1 1/2", 1.5],
    ["1½", 1.5],
    ["¼", 0.25],
    ["0.5", 0.5],
    ["1-1/2", 1.5],
  ])("%s → %d", (input, expected) => {
    expect(parseQuantity(input)).toBeCloseTo(expected);
  });

  it.each(["2-3", "a pinch", "", "to taste"])("%s → null", (input) => {
    expect(parseQuantity(input)).toBeNull();
  });
});

describe("formatQuantity", () => {
  it.each([
    [0.25, "¼"],
    [0.5, "½"],
    [1.5, "1½"],
    [1 / 3, "⅓"],
    [2 / 3, "⅔"],
    [2, "2"],
    [0.97, "1"],
    [1 / 6, "⅙"],
    [5 / 6, "⅚"],
    [1 / 16, "1/16"],
    [1 / 32, "0.03"],
    [0.01, "0.01"],
  ])("%d → %s", (n, s) => {
    expect(formatQuantity(n)).toBe(s);
  });
});

describe("displayAmount", () => {
  it("scales", () => {
    expect(displayAmount("1/4", 0.25, "tsp", 2, "us")).toEqual({ amount: "½", unit: "tsp" });
  });
  it("converts to metric", () => {
    expect(displayAmount("1", 1, "cup", 1, "metric")).toEqual({ amount: "235", unit: "ml" });
    expect(displayAmount("4", 4, "oz", 1, "metric")).toEqual({ amount: "115", unit: "g" });
  });
  it("tells T from t", () => {
    expect(displayAmount("1", 1, "T", 1, "metric").amount).toBe("15");
    expect(displayAmount("1", 1, "t", 1, "metric").amount).toBe("5");
  });
  it("leaves unparseable amounts alone", () => {
    expect(displayAmount("a pinch", null, null, 2, "metric")).toEqual({ amount: "a pinch", unit: "" });
  });
  it("scales and converts both ends of a range", () => {
    expect(displayAmount("2-3", null, "cloves", 2, "metric")).toEqual({ amount: "4-6", unit: "cloves" });
    expect(displayAmount("1 to 2", null, "cups", 0.5, "us")).toEqual({ amount: "½ to 1", unit: "cups" });
    expect(displayAmount("1–2", null, "tbsp", 1, "metric")).toEqual({ amount: "15–30", unit: "ml" });
    expect(displayAmount("3-5", null, "cups", 1, "metric")).toEqual({ amount: "3-5", unit: "cups" });
  });
  it("shows a kilo as 1 kg, not 1000 g", () => {
    expect(displayAmount("35.2", 35.2, "oz", 1, "metric")).toEqual({ amount: "1", unit: "kg" });
  });
});
