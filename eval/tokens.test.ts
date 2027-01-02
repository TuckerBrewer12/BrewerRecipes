import { describe, expect, it } from "vitest";

import { tokens } from "./tokens";

describe("tokens", () => {
  it("writes amounts and units one way", () => {
    expect(tokens("1½ Tablespoons")).toEqual(tokens("1 1/2 tbsp."));
    expect(tokens("2 T")).toEqual(["2", "tbsp"]);
    expect(tokens("2 t.")).toEqual(["2", "tsp"]);
    expect(tokens("2–3 c.")).toEqual(tokens("2-3 cups"));
  });
});
