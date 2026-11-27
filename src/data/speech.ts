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

/* ---------- the most natural voice this device has ---------- */

// Voices that sound like a real person (Apple Premium/Enhanced, Microsoft "Natural",
// Google's network voices). Warm female voices first; robotic ones last.
const PREFERRED = [
  "ava (premium)", "zoe (premium)", "samantha (premium)", "ava (enhanced)", "zoe (enhanced)", "samantha (enhanced)",
  "allison (enhanced)", "susan (enhanced)", "evan (enhanced)",
  "microsoft ava online", "microsoft emma online", "microsoft jenny online", "microsoft aria online", "microsoft michelle online",
  "google us english", "google uk english female",
  "ava", "zoe", "samantha", "allison", "karen", "moira", "tessa",
];
let voicesCache: SpeechSynthesisVoice[] = [];
function loadVoices() {
  try {
    voicesCache = window.speechSynthesis?.getVoices() ?? [];
  } catch {
    voicesCache = [];
  }
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  try {
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
  } catch {
    /* older browsers */
  }
}

function score(v: SpeechSynthesisVoice, lang: string) {
  const n = v.name.toLowerCase();
  const vl = v.lang.toLowerCase().replace("_", "-");
  const want = lang.toLowerCase();
  let sc = 0;
  if (vl === want) sc += 40;
  else if (vl.split("-")[0] === want.split("-")[0]) sc += 25;
  else return -1;
  if (/natural|neural|premium|enhanced|network|wavenet|studio/.test(n)) sc += 100;
  const i = PREFERRED.findIndex((p) => n.includes(p));
  if (i >= 0) sc += 60 - i;
  if (/compact|espeak|robot|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|organ|albert|fred|junior|ralph|jester|superstar|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed/.test(n)) sc -= 200;
  if (!v.localService) sc += 5; // online voices are usually the neural ones
  return sc;
}

export function bestVoice(lang: string): SpeechSynthesisVoice | null {
  if (!voicesCache.length) loadVoices();
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voicesCache) {
    const sc = score(v, lang);
    if (sc > bestScore) {
      best = v;
      bestScore = sc;
    }
  }
  return best;
}

/* ---------- real recorded narration (a human voice), when provided ---------- */
// Drop MP3 files into public/narration/ and list their ids in public/narration/manifest.json.
// Any Listen button whose id is listed plays the recording instead of a computer voice.
let recorded: Promise<Set<string>> | null = null;
function recordings() {
  if (!recorded) {
    recorded = fetch(`${import.meta.env.BASE_URL}narration/manifest.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : []))
      .then((ids: unknown) => new Set(Array.isArray(ids) ? (ids as string[]) : []))
      .catch(() => new Set<string>());
  }
  return recorded;
}
if (typeof window !== "undefined") setTimeout(() => recordings(), 1500); // ready before the first click (keeps iOS happy)
let audioEl: HTMLAudioElement | null = null;
async function playRecording(id: string, my: number): Promise<boolean> {
  const ids = await recordings();
  if (!ids.has(id) || my !== token) return false;
  return new Promise<boolean>((resolve) => {
    const a = new Audio(`${import.meta.env.BASE_URL}narration/${id}.mp3`);
    audioEl = a;
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
    a.play().catch(() => resolve(false));
  });
}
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
export async function speak(text: string, lang: Lang, recordingId?: string): Promise<void> {
  const voice = LANGS.find((l) => l.id === lang)?.voice ?? "en-US";
  stopSpeaking();
  const my = ++token;
  if (recordingId && lang === "en" && (await playRecording(recordingId, my))) return;
  if (my !== token) return;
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
      const v = bestVoice(voice);
      if (v) u.voice = v;
      // a calm, natural pace; slightly slower for the clearer neural voices
      u.rate = v && /natural|neural|premium|enhanced|network/i.test(v.name) ? 0.97 : 0.92;
      u.pitch = 1.02;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    });
  }
}

export function stopSpeaking() {
  token++;
  try {
    audioEl?.pause();
  } catch {
    /* not playing */
  }
  audioEl = null;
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
  await speak(text, lang, id);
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
