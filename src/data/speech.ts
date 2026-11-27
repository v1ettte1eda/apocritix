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

/** Starts reading; resolves when finished or stopped. */
export async function speak(text: string, lang: Lang): Promise<void> {
  const voice = LANGS.find((l) => l.id === lang)?.voice ?? "en-US";
  stopSpeaking();
  const tts = await getTts();
  if (tts) {
    current = tts;
    try {
      await tts.speak(text.slice(0, 2000), { language: lang === "en" ? "en" : voice });
      return;
    } catch {
      current = null;
      /* fall through to the browser voice */
    }
  }
  if (!("speechSynthesis" in window)) return;
  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice;
    u.rate = 0.95;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  try {
    current?.stop();
  } catch {
    /* already stopped */
  }
  current = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
