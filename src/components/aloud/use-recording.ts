import { useCallback, useEffect, useRef, useState } from "react";

const TICK = 100;
const BARS = 14;
// A recording is sent in pieces, cut where the person pauses, so a long one is never lost or too big to send.
const PIECE_MIN = 8_000;
const PIECE_MAX = 60_000;
const PAUSE = 600;
const FAINTEST = 0.004;
const LONGEST = 20 * 60_000;

type Piece = { recorder: MediaRecorder; since: number; spoke: boolean; done: Promise<void> };
type Live = { stream: MediaStream; audio: AudioContext; timer: number; piece: Piece; keep: boolean; lock?: WakeLockSentinel };

export type MicProblem = "blocked" | "none";

/** Records from the microphone. `onPiece` gets each piece in order, and `onEnd` is called if the recording stops by itself. */
export function useRecording({ onPiece, onEnd }: { onPiece: (audio: Blob) => void; onEnd: () => void }) {
  const live = useRef<Live>(null);
  const attempt = useRef(0);
  const calls = useRef({ onPiece, onEnd });
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));

  useEffect(() => {
    calls.current = { onPiece, onEnd };
  });

  const close = useCallback(async (keep: boolean) => {
    attempt.current++;
    const now = live.current;
    if (!now) return;
    live.current = null;
    now.keep = keep;
    window.clearInterval(now.timer);
    if (now.piece.recorder.state !== "inactive") now.piece.recorder.stop();
    await now.piece.done;
    now.stream.getTracks().forEach((t) => t.stop());
    void now.audio.close();
    void now.lock?.release();
  }, []);

  const start = useCallback(async (): Promise<MicProblem | "cancelled" | undefined> => {
    await close(false);
    const mine = ++attempt.current;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return "none";
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (mine !== attempt.current) return "cancelled";
      return err instanceof DOMException && err.name === "NotAllowedError" ? "blocked" : "none";
    }
    if (mine !== attempt.current) {
      stream.getTracks().forEach((t) => t.stop());
      return "cancelled";
    }

    const audio = new AudioContext();
    void audio.resume();
    const meter = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(meter);
    const wave = new Float32Array(meter.fftSize);

    const record = (): Piece => {
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      const piece: Piece = { recorder, since: Date.now(), spoke: false, done: Promise.resolve() };
      piece.done = new Promise((resolve) => {
        recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
        recorder.onstop = () => {
          if (now.keep && piece.spoke && chunks.length) calls.current.onPiece(new Blob(chunks, { type: recorder.mimeType }));
          resolve();
        };
      });
      recorder.start();
      return piece;
    };

    const now = { stream, audio, keep: true } as Live;
    now.piece = record();
    live.current = now;
    setSeconds(0);
    setLevels(Array(BARS).fill(0));

    const began = Date.now();
    let loudest = 0;
    let quietSince = began;
    now.timer = window.setInterval(() => {
      const time = Date.now();
      meter.getFloatTimeDomainData(wave);
      const level = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
      loudest = Math.max(level, loudest * 0.995);
      // Without a running meter we can't tell, so count it as speech and keep everything.
      const speaking = audio.state !== "running" || level > Math.max(FAINTEST, loudest * 0.25);
      if (speaking) {
        quietSince = time;
        now.piece.spoke = true;
      }
      const age = time - now.piece.since;
      if ((age > PIECE_MIN && now.piece.spoke && time - quietSince > PAUSE) || age > PIECE_MAX) {
        const before = now.piece;
        now.piece = record();
        before.recorder.stop();
      }
      setSeconds(Math.floor((time - began) / 1000));
      setLevels((l) => [...l.slice(1), loudest ? Math.min(1, level / Math.max(loudest, 0.02)) : 0]);
      if (time - began > LONGEST) calls.current.onEnd();
    }, TICK);
    stream.getAudioTracks()[0].onended = () => live.current === now && calls.current.onEnd();
    // Keeps a phone's screen on. Recording stops when it locks.
    navigator.wakeLock?.request("screen").then(
      (lock) => (live.current === now ? (now.lock = lock) : void lock.release()),
      () => {},
    );
  }, [close]);

  useEffect(() => () => void close(false), [close]);

  const stop = useCallback(() => close(true), [close]);
  const cancel = useCallback(() => close(false), [close]);
  return { start, stop, cancel, seconds, levels };
}
