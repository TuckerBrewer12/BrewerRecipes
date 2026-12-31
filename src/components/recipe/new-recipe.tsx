"use client";

import { useRef, useState } from "react";
import { Loader2Icon, MicIcon, SquareIcon } from "lucide-react";

import { RecipeEditor } from "@/components/recipe/editor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { emptyDraft, type RecipeDraft } from "@/lib/recipe/draft";

type Mode = "type" | "voice";

export function NewRecipe({ initialMode, people, me }: { initialMode: Mode; people: string[]; me: string }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [draft, setDraft] = useState<RecipeDraft | null>(initialMode === "type" ? emptyDraft(me) : null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    if (m === "type" && !draft) setDraft(emptyDraft(me));
  };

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
          setTranscript(json.transcript);
          setDraft({ ...json.draft, ownerName: json.draft.ownerName || me });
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
      <h1 className="flex-1 text-2xl font-semibold tracking-tight">Add a recipe</h1>
      {!draft || mode === "type" ? (
        <Tabs value={mode} onValueChange={(v) => switchMode(v as Mode)}>
          <TabsList aria-label="How to add it">
            <TabsTrigger value="type">Type it</TabsTrigger>
            <TabsTrigger value="voice">
              <MicIcon />
              Read aloud
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : null}
    </div>
  );

  if (draft) {
    const notice =
      mode === "voice" && transcript ? (
        <Alert title="Here’s what we heard">
          <details>
            <summary className="cursor-pointer">Show transcript</summary>
            <p className="mt-2 whitespace-pre-line">{transcript}</p>
          </details>
        </Alert>
      ) : undefined;

    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="flex flex-wrap items-start gap-10">
          <div className="min-w-0 flex-[999_1_30rem]">
            <RecipeEditor initial={draft} people={people} cancelHref="/recipes" notice={notice} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {header}
      {error && (
        <Alert kind="error" title={error} />
      )}

      {mode === "voice" && (
        <section className="flex flex-col items-start gap-4">
          <p className="max-w-prose text-base text-muted-foreground">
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
          {recording && <p className="text-base text-muted-foreground">Listening. Press stop when you’re done.</p>}
          {busy && <p className="text-base text-muted-foreground">{busy}</p>}
        </section>
      )}
    </div>
  );
}
