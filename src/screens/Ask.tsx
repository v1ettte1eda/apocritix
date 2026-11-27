import { useEffect, useRef, useState } from "react";
import { ANSWERS, reply, type Answer, type Reply } from "../data/answers";
import { buildInput, disableAi, getAssistant, type AiMode } from "../data/ai";
import { personalize, useExam } from "../data/live";
import type { StructureId } from "../data/anatomy";
import type { ScreenId } from "../ui/Screens";
import { DEMO_PATIENT } from "../data/patient";

interface Props {
  onExplore: (id: StructureId, useRecorded: boolean) => void;
  onGo: (screen: ScreenId) => void;
}

type Msg = { id: number; from: "you" | "eye"; text?: string; reply?: Reply; ai?: { text: string; done: boolean; extra?: Answer } };

const STARTERS = ["my-diagnosis", "cup", "pressure", "drops", "blind", "family"];

let nextId = 1;

export default function Ask({ onExplore, onGo }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: nextId++,
      from: "eye",
      text: `Hi ${DEMO_PATIENT.name.split(" ")[0]}. I can explain your recent exam and how the eye works, using only content your eye-care team has reviewed. I can't diagnose or change your treatment.`,
    },
  ]);
  const [q, setQ] = useState("");
  const exam = useExam();
  const [thinking, setThinking] = useState(false);
  const [mode, setMode] = useState<AiMode>("demo");
  const ai = mode !== "demo";
  const end = useRef<HTMLDivElement>(null);
  const lastTopic = useRef("");

  useEffect(() => {
    let live = true;
    getAssistant().then((a) => live && setMode(a.mode));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, thinking]);

  const ask = (text: string) => {
    const t = text.trim();
    if (!t || thinking) return;
    setMsgs((m) => [...m, { id: nextId++, from: "you", text: t }]);
    setQ("");
    setThinking(true);
    let scripted = reply(t);
    // Demo mode keeps the thread: a short follow-up ("what about my left eye?") is read with the last topic.
    if (scripted.kind === "unknown" && lastTopic.current && t.split(/\s+/).length <= 7) {
      const again = reply(`${lastTopic.current} ${t}`);
      if (again.kind === "answer") scripted = again;
    }
    if (scripted.kind === "answer") lastTopic.current = scripted.answer.keywords.slice(0, 2).join(" ");
    const fallback = () =>
      // A short pause so the reply reads as a reply, not a page jump
      setTimeout(() => {
        setMsgs((m) => [...m, { id: nextId++, from: "eye", reply: scripted }]);
        setThinking(false);
      }, 450);
    // Safety rules always win and never go to the model.
    if (scripted.kind === "safety" || !ai) return void fallback();
    getAssistant().then(async (assistant) => {
      if (!assistant.ask) return fallback();
      const history = msgs
        .slice(1)
        .map((m) => ({
          role: m.from === "you" ? ("user" as const) : ("assistant" as const),
          content: m.text ?? m.ai?.text ?? (m.reply && m.reply.kind === "answer" ? m.reply.answer.text : m.reply?.text) ?? "",
        }))
        .filter((x) => x.content);
      const id = nextId++;
      const extra = scripted.kind === "answer" ? scripted.answer : undefined;
      const put = (text: string, done: boolean) =>
        setMsgs((m) => (m.some((x) => x.id === id) ? m.map((x) => (x.id === id ? { ...x, ai: { text, done, extra } } : x)) : [...m, { id, from: "eye", ai: { text, done, extra } }]));
      try {
        const text = await assistant.ask(buildInput(t, exam, history, assistant.mode), (partial) => {
          setThinking(false);
          put(partial, false);
        });
        const res = { text: text ?? "" };
        if (!res.text.trim()) {
          setMsgs((m) => m.filter((x) => x.id !== id));
          return fallback();
        }
        put(res.text.trim(), true);
        setThinking(false);
      } catch (err) {
        if ((err as { code?: string })?.code === "not_granted") {
          disableAi();
          setMode("demo");
        }
        setMsgs((m) => m.filter((x) => x.id !== id));
        fallback();
      }
    });
  };

  const asked = new Set([
    ...msgs.filter((m) => m.reply?.kind === "answer").map((m) => (m.reply as { answer: { id: string } }).answer.id),
    ...msgs.filter((m) => m.ai?.extra).map((m) => m.ai!.extra!.id),
  ]);
  const suggestions = ANSWERS.filter((a) => !asked.has(a.id)).sort((a, b) => {
    const ia = STARTERS.indexOf(a.id);
    const ib = STARTERS.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }).slice(0, 6);

  return (
    <div className="page page--ask">
      <header className="page__head">
        <p className="eyebrow">Ask about your eye</p>
        <h1 className="page__title">Questions about your exam, answered from reviewed content</h1>
        <div className="illus" role="note">
          <span id="ai-mode" className={`illus__tag${ai ? " illus__tag--ai" : ""}`}>
            {mode === "claude" ? "Live AI · Claude" : mode === "server" ? "Live AI · secure server" : "Demo mode · no live AI"}
          </span>
          <p>
            {ai
              ? "Answers are written by Claude but limited to reviewed patient-education content and what your optometrist recorded. Safety questions always get fixed, reviewed replies. It can't diagnose, read scans or change your treatment."
              : "No live AI is connected, so this demo matches your question to answers written for patients and to what your optometrist recorded. It keeps track of the topic for short follow-up questions. It doesn't generate medical advice, read scans, or diagnose."}{" "}
            In this demo the patient and exam results are fictional.
          </p>
        </div>
      </header>

      <section className="chat" aria-label="Conversation">
        <div className="chat__log" aria-live="polite">
          {msgs.map((m) => (
            <div key={m.id} className={`bubble bubble--${m.from}`}>
              {m.text && <p>{m.text}</p>}
              {m.reply && <ReplyView r={m.reply} onExplore={onExplore} onGo={onGo} onAsk={ask} />}
              {m.ai && <AiView a={m.ai} onExplore={onExplore} onGo={onGo} />}
            </div>
          ))}
          {thinking && (
            <div className="bubble bubble--eye bubble--typing" aria-label="Writing a reply">
              <span />
              <span />
              <span />
            </div>
          )}
          <div ref={end} />
        </div>

        <div className="chat__suggest" role="group" aria-label="Suggested questions">
          {suggestions.map((a) => (
            <button key={a.id} id={`ask-${a.id}`} type="button" className="chip" onClick={() => ask(personalize(a.question, exam))}>
              {personalize(a.question, exam)}
            </button>
          ))}
        </div>

        <form
          className="chat__form"
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <label htmlFor="ask-input" className="sr-only">
            Your question
          </label>
          <input
            id="ask-input"
            type="text"
            value={q}
            maxLength={300}
            placeholder="Type a question, e.g. why does pressure matter?"
            autoComplete="off"
            onChange={(e) => setQ(e.target.value)}
          />
          <button id="ask-send" type="submit" className="btn" disabled={!q.trim() || thinking}>
            Ask
          </button>
        </form>
      </section>
    </div>
  );
}

function AiView({ a, onExplore, onGo }: { a: NonNullable<Msg["ai"]>; onExplore: Props["onExplore"]; onGo: Props["onGo"] }) {
  const x = a.extra;
  return (
    <>
      <p>
        {a.text}
        {!a.done && <span className="caret" aria-hidden="true" />}
      </p>
      {a.done && (
        <>
          <p className="bubble__src">AI answer · limited to reviewed content and your exam notes (sample data)</p>
          {x?.show && (
            <div className="bubble__actions">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => (x.show!.structure ? onExplore(x.show!.structure, x.show!.structure === "disc") : onGo(x.show!.screen!))}
              >
                {x.show.label}
              </button>
            </div>
          )}
          {x?.ask && (
            <p className="bubble__ask">
              <span>Ask at your next visit:</span> “{x.ask}”
            </p>
          )}
        </>
      )}
    </>
  );
}

function ReplyView({
  r,
  onExplore,
  onGo,
  onAsk,
}: {
  r: Reply;
  onExplore: Props["onExplore"];
  onGo: Props["onGo"];
  onAsk: (q: string) => void;
}) {
  const exam = useExam();
  if (r.kind === "safety") {
    return (
      <div className={r.urgent ? "safety safety--urgent" : "safety"}>
        <span className="safety__tag">{r.urgent ? "Get care now" : "Ask your optometrist"}</span>
        <p>{r.text}</p>
      </div>
    );
  }
  if (r.kind === "unknown") {
    return (
      <>
        <p>{r.text}</p>
        <button type="button" className="link-btn" onClick={() => onAsk("What should I ask my optometrist?")}>
          See good questions to ask →
        </button>
      </>
    );
  }
  const a = r.answer;
  return (
    <>
      <p>{a.source === "record" ? personalize(a.text, exam) : a.text}</p>
      <p className="bubble__src">{a.source === "record" ? "From your optometrist's exam notes (sample data)" : "From reviewed patient-education content"}</p>
      <div className="bubble__actions">
        {a.show && (
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => (a.show!.structure ? onExplore(a.show!.structure, a.show!.structure === "disc") : onGo(a.show!.screen!))}
          >
            {a.show.label}
          </button>
        )}
      </div>
      {a.ask && (
        <p className="bubble__ask">
          <span>Ask at your next visit:</span> “{a.ask}”
        </p>
      )}
    </>
  );
}
