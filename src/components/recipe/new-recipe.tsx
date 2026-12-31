"use client";

import { useRef, useState } from "react";
import { CameraIcon, InfoIcon, Loader2Icon, MicIcon, SquareIcon } from "lucide-react";

import { RecipeEditor } from "@/components/recipe/editor";
import { MissingInfoForm } from "@/components/recipe/missing-info";
import { PhotoPicker, usePhotos } from "@/components/recipe/photo-picker";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { emptyDraft, type RecipeDraft } from "@/lib/recipe/draft";
import { hasMissing, type MissingInfo } from "@/lib/recipe/missing";

type Mode = "type" | "scan" | "voice";
type Reading = { draft: RecipeDraft; missing: MissingInfo | null; transcript?: string; typed?: boolean };

const SCAN_ERRORS: Record<string, string> = {
  "not-a-recipe": "That doesn’t look like a recipe. Try a photo that shows the whole card.",
  unreadable: "Couldn’t read that one. Try a clearer photo, or type it in.",
};

function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed">
      <InfoIcon className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-medium">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

export function NewRecipe({ initialMode, people, me }: { initialMode: Mode; people: string[]; me: string }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [typed] = useState(() => emptyDraft(me));
  const [reading, setReading] = useState<Reading | null>(null);
  const { photos, add, remove, upload } = usePhotos();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const finish = (json: { draft: RecipeDraft; missing: MissingInfo; transcript?: string }) =>
    setReading({ ...json, missing: hasMissing(json.missing) ? json.missing : null });

  async function addPhotos(files: File[]) {
    setError(null);
    setError(await add(files));
  }

  async function readPhotos() {
    setBusy("Reading the recipe… this can take up to 30 seconds.");
    setError(null);
    try {
      const paths = await upload();
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(SCAN_ERRORS[json.reason] ?? json.error ?? SCAN_ERRORS.unreadable);
      finish(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function typeFromPhotos() {
    setBusy("Saving the photos…");
    setError(null);
    try {
      setReading({ draft: { ...emptyDraft(), originalImagePaths: await upload() }, missing: null, typed: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
        setBusy("Writing it down…");
        try {
          const body = new FormData();
          body.append("audio", new File([blob], "recipe.webm", { type: blob.type }));
          const res = await fetch("/api/voice", { method: "POST", body });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
          finish(json);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
        } finally {
          setBusy(null);
        }
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      setError("Couldn’t use the microphone. Check that the browser is allowed to use it.");
    }
  }

  function stopRecording() {
    recorder.current?.stop();
    setRecording(false);
  }

  const header = (
    <div className="flex flex-wrap items-end gap-4">
      <h1 className="flex-1 text-2xl font-semibold tracking-tight">{!reading ? "Add a recipe" : reading.missing ? "A few things are missing" : "Review recipe"}</h1>
      {!reading ? (
        <Tabs value={mode} onValueChange={(v) => switchMode(v as Mode)}>
          <TabsList aria-label="How to add it">
            <TabsTrigger value="type">Type it</TabsTrigger>
            <TabsTrigger value="scan">
              <CameraIcon />
              Scan
            </TabsTrigger>
            <TabsTrigger value="voice">
              <MicIcon />
              Read aloud
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : null}
    </div>
  );

  if (reading) {
    const notice =
      mode === "scan" && !reading.typed ? (
        <Notice title={`Read from ${photos.length} ${photos.length === 1 ? "photo" : "photos"}`}>
          Look it over before saving. Anything marked <span className="font-medium text-warning">Check</span> was hard to read.
        </Notice>
      ) : mode === "voice" && reading.transcript ? (
        <Notice title="Here’s what we heard">
          <details>
            <summary className="cursor-pointer">Show transcript</summary>
            <p className="mt-2 whitespace-pre-line">{reading.transcript}</p>
          </details>
        </Notice>
      ) : undefined;

    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="flex flex-wrap items-start gap-10">
          {mode === "scan" && photos.length > 0 && (
            <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2 md:sticky md:top-4 md:max-w-xs">
              {photos.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.url} alt={`Recipe photo ${i + 1}`} className="w-full rounded-xl border" />
              ))}
            </div>
          )}
          <div className="min-w-0 flex-[999_1_30rem]">
            {reading.missing ? (
              <MissingInfoForm
                draft={reading.draft}
                missing={reading.missing}
                people={people}
                onDone={(draft) => {
                  setReading({ ...reading, draft, missing: null });
                  window.scrollTo(0, 0);
                }}
              />
            ) : (
              <RecipeEditor initial={reading.draft} people={people} cancelHref="/recipes" notice={notice} />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {header}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div hidden={mode !== "type"}>
        <RecipeEditor initial={typed} people={people} cancelHref="/recipes" />
      </div>

      {mode === "scan" && (
        <section className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Take a photo of the card. Add the back too if the recipe continues there. Lay it flat in good light.
          </p>
          <PhotoPicker photos={photos} disabled={!!busy} onAdd={addPhotos} onRemove={remove}>
            <Button type="button" disabled={photos.length === 0 || !!busy} onClick={readPhotos}>
              {busy ? <Loader2Icon className="animate-spin" /> : null}
              {busy ? "Reading…" : "Read recipe"}
            </Button>
            {error && photos.length > 0 && (
              <Button type="button" variant="ghost" disabled={!!busy} onClick={typeFromPhotos}>
                Type it in
              </Button>
            )}
          </PhotoPicker>
          {busy && <p className="text-sm text-muted-foreground">{busy}</p>}
        </section>
      )}

      {mode === "voice" && (
        <section className="flex flex-col items-start gap-4">
          <p className="max-w-prose text-sm text-muted-foreground">
            Read the recipe out loud: the name, the ingredients with amounts, then the steps. Pauses are fine.
          </p>
          {recording ? (
            <Button type="button" variant="destructive" size="lg" onClick={stopRecording}>
              <SquareIcon />
              Stop
            </Button>
          ) : (
            <Button type="button" size="lg" disabled={!!busy} onClick={startRecording}>
              {busy ? <Loader2Icon className="animate-spin" /> : <MicIcon />}
              {busy ? "Working…" : "Start recording"}
            </Button>
          )}
          {recording && <p className="text-sm text-muted-foreground">Listening. Press stop when you’re done.</p>}
          {busy && <p className="text-sm text-muted-foreground">{busy}</p>}
        </section>
      )}
    </div>
  );
}
