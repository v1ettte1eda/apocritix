import { useSyncExternalStore } from "react";
import { LANGS, type Lang } from "./takehome";
/**
 * Read-aloud for the take-home page. Uses the claude.ai "tts" capability when the
 * page runs as an artifact that grants it, otherwise the browser's own speech.
 */
type Tts = { speak: (text: string, opts?: { language?: string }) => Promise<void>; stop: () => void };

let ttsP: Promise<Tts | null> | null = null;
function getTts(): Promise<Tts | null> {
  if (!ttsP) {
    const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
    ttsP = c?.use ? (c.use("tts") as Promise<Tts | null>).catch(() => null) : Promise.resolve(null);
  }
  return ttsP;
}

export function canSpeak() {
  return typeof window !== "undefined" && ("speechSynthesis" in window || !!(window as unknown as { claude?: unknown }).claude);
}

let current: Tts | null = null;
/** Bumped on every new start or stop, so an older reading never resumes in another voice. */
let token = 0;

/** Splits long text into sentence-sized pieces (Chrome cuts off long single utterances). */
function chunks(text: string, max: number) {
  const parts = text.replace(/\s+/g, " ").trim().match(/[^.!?。！？]+[.!?。！？]*\s*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > max && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Starts reading; resolves when finished or stopped. */
export async function speak(text: string, lang: Lang): Promise<void> {
  const voice = LANGS.find((l) => l.id === lang)?.voice ?? "en-US";
  stopSpeaking();
  const my = ++token;
  const tts = await getTts();
  if (my !== token) return;
  if (tts) {
    current = tts;
    try {
      for (const part of chunks(text, 1800)) {
        if (my !== token) return;
        await tts.speak(part, { language: lang === "en" ? "en" : voice });
      }
      return;
    } catch {
      if (my !== token) return; // stopped on purpose: don't switch to the browser voice
      current = null;
      /* fall through to the browser voice */
    }
  }
  if (!("speechSynthesis" in window)) return;
  for (const part of chunks(text, 220)) {
    if (my !== token) return;
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = voice;
      u.rate = 0.95;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    });
  }
}

export function stopSpeaking() {
  token++;
  try {
    current?.stop();
  } catch {
    /* already stopped */
  }
  current = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/* ---------- one shared player for every Listen button ---------- */

let playing: string | null = null;
let plays = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function useNowPlaying() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => playing,
    () => playing,
  );
}

/** Reads text under an id (one at a time across the site). Resolves when it ends or is stopped. */
export async function play(id: string, text: string, lang: Lang = "en") {
  playing = id;
  emit();
  const run = ++plays;
  await speak(text, lang);
  if (playing === id && run === plays) {
    playing = null;
    emit();
  }
}

export function stopAll() {
  stopSpeaking();
  playing = null;
  emit();
}

/** The readable words in an element: headings, paragraphs and list items, skipping controls and hidden bits. */
export function readableText(el: HTMLElement | null) {
  if (!el) return "";
  const sel = "h1,h2,h3,h4,p,li,figcaption,th,td,dt,dd,blockquote,.read";
  const skip = "button,nav,[aria-hidden='true'],.no-read,.listen,script,style,svg,canvas";
  const nodes = Array.from(el.querySelectorAll<HTMLElement>(sel)).filter((n) => !n.closest(skip));
  const set = new Set(nodes);
  const out: string[] = [];
  for (const n of nodes) {
    let p = n.parentElement;
    let nested = false;
    while (p && p !== el) {
      if (set.has(p)) {
        nested = true;
        break;
      }
      p = p.parentElement;
    }
    if (nested) continue;
    const t = (n.textContent || "").replace(/\s+/g, " ").trim();
    if (t) out.push(/[.!?:]$/.test(t) ? t : t + ".");
  }
  return out.join(" ");
}
