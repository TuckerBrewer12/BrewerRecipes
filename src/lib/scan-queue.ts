import { saveRecipe } from "@/app/actions/recipes";
import { needsALook } from "@/lib/recipe/crosscheck";
import { dropPhotos, keepPhoto, keptPhoto, readKept, writeKept } from "@/lib/kept";
import { emptyDraft, newKey, type RecipeDraft } from "@/lib/models";
import { resizeImage } from "@/lib/resize-image";

const AT_ONCE = 4;
const MAX_PAGES = 6;

type Page = { id: string; url: string; file: File; kept?: boolean };
export type Item = {
  id: string;
  /** Names the folder its photos are kept in, so trying again replaces them. */
  scanId?: string;
  pages: Page[];
  status: "waiting" | "reading" | "read" | "failed" | "saving" | "saved";
  draft?: RecipeDraft;
  /** Someone typed in it, so "both readings agree" no longer says anything about it. */
  edited?: boolean;
  warnings: string[];
  error?: string;
  savedId?: string;
  /** Photos the server kept from a scan that could not be read. */
  savedPhotos?: string[];
};
type Queue = { items: Item[]; started: boolean };
type KeptItem = Omit<Item, "pages"> & { pages: string[] };

export const looks = (i: Item) => (i.draft ? needsALook(i.draft, i.warnings) : 0);
export const isRecipe = (i: Item) => Boolean(i.draft?.ingredients.length || i.draft?.steps.length) && i.draft?.title !== "Not a recipe";
export const isClean = (i: Item) => i.status === "read" && !i.edited && isRecipe(i) && looks(i) === 0;

// The queue lives outside the page, so photos keep being read while someone looks at something else.
// The words are in localStorage and the photos in IndexedDB, so it also survives closing the tab.
export const EMPTY: Queue = { items: [], started: false };
let queue = EMPTY;
let owner: string | null = null;
const listeners = new Set<() => void>();
const running = new Set<string>();

export const getQueue = () => queue;
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function change(next: Partial<Queue>) {
  queue = { ...queue, ...next };
  if (owner) {
    const items = queue.items.filter((i) => i.status !== "saved").map((i): KeptItem => ({ ...i, pages: i.pages.map((p) => p.id) }));
    writeKept(owner, items.length ? { items, started: queue.started } : null);
  }
  listeners.forEach((l) => l());
  readNext();
}
const patch = (id: string, p: Partial<Item>) => change({ items: queue.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });

/** Brings back what this person had not saved yet. */
export async function openQueue(key: string) {
  if (owner === key) return;
  owner = key;
  queue = EMPTY;
  listeners.forEach((l) => l());
  const kept = readKept<{ items: KeptItem[]; started: boolean }>(key);
  if (!Array.isArray(kept?.items)) return;
  const items = await Promise.all(
    kept.items.map(async (i): Promise<Item> => {
      const files = await Promise.all(i.pages.map(async (id) => ({ id, file: await keptPhoto(id) })));
      const pages = files.flatMap(({ id, file }) => (file ? [{ id, file, url: URL.createObjectURL(file), kept: true }] : []));
      // Reading was cut off: read it again. Saving may have finished, so say so instead of offering it as new.
      if (i.status === "reading") return { ...i, pages, status: "waiting" };
      if (i.status === "saving") return { ...i, pages, status: "read", edited: true, error: "This was being saved when the page closed. Check the recipe list before saving it again." };
      return { ...i, pages };
    }),
  );
  if (owner !== key) return;
  change({ started: kept.started, items: [...items.filter((i) => i.draft || i.pages.length), ...queue.items] });
}

// Vercel refuses requests over 4.5 MB, and /api/scan any photo over 3.5 MB. Shrink further only when needed.
async function fitRequest(files: File[]) {
  const fits = (fs: File[]) => fs.reduce((sum, f) => sum + f.size, 0) < 3_600_000;
  let out = files;
  for (const [side, quality] of [[1600, 0.7], [1300, 0.6]]) {
    if (fits(out)) return out;
    out = await Promise.all(files.map((f) => resizeImage(f, side, quality)));
  }
  if (!fits(out)) throw new Error("That photo is too big to send, and this browser couldn’t shrink it. Save it as a JPEG and add it again.");
  return out;
}

async function read(item: Item) {
  let result: Partial<Item>;
  let savedPhotos: string[] = [];
  try {
    const body = new FormData();
    if (item.scanId) body.append("scanId", item.scanId);
    for (const file of await fitRequest(item.pages.map((p) => p.file))) body.append("images", file);
    const res = await fetch("/api/scan", { method: "POST", body }).catch(async () => {
      // Reloading the page cuts the request off too. Waiting lets the page go first, so the photo is read again next time.
      await new Promise((r) => setTimeout(r, 1000));
      throw new Error("Couldn’t reach the app. Check your connection and try again.");
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      savedPhotos = json.originalImagePaths ?? [];
      throw new Error(json.error);
    }
    result = { status: "read", draft: json.draft, warnings: json.warnings ?? [] };
  } catch (e) {
    result = { status: "failed", savedPhotos, error: (e instanceof Error && e.message) || "Couldn’t read this one." };
  }
  running.delete(item.id);
  patch(item.id, result);
}

// Keeps a few reading at all times.
function readNext() {
  if (!queue.started) return;
  const next = queue.items.filter((i) => i.status === "waiting" && !running.has(i.id)).slice(0, Math.max(0, AT_ONCE - running.size));
  if (next.length === 0) return;
  for (const item of next) running.add(item.id);
  change({ items: queue.items.map((i) => (next.includes(i) ? { ...i, status: "reading", error: undefined } : i)) });
  for (const item of next) void read(item);
}

export async function addPhotos(files: File[]) {
  for (const f of files) {
    const file = await resizeImage(f);
    const page: Page = { id: newKey() + newKey(), file, url: URL.createObjectURL(file) };
    const id = newKey();
    change({ items: [...queue.items, { id, scanId: crypto.randomUUID?.(), pages: [page], status: "waiting", warnings: [] }] });
    if (await keepPhoto(page.id, file)) {
      change({ items: queue.items.map((i) => ({ ...i, pages: i.pages.map((p) => (p.id === page.id ? { ...p, kept: true } : p)) })) });
    }
  }
}

export const start = () => change({ started: true });
export const retry = (id: string) => patch(id, { status: "waiting", error: undefined });
export const edit = (id: string, draft: RecipeDraft) => patch(id, { draft, edited: true });
export const markSaved = (id: string, savedId: string, draft: RecipeDraft) => finish(id, { status: "saved", savedId, draft, error: undefined });
export const typeIn = (item: Item) =>
  patch(item.id, { status: "read", error: undefined, edited: true, draft: { ...emptyDraft(), originalImagePaths: item.savedPhotos ?? [] } });

function finish(id: string, p: Partial<Item>) {
  void dropPhotos(queue.items.find((i) => i.id === id)?.pages.map((x) => x.id) ?? []);
  patch(id, p);
}

export function remove(id: string) {
  void dropPhotos(queue.items.find((i) => i.id === id)?.pages.map((p) => p.id) ?? []);
  change({ items: queue.items.filter((i) => i.id !== id) });
}

/** The back of a card, or page two. */
export function joinToPrevious(id: string) {
  const { items } = queue;
  const n = items.findIndex((i) => i.id === id);
  const prev = items[n - 1];
  if (n < 1 || prev.status !== "waiting" || prev.pages.length + items[n].pages.length > MAX_PAGES) return;
  change({ items: items.filter((_, i) => i !== n).map((i) => (i.id === prev.id ? { ...i, pages: [...i.pages, ...items[n].pages] } : i)) });
}

export async function saveClean() {
  for (const item of queue.items.filter(isClean)) {
    patch(item.id, { status: "saving", error: undefined });
    const r = await saveRecipe(item.draft!).catch(() => ({ id: undefined, error: "Couldn’t save. Try again." }));
    if (r.id) finish(item.id, { status: "saved", savedId: r.id });
    else patch(item.id, { status: "read", error: r.error });
  }
}
