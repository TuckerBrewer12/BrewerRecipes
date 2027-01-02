"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

import { editPost, sharePost } from "@/app/actions/posts";
import { RecipePicker } from "@/components/feed/recipe-picker";
import { MEAL, usePhotos } from "@/components/scan/use-photos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CheckboxRow } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { DropBox, PhotoDrop } from "@/components/ui/photo-drop";
import { PhotoGrid } from "@/components/ui/photos";
import { Progress, Working } from "@/components/ui/status";
import { Textarea } from "@/components/ui/textarea";
import type { RecipeRef } from "@/lib/models";
import { MAX_PHOTOS } from "@/lib/photo-limits";
import { forgetWaitingMeal, setMealAside, waitingMeal } from "@/lib/waiting-meal";

type Editing = { id: string; caption: string; photos: { id: string; path: string; url: string }[]; recipes: RecipeRef[] };
type Problem = { kind: "warning" | "error"; title: string; text?: string };

const HERE = "Your photos and caption are still here. Check your connection and try again.";

/** Shares a new meal, or changes `post`. */
export function MealForm({ memberId, recipes, chosen, post }: { memberId: string; recipes: RecipeRef[]; chosen?: RecipeRef[]; post?: Editing }) {
  const router = useRouter();
  const { photos, add, remove, restore, upload } = usePhotos(MEAL, post?.photos);
  const [caption, setCaption] = useState(post?.caption ?? "");
  const [made, setMade] = useState(post?.recipes ?? chosen ?? []);
  const [search, setSearch] = useState("");
  const [logCook, setLogCook] = useState(true);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  /** How much of each photo has been sent, then "saving". */
  const [sending, setSending] = useState<number[] | "saving">();
  const [newId] = useState(() => crypto.randomUUID()); // kept between tries, so trying again never posts twice
  const picker = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController>(null);
  const top = useRef<HTMLDivElement>(null);
  const postId = post?.id;
  const full = photos.length >= MAX_PHOTOS;

  // Brings back a meal that was set aside to add its recipe.
  const putBack = useRef(restore);
  useEffect(() => {
    let left = false;
    void waitingMeal().then((meal) => {
      if (left || !meal || meal.memberId !== memberId || meal.postId !== postId) return;
      putBack.current(meal.photos);
      setCaption(meal.caption);
      setMade(meal.recipes);
      setSearch(meal.search);
      setLogCook(meal.logCook);
      void forgetWaitingMeal();
    });
    return () => {
      left = true;
    };
  }, [memberId, postId]);

  useEffect(() => () => running.current?.abort(), []);
  useEffect(() => {
    if (problem) top.current?.scrollIntoView({ block: "center" });
  }, [problem]);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (files.length) void open(files);
  }

  async function open(files: File[]) {
    setOpening(true);
    const wrong = await add(files);
    setProblem(wrong ? { kind: "warning", title: wrong } : undefined);
    setOpening(false);
  }

  async function addFirst(href: string) {
    try {
      await setMealAside({ memberId, postId, caption, photos, recipes: made, search, logCook });
      router.push(href);
    } catch {
      setProblem({ kind: "error", title: "We couldn’t set your meal aside", text: "Post it without the recipe, or add the recipe first." });
    }
  }

  async function submit() {
    if (photos.length === 0) return setProblem({ kind: "warning", title: "Add at least one photo" });
    const failed = (text: string) => {
      setSending(undefined);
      setProblem({ kind: "error", title: post ? "Your changes weren’t saved" : "Your meal wasn’t posted", text });
    };
    setProblem(undefined);
    const control = new AbortController();
    running.current = control;
    setSending(photos.map((p) => (p.path ? 1 : 0)));
    const paths = await upload(control.signal, setSending).catch(() => null);
    if (control.signal.aborted) return;
    if (!paths) return failed(`The photos didn’t upload. ${HERE}`);

    setSending("saving");
    const draft = { id: postId ?? newId, caption, photos: paths, recipeIds: made.map((r) => r.id) };
    const today = new Date().toLocaleDateString("en-CA"); // 2027-01-15, where the person is
    const done = await (post ? editPost(draft) : sharePost(draft, logCook ? today : null)).catch(() => ({ ok: false }));
    if (!done.ok) return failed(HERE);
    router.push(post ? `/posts/${post.id}` : "/");
  }

  const cancelSending = () => {
    running.current?.abort();
    setSending(undefined);
  };

  return (
    <form
      className="flex flex-col gap-[1.5em]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!opening && !sending) void submit();
      }}
    >
      {problem && (
        <div ref={top}>
          <Alert kind={problem.kind} title={problem.title}>
            {problem.text}
          </Alert>
        </div>
      )}

      <div className="flex flex-col gap-[0.75em]">
        <div className={photos.length === 0 ? "pointer-fine:hidden" : undefined}>
          <PhotoGrid square photos={photos} onRemove={remove} onAdd={full || opening ? undefined : () => picker.current?.click()} />
        </div>
        {photos.length === 0 && !opening && (
          <div className="hidden pointer-fine:block">
            <DropBox>
              <Button type="button" variant="outline" onClick={() => picker.current?.click()}>
                <ImageIcon aria-hidden />
                Choose photos
              </Button>
            </DropBox>
          </div>
        )}
        <PhotoDrop disabled={opening || full || sending !== undefined} onDrop={(files) => void open(files)} />
        {opening && <Working>Opening your photos</Working>}
        <input ref={picker} type="file" accept="image/*" multiple hidden onChange={pick} data-testid="photos" />
      </div>

      <Field label="Caption">
        <Textarea rows={3} maxLength={2000} className="min-h-[5.45em]" value={caption} onChange={(e) => setCaption(e.target.value)} />
      </Field>

      <RecipePicker recipes={recipes} chosen={made} search={search} onSearch={setSearch} onChange={setMade} onAddFirst={(href) => void addFirst(href)} />

      {!post && (
        <CheckboxRow checked={logCook} onCheckedChange={(on) => setLogCook(on === true)}>
          <span className="font-medium">Log this as a cook</span>
        </CheckboxRow>
      )}

      <div className="flex flex-col gap-[0.5em] sm:flex-row-reverse">
        <Button type="submit" disabled={opening}>
          {problem?.kind === "error" ? "Try again" : post ? "Save changes" : "Post"}
        </Button>
        <Button asChild variant="ghost">
          <Link href={post ? `/posts/${post.id}` : "/"}>Cancel</Link>
        </Button>
      </div>

      <Dialog open={sending !== undefined}>
        <DialogContent title={post ? "Saving your changes" : "Posting your meal"} description="Keep this page open until it’s done.">
          <PhotoGrid square photos={photos} />
          {sending && <Sending sending={sending} />}
          <Button type="button" variant="outline" className="sm:self-end" disabled={sending === "saving"} onClick={cancelSending}>
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
    </form>
  );
}

function Sending({ sending }: { sending: number[] | "saving" }) {
  if (sending === "saving") return <Working>Almost done</Working>;
  const done = sending.filter((part) => part === 1).length;
  const percent = (100 * sending.reduce((sum, part) => sum + part, 0)) / sending.length;
  return <Progress label={`Uploading photo ${Math.min(done + 1, sending.length)} of ${sending.length}`} percent={percent} />;
}
