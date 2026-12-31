export type StepTimer = { label: string; seconds: number };

const NUMBER = String.raw`(?:\d+\s+\d\/\d|\d+\/\d|\d+(?:\.\d+)?\s*[½¼¾]?|[½¼¾]|an?)`;
const DURATION = new RegExp(
  String.raw`(${NUMBER})(?:\s*(?:-|–|to|or)\s*(${NUMBER}))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b`,
  "gi",
);
const FRACTION: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

function toNumber(text: string) {
  if (/^an?$/i.test(text.trim())) return 1;
  return text
    .replace(/([½¼¾])/g, " $1")
    .trim()
    .split(/\s+/)
    .reduce((sum, p) => sum + (FRACTION[p] ?? (p.includes("/") ? Number(p.split("/")[0]) / Number(p.split("/")[1]) : Number(p))), 0);
}

/** Finds the times worth a timer in a step. "Bake 30 to 40 minutes" rings at 30, when it is time to look. */
export function findTimers(text: string): StepTimer[] {
  const out: StepTimer[] = [];
  for (const m of text.matchAll(DURATION)) {
    const unit = m[3][0].toLowerCase();
    const seconds = Math.round(toNumber(m[1]) * (unit === "h" ? 3600 : unit === "m" ? 60 : 1));
    if (seconds > 0 && seconds <= 48 * 3600) out.push({ label: m[0].trim(), seconds });
  }
  return out;
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return h ? `${h}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
}
