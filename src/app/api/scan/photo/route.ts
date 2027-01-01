import { keepPhoto } from "@/lib/photos";
import { getCurrentMember } from "@/lib/sign-in/current-member";

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return Response.json({ error: "Sign in to add photos." }, { status: 401 });
  const photo = (await request.formData().catch(() => null))?.get("photo");
  if (!(photo instanceof Blob)) return Response.json({ error: "Add a photo of the recipe." }, { status: 400 });
  const kept = await keepPhoto("scans", photo, me.id);
  return Response.json(kept, { status: kept.error ? 400 : 200 });
}
