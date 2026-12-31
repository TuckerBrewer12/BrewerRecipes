"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ListIcon, TimerIcon, XIcon } from "lucide-react";

import { clock, findTimers } from "@/lib/recipe/timers";
import { cn } from "@/lib/utils";

type Line = { id: string; text: string };
type Props = {
  recipeId: string;
  title: string;
  scaleLabel: string | null;
  ingredients: Line[];
  steps: { id: string; text: string; needs: Line[] }[];
};
type Running = { key: string; label: string; step: number; endsAt: number; rang: boolean };

/** Keeps the phone from going dark while someone's hands are covered in flour. */
function useScreenOn() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const hold = async () => {
      if (document.visibilityState !== "visible" || !navigator.wakeLock) return;
      const got = await navigator.wakeLock.request("screen").catch(() => null); // refused on low battery
      if (gone) void got?.release();
      else lock = got;
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
}

export function CookMode({ recipeId, title, scaleLabel, ingredients, steps }: Props) {
  const [n, setN] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [timers, setTimers] = useState<Running[]>([]);
  const [now, setNow] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  useScreenOn();

  const step = steps[n];
  const last = n === steps.length - 1;

  useEffect(() => {
    if (timers.every((t) => t.rang)) return;
    const tick = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (!timers.some((t) => !t.rang && t.endsAt <= time)) return;
      setTimers((all) => all.map((t) => (t.endsAt <= time ? { ...t, rang: true } : t)));
      const ctx = audio.current;
      if (ctx) {
        for (let i = 0; i < 6; i++) {
          const tone = ctx.createOscillator();
          const volume = ctx.createGain();
          tone.frequency.value = i % 2 ? 880 : 660;
          volume.gain.value = 0.25;
          tone.connect(volume).connect(ctx.destination);
          tone.start(ctx.currentTime + i * 0.35);
          tone.stop(ctx.currentTime + i * 0.35 + 0.25);
        }
      }
      navigator.vibrate?.([400, 200, 400]);
    }, 500);
    return () => clearInterval(tick);
  }, [timers]);

  function startTimer(key: string, label: string, seconds: number, time: number) {
    // Phones only allow sound that a tap set up.
    audio.current ??= new AudioContext();
    void audio.current.resume();
    setNow(time);
    setTimers((all) => [...all.filter((t) => t.key !== key), { key, label, step: n, endsAt: time + seconds * 1000, rang: false }]);
  }

  const go = (to: number) => {
    setN(to);
    setShowAll(false);
    window.scrollTo(0, 0);
  };

  return (
    <main
      className="flex min-h-svh flex-col bg-[#10151c] text-[#f4f6f8]"
      style={{ fontFamily: '"Familjen Grotesk Variable", var(--font-sans)' }}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-5 pt-4 pb-6">
        <header className="flex items-center gap-2">
          <Link href={`/recipes/${recipeId}`} aria-label="Stop cooking" className="-ml-3 flex size-12 items-center justify-center rounded-full outline-offset-2">
            <ChevronLeftIcon className="size-7" />
          </Link>
          <div className="min-w-0 text-lg leading-tight">
            <p className="truncate text-[#a9b4c0]">{title}</p>
            {scaleLabel && <p className="text-[#ffd23f]">{scaleLabel}</p>}
          </div>
          <p className="ml-auto shrink-0 text-lg font-semibold tabular-nums">
            {n + 1} of {steps.length}
          </p>
        </header>

        {timers.length > 0 && (
          <ul aria-label="Timers" className="flex flex-col gap-2">
            {timers.map((t) => (
              <li key={t.key} className={cn("flex items-center gap-3 rounded-2xl px-4 py-2", t.rang ? "bg-[#ffd23f] text-[#10151c]" : "bg-[#1f2832]")}>
                <TimerIcon className="size-5 shrink-0" />
                <span className="text-xl font-semibold tabular-nums" role={t.rang ? "alert" : undefined}>
                  {t.rang ? "Time’s up" : clock((t.endsAt - now) / 1000)}
                </span>
                <button type="button" onClick={() => go(t.step)} className="min-h-11 cursor-pointer text-left opacity-80">
                  Step {t.step + 1}, {t.label}
                </button>
                <button
                  type="button"
                  aria-label={`Clear the timer for step ${t.step + 1}`}
                  onClick={() => setTimers((all) => all.filter((x) => x.key !== t.key))}
                  className="ml-auto flex size-11 cursor-pointer items-center justify-center rounded-full"
                >
                  <XIcon className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <h1
          aria-live="polite"
          className={cn("font-bold tracking-[-0.02em]", step.text.length > 160 ? "text-3xl leading-snug" : step.text.length > 80 ? "text-4xl leading-tight" : "text-5xl leading-[1.06]")}
        >
          {step.text}
        </h1>

        {(showAll ? ingredients : step.needs).length > 0 && (
          <section className="rounded-3xl bg-[#1f2832] px-5 py-4">
            <h2 className="mb-1 text-[#a9b4c0]">{showAll ? "Everything in this recipe" : "For this step"}</h2>
            <ul>
              {(showAll ? ingredients : step.needs).map((l) => (
                <li key={l.id} className="py-1.5 text-xl font-medium">
                  {l.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          {findTimers(step.text).map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => startTimer(`${step.id}:${i}`, t.label, t.seconds, performance.timeOrigin + e.timeStamp)}
              className="flex h-14 cursor-pointer items-center gap-2 rounded-full border-2 border-[#ffd23f] px-6 text-lg font-semibold text-[#ffd23f]"
            >
              <TimerIcon className="size-5" />
              Start {t.label}
            </button>
          ))}
          <button type="button" aria-pressed={showAll} onClick={() => setShowAll((s) => !s)} className="flex h-14 cursor-pointer items-center gap-2 rounded-full px-4 text-lg text-[#a9b4c0]">
            <ListIcon className="size-5" />
            {showAll ? "Just this step" : "All ingredients"}
          </button>
        </div>

        <div className="sticky bottom-0 mt-auto flex gap-3 bg-[#10151c] pt-3 pb-[env(safe-area-inset-bottom)]">
          <button type="button" disabled={n === 0} onClick={() => go(n - 1)} className="h-19 flex-1 cursor-pointer rounded-full bg-[#2b3541] text-xl font-semibold disabled:cursor-default disabled:opacity-40">
            Back
          </button>
          {last ? (
            <Link href={`/recipes/${recipeId}`} className="flex h-19 flex-[2] items-center justify-center rounded-full bg-[#ffd23f] text-2xl font-bold text-[#10151c]">
              Finish
            </Link>
          ) : (
            <button type="button" onClick={() => go(n + 1)} className="h-19 flex-[2] cursor-pointer rounded-full bg-[#ffd23f] text-2xl font-bold text-[#10151c]">
              Next step
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
