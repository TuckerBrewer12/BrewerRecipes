import { writeDown } from "@/lib/ai";
import { getCurrentMember } from "@/lib/sign-in/current-member";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return Response.json({ error: "Sign in to add a recipe." }, { status: 401 });
  const audio = (await request.formData().catch(() => null))?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "No recording came through." }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "That piece is too long." }, { status: 413 });
  try {
    return Response.json({ text: await writeDown(new Uint8Array(await audio.arrayBuffer()), AbortSignal.timeout(45_000)) });
  } catch (err) {
    console.error("writing down a recording failed", err);
    return Response.json({ error: "Couldn’t write that down." }, { status: 502 });
  }
}
