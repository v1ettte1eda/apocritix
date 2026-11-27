import type { ShareConfig } from "../screens/shareConfig";
import type { Exam } from "./live";

/**
 * Shareable take-home links.
 *
 * Personal links (#p-<id>) save a share record (fictional demo data only) in the
 * claude.ai artifact database, so they work when the app is hosted as a claude.ai
 * artifact and the person opening the link is signed in. Everywhere else the app
 * falls back to the always-available demo link (#patient), which opens the
 * standard demo take-home. A production version would use the practice's patient
 * portal or a HIPAA-compliant backend instead.
 */
export const ARTIFACT_URL = "https://claude.ai/artifact/AgnK1XcwE7kyxpGv54WqiE";

export interface ShareRecord {
  config: ShareConfig;
  exam: Exam;
  image?: string;
  imageSource?: "upload" | "sample";
  createdAt: number;
  fictional: true;
}

type Doc = { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: Record<string, unknown>): Promise<void> };
type Db = { doc(path: string): Doc };

const claude = () => (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
let dbP: Promise<Db | null> | null = null;
export function getDb(): Promise<Db | null> {
  if (!dbP) {
    const c = claude();
    dbP = c?.use ? (c.use("db") as Promise<Db | null>).catch(() => null) : Promise.resolve(null);
  }
  return dbP;
}

export function shareBase() {
  const env = (import.meta.env.VITE_SHARE_BASE as string | undefined)?.trim();
  if (env) return env;
  if (claude()) return ARTIFACT_URL;
  return location.origin + location.pathname;
}

export const DEMO_LINK_HASH = "patient";

/** Your own server's share endpoint (set VITE_SHARE_API=/api/share when you host the site yourself). */
const SHARE_API = (import.meta.env.VITE_SHARE_API as string | undefined)?.trim();

export function parseShareHash(hash: string): { kind: "demo" } | { kind: "personal"; id: string } | null {
  const h = hash.replace(/^#/, "");
  if (h === DEMO_LINK_HASH) return { kind: "demo" };
  const m = /^p-([a-z0-9]{6,20})$/.exec(h);
  return m ? { kind: "personal", id: m[1] } : null;
}

function shrink(src: string, max = 640): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => resolve("");
    img.src = src;
  });
}

/** Saves a share record and returns its personal link, or null if saving isn't available here. */
export async function createShare(rec: Omit<ShareRecord, "createdAt" | "fictional">): Promise<{ url: string; personal: boolean }> {
  const db = await getDb();
  if (!db && SHARE_API) {
    try {
      const image = rec.image ? await shrink(rec.image) : "";
      const record = JSON.parse(JSON.stringify({ ...rec, image: image || undefined, createdAt: Date.now(), fictional: true }));
      const r = await fetch(SHARE_API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ record }) });
      if (r.ok) {
        const { id } = (await r.json()) as { id: string };
        if (/^[a-z0-9]{6,20}$/.test(id)) return { url: `${shareBase()}#p-${id}`, personal: true };
      }
    } catch {
      /* fall through to the demo link */
    }
  }
  if (!db) return { url: `${shareBase()}#${DEMO_LINK_HASH}`, personal: false };
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  const image = rec.image ? await shrink(rec.image) : "";
  const body: Record<string, unknown> = { ...rec, image: image || undefined, createdAt: Date.now(), fictional: true };
  if (!image) delete body.image;
  try {
    await db.doc(`shares/${id}`).set(JSON.parse(JSON.stringify(body)));
    return { url: `${shareBase()}#p-${id}`, personal: true };
  } catch {
    return { url: `${shareBase()}#${DEMO_LINK_HASH}`, personal: false };
  }
}

export async function loadShare(id: string): Promise<ShareRecord | null> {
  const db = await getDb();
  if (!db && SHARE_API) {
    try {
      const r = await fetch(`${SHARE_API}?id=${encodeURIComponent(id)}`);
      if (!r.ok) return null;
      return ((await r.json()) as { record: ShareRecord }).record ?? null;
    } catch {
      return null;
    }
  }
  if (!db) return null;
  try {
    const snap = await db.doc(`shares/${id}`).get();
    return snap.exists ? (snap.data() as unknown as ShareRecord) : null;
  } catch {
    return null;
  }
}
