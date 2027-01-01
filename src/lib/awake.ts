import "server-only";

// The test backend falls asleep when nobody uses it, and answers 502 while it wakes.
// So after a quiet spell, wait for a harmless read to work before sending the real request. Nothing is ever sent twice.
const SLEEPS_AFTER = 4 * 60_000;
const GIVE_UP_AFTER = 30_000;
let lastAnswer = 0;
let waking: Promise<void> | undefined;

async function wake(url: string, key: string) {
  const end = Date.now() + GIVE_UP_AFTER;
  while (Date.now() < end) {
    const res = await fetch(`${url}/rest/v1/members?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (res && res.status < 500) return;
    await new Promise((r) => setTimeout(r, 400));
  }
}

/** A `fetch` that wakes the backend first when it may be asleep. */
export function awakeFetch(url: string, key: string): typeof fetch {
  return async (input, init) => {
    if (Date.now() - lastAnswer > SLEEPS_AFTER) await (waking ??= wake(url, key).finally(() => (waking = undefined)));
    const res = await fetch(input, init);
    if (res.status < 500) lastAnswer = Date.now();
    return res;
  };
}
