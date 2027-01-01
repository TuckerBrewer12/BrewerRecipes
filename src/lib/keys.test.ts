import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const backend = vi.fn<() => Response>();
const ai = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("SUPABASE_URL", "http://backend");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "app-key");
  vi.stubEnv("ANTHROPIC_API_KEY", undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string | URL, init: RequestInit) => {
    const headers = new Headers(init.headers);
    if (String(url) === "http://backend/secrets/ANTHROPIC_API_KEY" && headers.get("apikey") === "app-key") return backend();
    ai(JSON.parse(String(init.body)).model, headers.get("x-api-key"));
    return new Response("{}", { status: 400 });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  backend.mockReset();
  ai.mockReset();
});

const useEveryModel = async () => {
  const { scanRecipe, suggestSearchTerms } = await import("./ai");
  return Promise.allSettled([scanRecipe([{ data: new Uint8Array([1]), mediaType: "image/webp" }], []), suggestSearchTerms("cozy")]);
};

it("gives every model the key stored in the backend, and asks for it once", async () => {
  backend.mockImplementation(() => Response.json({ value: "stored" }));
  await useEveryModel();
  expect(ai.mock.calls.map(([model]) => model).sort()).toEqual(["claude-haiku-5-5", "claude-opus-5-6", "claude-sonnet-5-6"]);
  expect(new Set(ai.mock.calls.map(([, key]) => key))).toEqual(new Set(["stored"]));
  expect(backend).toHaveBeenCalledTimes(1);
});

it("uses the key set where the app runs first", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "own");
  await useEveryModel();
  expect(new Set(ai.mock.calls.map(([, key]) => key))).toEqual(new Set(["own"]));
  expect(backend).not.toHaveBeenCalled();
});

it.each([403, 404, 502])("says the key is missing when the backend answers %i", async (status) => {
  backend.mockImplementation(() => new Response("{}", { status }));
  const results = await useEveryModel();
  for (const r of results) expect(r).toMatchObject({ status: "rejected", reason: { message: expect.stringContaining("ANTHROPIC_API_KEY is not set") } });
  expect(ai).not.toHaveBeenCalled();
});

it("keeps a key while the backend is down, and forgets it once it is removed there", async () => {
  const now = vi.spyOn(Date, "now").mockReturnValue(1e12);
  const { hasKey } = await import("./keys");
  backend.mockImplementation(() => Response.json({ value: "stored" }));
  expect(await hasKey("ANTHROPIC_API_KEY")).toBe(true);
  now.mockReturnValue(1e12 + 6 * 60_000);
  backend.mockImplementation(() => new Response("{}", { status: 502 }));
  expect(await hasKey("ANTHROPIC_API_KEY")).toBe(true);
  now.mockReturnValue(1e12 + 7 * 60_000);
  backend.mockImplementation(() => new Response("{}", { status: 404 }));
  expect(await hasKey("ANTHROPIC_API_KEY")).toBe(false);
  expect(process.env.ANTHROPIC_API_KEY).toBeUndefined();
});
