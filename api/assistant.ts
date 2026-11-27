/**
 * Optional secure backend for the Apocritix assistant.
 *
 * Deploy on Vercel (this file becomes POST /api/assistant) or adapt to any
 * serverless platform. The Anthropic API key lives ONLY in the server
 * environment (ANTHROPIC_API_KEY) and is never sent to the browser.
 * Then build the front end with VITE_ASSISTANT_URL=/api/assistant.
 *
 * Server-side protections:
 *  - the assistant rules are added here, so a client can't remove them
 *  - safety questions get fixed, reviewed replies and never reach the model
 *  - request size and turn limits, and an allowed-origin check
 */
import { RULES, MAX_CHARS, MAX_TURNS } from "../src/data/aiRules";
import { SAFETY } from "../src/data/answers";

type Turn = { role: "user" | "assistant"; content: string };

const MODEL = process.env.ASSISTANT_MODEL || "claude-haiku-5-5";
const ALLOWED = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);

function json(body: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      ...(origin ? { "access-control-allow-origin": origin, vary: "Origin" } : {}),
    },
  });
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin") || "";
  if (ALLOWED.length && !ALLOWED.includes(origin)) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: { "access-control-allow-origin": origin, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type" },
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin") || "";
  if (ALLOWED.length && origin && !ALLOWED.includes(origin)) return json({ error: "origin not allowed" }, 403);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: "assistant not configured" }, 503, origin);

  let turns: Turn[];
  try {
    turns = ((await req.json()) as { turns: Turn[] }).turns;
  } catch {
    return json({ error: "bad request" }, 400, origin);
  }
  if (!Array.isArray(turns) || !turns.length || turns.length > MAX_TURNS) return json({ error: "bad request" }, 400, origin);
  turns = turns.map((t) => ({ role: t.role === "assistant" ? "assistant" : "user", content: String(t.content ?? "").slice(0, MAX_CHARS) }));
  if (turns[turns.length - 1].role !== "user") return json({ error: "bad request" }, 400, origin);

  // Safety rules always win, server-side too.
  const last = turns[turns.length - 1].content.split("The patient's question follows.").pop() ?? "";
  const rule = SAFETY.find((r) => r.patterns.test(last));
  if (rule) return json({ text: rule.text, safety: true }, 200, origin);

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 400, system: RULES, messages: turns }),
  });
  if (r.status === 429) return json({ error: "busy" }, 429, origin);
  if (!r.ok) return json({ error: "upstream error" }, 502, origin);
  const data = (await r.json()) as { content?: { type: string; text?: string }[] };
  const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
  return json({ text }, 200, origin);
}
