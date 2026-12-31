import { beforeEach, expect, it, vi } from "vitest";

import { suggestSearchTerms } from "@/lib/ai";
import { findRecipes } from "./find";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase", () => ({ db: () => ({ rpc }) }));
vi.mock("@/lib/ai", () => ({ suggestSearchTerms: vi.fn() }));

const row = { id: "r", title: "Pie", category: "Dessert", created_at: "", owner_id: null, owner_name: null, uploader_id: "m", uploader_name: "Tucker", times_made: 2, photo_path: "a.jpg", total: 7 };
const finds = (...answers: object[][]) => answers.forEach((data) => rpc.mockResolvedValueOnce({ data, error: null }));
const asked = () => rpc.mock.calls.map(([, args]) => args);

beforeEach(() => {
  rpc.mockReset();
  vi.mocked(suggestSearchTerms).mockReset();
});

it("loads a page in one request, with the total of every match", async () => {
  finds([row]);
  expect(await findRecipes({ category: "Dessert" }, { limit: 1, offset: 3 })).toEqual({
    recipes: [{ id: "r", title: "Pie", category: "Dessert", owner: null, uploader: { id: "m", name: "Tucker" }, timesMade: 2, photoPath: "a.jpg", createdAt: "" }],
    total: 7,
  });
  expect(asked()).toEqual([expect.objectContaining({ p_groups: null, p_category: "Dessert", p_owner: null, p_limit: 1, p_offset: 3 })]);
});

it("asks the AI for other words when nothing matches", async () => {
  finds([], [row]);
  vi.mocked(suggestSearchTerms).mockResolvedValue(["brownies"]);
  expect((await findRecipes({ q: "gooey squares" })).total).toBe(7);
  expect(asked()[1].p_groups).toEqual([["brownies"]]);
});

it("does not ask the AI when only the filters hid the matches", async () => {
  finds([], [row]);
  expect(await findRecipes({ q: "pie", category: "Soup" })).toEqual({ recipes: [], total: 0 });
  expect(suggestSearchTerms).not.toHaveBeenCalled();
});
