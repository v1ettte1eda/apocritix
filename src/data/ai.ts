import { ANSWERS } from "./answers";
import { ASSESSMENT, DEMO_PATIENT } from "./patient";
import { findingsFor, personalize, type Exam } from "./live";
import { RULES } from "./aiRules";

/**
 * The assistant runs in one of three clearly labeled modes:
 *  - "claude": live AI through the claude.ai artifact "sample" capability
 *    (uses the viewer's own claude.ai session; no API key in the page).
 *  - "server": live AI through the project's own backend (api/assistant.ts),
 *    which keeps the API key server-side. Enabled when VITE_ASSISTANT_URL is set.
 *  - "demo": no live AI connected; scripted answers from reviewed content.
 * Safety questions are always answered by fixed, reviewed text and never sent to a model.
 */
export type Turn = { role: "user" | "assistant"; content: string };
export type AiMode = "claude" | "server" | "demo";
export interface Assistant {
  mode: AiMode;
  ask?: (turns: Turn[], onText: (text: string) => void) => Promise<string>;
}

type SampleFn = (
  input: string | Turn[],
  opts?: { onText?: (p: { text: string }) => void; cache?: boolean; modelTier?: "quick" | "default" | "complex" },
) => Promise<{ text: string; truncated?: boolean }>;

const SERVER = (import.meta.env.VITE_ASSISTANT_URL as string | undefined)?.trim();

let pending: Promise<Assistant> | null = null;
let disabled = false;

function viaClaude(): Promise<SampleFn | null> {
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  return c?.use ? (c.use("sample") as Promise<SampleFn | null>).catch(() => null) : Promise.resolve(null);
}

export function getAssistant(): Promise<Assistant> {
  if (disabled) return Promise.resolve({ mode: "demo" });
  if (!pending) {
    pending = (async () => {
      const sample = await viaClaude();
      if (sample)
        return {
          mode: "claude" as const,
          ask: async (turns: Turn[], onText: (t: string) => void) => {
            const res = await sample(turns, { cache: false, modelTier: "quick", onText: ({ text }) => text && onText(text) });
            return res.text;
          },
        };
      if (SERVER)
        return {
          mode: "server" as const,
          ask: async (turns: Turn[], onText: (t: string) => void) => {
            const r = await fetch(SERVER, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns }) });
            if (!r.ok) throw Object.assign(new Error(`assistant ${r.status}`), { code: r.status === 429 ? "rate_limited" : "server" });
            const { text } = (await r.json()) as { text: string };
            onText(text);
            return text;
          },
        };
      return { mode: "demo" as const };
    })();
  }
  return pending;
}

/** Stop using live AI for the rest of the visit (viewer declined). */
export function disableAi() {
  disabled = true;
  pending = null;
}

function context(exam: Exam) {
  const content = ANSWERS.map((a) => `- ${personalize(a.question, exam)} ${personalize(a.text, exam)}`).join("\n");
  const record = findingsFor(exam)
    .map((f) => `- ${f.label}: right eye ${f.od}, left eye ${f.os} (typical ${f.typical}). ${f.plain}`)
    .join("\n");
  return `REVIEWED PATIENT-EDUCATION CONTENT
${content}

PATIENT RECORD (clinician-entered; fictional demo patient ${DEMO_PATIENT.name}, age ${DEMO_PATIENT.age}, exam ${DEMO_PATIENT.examDate})
${record}
Optometrist's assessment: ${ASSESSMENT.summary}
Plan: ${ASSESSMENT.plan.join(" ")} Next visit ${ASSESSMENT.nextVisit}.`;
}

/**
 * Conversation for the model. In "claude" mode the rules travel with the first
 * message; in "server" mode the server adds the rules itself and only the
 * context and turns are sent.
 */
export function buildInput(question: string, exam: Exam, history: Turn[], mode: AiMode): Turn[] {
  const recent = history.slice(-6);
  const first = `${mode === "claude" ? `${RULES}\n\n` : ""}${context(exam)}\n\nThe patient's question follows.`;
  const turns: Turn[] = [];
  if (recent.length) {
    turns.push({ role: "user", content: `${first}\n\n${recent[0].content}` }, ...recent.slice(1));
    turns.push({ role: "user", content: question });
  } else {
    turns.push({ role: "user", content: `${first}\n\n${question}` });
  }
  // the conversation must alternate and start with the user
  return turns.filter((t, i, a) => i === 0 || t.role !== a[i - 1].role);
}
