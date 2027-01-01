import "server-only";

import { env } from "@/lib/env";

type Name = "ANTHROPIC_API_KEY" | "OPENAI_API_KEY";

const KEEP = 5 * 60_000;
const KEEP_MISSING = 5_000;
const seen = new Map<Name, { at: number; found: boolean }>();
const asking = new Map<Name, Promise<boolean>>();
// Set where the app runs, so the backend is never asked.
const own = new Set((["ANTHROPIC_API_KEY", "OPENAI_API_KEY"] as const).filter((n) => process.env[n]));

async function ask(name: Name): Promise<boolean> {
  const before = seen.get(name)?.found ?? false;
  const res = await fetch(`${env.supabaseUrl}/secrets/${name}`, {
    headers: { apikey: env.supabaseServiceRoleKey },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  }).catch(() => null);
  let found = before; // when the backend can't answer, go on with what we had
  if (res?.ok) {
    const { value } = (await res.json().catch(() => ({}))) as { value?: string };
    if (value) process.env[name] = value; // where the AI library looks for it
    found = Boolean(value);
  } else if (res?.status === 404) {
    delete process.env[name];
    found = false;
  }
  seen.set(name, { at: res?.ok ? Date.now() : Date.now() - KEEP + KEEP_MISSING, found });
  return found;
}

/** Is this AI key set, here or in our backend? Call it before anything that uses the AI. The key itself never leaves the server. */
export async function hasKey(name: Name): Promise<boolean> {
  if (own.has(name)) return true;
  const last = seen.get(name);
  if (last && Date.now() - last.at < KEEP) return last.found;
  let p = asking.get(name);
  if (!p) asking.set(name, (p = ask(name).finally(() => asking.delete(name))));
  return p;
}
