/**
 * Share links for your own hosting (Vercel or similar).
 * Stores each take-home share record in Upstash Redis (free tier) for 90 days.
 *
 *   POST /api/share        body: { record }  → { id }
 *   GET  /api/share?id=…                     → { record } or 404
 *
 * Environment (server only): UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 * (or KV_REST_API_URL + KV_REST_API_TOKEN, as Vercel's Upstash integration names them).
 * Demo data only: records must be marked fictional. A real product would need
 * HIPAA-compliant storage, authentication and consent before holding patient data.
 */
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const TTL = 60 * 60 * 24 * 90;
const MAX = 300_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function redis(cmd: (string | number)[]) {
  const r = await fetch(URL_, { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return ((await r.json()) as { result: unknown }).result;
}

const ID = /^[a-z0-9]{6,20}$/;

export async function POST(req: Request) {
  if (!URL_ || !TOKEN) return json({ error: "share storage not configured" }, 503);
  const text = await req.text();
  if (text.length > MAX) return json({ error: "too large" }, 413);
  let record: { fictional?: boolean } | undefined;
  try {
    record = (JSON.parse(text) as { record?: { fictional?: boolean } }).record;
  } catch {
    return json({ error: "bad request" }, 400);
  }
  if (!record || typeof record !== "object" || record.fictional !== true) return json({ error: "bad request" }, 400);
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  try {
    await redis(["SET", `share:${id}`, JSON.stringify(record), "EX", TTL]);
  } catch {
    return json({ error: "storage error" }, 502);
  }
  return json({ id });
}

export async function GET(req: Request) {
  if (!URL_ || !TOKEN) return json({ error: "share storage not configured" }, 503);
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "bad id" }, 400);
  try {
    const v = await redis(["GET", `share:${id}`]);
    if (typeof v !== "string") return json({ error: "not found" }, 404);
    return json({ record: JSON.parse(v) });
  } catch {
    return json({ error: "storage error" }, 502);
  }
}
