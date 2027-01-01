import { createRequire } from "node:module";
const { createClient } = createRequire(process.cwd() + "/x.js")("@supabase/supabase-js");
const { URL: url, KEY } = process.env;
const db = createClient(url, KEY, { auth: { persistSession: false } });
let bad = 0;
const ok = (name, pass, why = "") => { if (!pass) bad++; console.log(pass ? "ok  " : "FAIL", name, pass ? "" : why); };
const s = (e) => JSON.stringify(e);

const phone = "+1555" + String(Date.now()).slice(-7);
const m = await db.from("members").insert({ name: "Check", phone, is_admin: true }).select("id").single();
ok("add a member", m.data, s(m.error));
const line = (key, amount, unit, name) => ({ key, section: "", amount, quantity: String(amount), unit, name, brand: "", note: "", originalText: `${amount} ${unit} ${name}`, linkedRecipeId: null });
const draft = { title: "Check Pancakes", ownerName: "Check", category: "Breakfast", tags: [], makes: "4", prepTime: "", cookTime: "", source: "", notes: "", searchText: "pancakes flour milk", originalImagePaths: [],
  ingredients: [line("a", 1, "cup", "flour"), line("b", 1, "cup", "milk")], steps: [{ key: "c", section: "", text: "Mix.", uses: ["a", "b"] }, { key: "d", section: "", text: "Fry.", uses: ["c"] }] };
const saved = await db.rpc("save_recipe", { p_draft: draft, p_member: m.data?.id, p_id: null, p_based_on: null });
ok("save a recipe", saved.data, s(saved.error));
const list = await db.rpc("list_recipes", { p_limit: 60, p_offset: 0 });
if (list.error?.code === "PGRST202") console.log("skip list recipes: list_recipes is not in these migrations yet (#36)");
else ok("list recipes", list.data?.some((r) => r.id === saved.data), s(list.error));
const one = await db.from("recipes").select("title, ingredients!ingredients_recipe_id_fkey(name), steps(text, step_inputs!step_inputs_step_id_fkey(ingredient_id, input_step_id))").eq("id", saved.data).maybeSingle();
ok("open it with ingredients and steps", one.data?.ingredients.length === 2 && one.data?.steps.length === 2, s(one.error));
const wrong = await db.from("recipes").select("id").eq("id", "nope").maybeSingle();
ok("error codes pass through", wrong.error?.code === "22P02", s(wrong.error));

const bucket = db.storage.from("photos"), path = `check/${Date.now()}/1.webp`, bytes = Buffer.from("not really a photo");
const up = await bucket.upload(path, new Blob([bytes], { type: "image/webp" }), { contentType: "image/webp" });
ok("upload a photo", !up.error, s(up.error));
const again = await bucket.upload(path, new Blob([bytes], { type: "image/webp" }), { contentType: "image/webp", upsert: true });
ok("replace a photo", !again.error, s(again.error));
const down = await bucket.download(path);
ok("download it unchanged", down.data && Buffer.from(await down.data.arrayBuffer()).equals(bytes), s(down.error));
ok("missing photo is an error", (await bucket.download("check/none.webp")).error);
const signed = await bucket.createSignedUrls([path], 2);
const link = signed.data?.[0]?.signedUrl;
ok("signed link opens", link && (await fetch(link)).ok, s(signed.error));
await new Promise((r) => setTimeout(r, 3500));
ok("signed link expires", link && !(await fetch(link)).ok);

ok("calls we don't have are refused", (await bucket.list("check")).error && (await bucket.move(path, `${path}2`)).error && (await bucket.copy(path, `${path}2`)).error);

const open = await fetch(`${url}/rest/v1/recipes?select=id`);
const rows = await open.json().catch(() => []);
ok("no key, no recipes", !open.ok || rows.length === 0);
ok("no key, no photos", !(await fetch(`${url}/storage/v1/object/photos/${path}`)).ok);

ok("remove the photo", !(await bucket.remove([path])).error);
if (saved.data) await db.from("recipes").delete().eq("id", saved.data);
await db.from("members").delete().eq("phone", phone);
console.log(bad ? `${bad} failed` : "All good");
process.exit(bad ? 1 : 0);
