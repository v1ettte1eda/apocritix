import { useState } from "react";
import { PT, setQuiz, useQuiz } from "../data/patientTools";
import type { Lang } from "../data/takehome";

/**
 * Teach-back style "quick check": three questions answered before and after the
 * patient explores. The before round only records; the after round explains each answer.
 */
export default function QuickCheck({ lang }: { lang: Lang }) {
  const t = PT[lang].quiz;
  const res = useQuiz();
  const round: "before" | "after" = res.before === null ? "before" : "after";
  const [step, setStep] = useState<number | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const q = step !== null ? t.questions[step] : null;
  const picked = step !== null ? picks[step] : undefined;
  const showWhy = round === "after" && picked !== undefined;

  const start = () => {
    setPicks([]);
    setStep(0);
  };
  const choose = (i: number) => {
    if (step === null || (round === "after" && picked !== undefined)) return;
    const next = [...picks];
    next[step] = i;
    setPicks(next);
  };
  const advance = () => {
    if (step === null) return;
    if (step < t.questions.length - 1) return setStep(step + 1);
    const score = picks.filter((p, i) => p === t.questions[i].answer).length;
    setQuiz(round === "before" ? { before: score } : { after: score });
    setStep(null);
  };

  return (
    <section className="qc" aria-labelledby="qc-h">
      <div className="qc__head">
        <h2 id="qc-h" className="block__title">
          {t.head}
        </h2>
        {(res.before !== null || res.after !== null) && step === null && (
          <button id="qc-reset" type="button" className="linkbtn" onClick={() => setQuiz({ before: null, after: null })}>
            {t.reset}
          </button>
        )}
      </div>

      {step === null && (
        <>
          {res.before === null && <p className="qc__intro">{t.intro}</p>}
          {res.before !== null && res.after === null && <p className="qc__intro">{t.doneBefore(res.before)}</p>}
          {res.before !== null && res.after !== null && (
            <div className="qc__result" role="status">
              <p className="qc__score">{t.result(res.before, res.after)}</p>
              <div className="qc__bars" aria-hidden="true">
                <span>
                  <i style={{ width: `${(res.before / 3) * 100}%` }} />
                  <b>{t.before}</b>
                </span>
                <span className="qc__bar--after">
                  <i style={{ width: `${(res.after / 3) * 100}%` }} />
                  <b>{t.after}</b>
                </span>
              </div>
            </div>
          )}
          {res.after === null && (
            <button id="qc-start" type="button" className="btn btn--sm" onClick={start}>
              {res.before === null ? t.start : t.again}
            </button>
          )}
          <p className="fine">{t.privacy}</p>
        </>
      )}

      {q && step !== null && (
        <div className="qc__q">
          <p className="qc__meta">
            {round === "before" ? t.before : t.after} · {t.of(step + 1)}
          </p>
          <p className="qc__question" id={`qc-q${step}`}>
            {q.q}
          </p>
          <div className="qc__opts" role="radiogroup" aria-labelledby={`qc-q${step}`}>
            {q.options.map((o, i) => {
              const on = picked === i;
              const mark = showWhy ? (i === q.answer ? " qc__opt--right" : on ? " qc__opt--wrong" : "") : "";
              return (
                <button
                  key={o}
                  id={`qc-opt-${i}`}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`qc__opt${on ? " qc__opt--on" : ""}${mark}`}
                  onClick={() => choose(i)}
                >
                  {o}
                </button>
              );
            })}
          </div>
          {showWhy && (
            <p className="qc__why" role="status">
              <strong>{picked === q.answer ? t.correct : t.notQuite}</strong> {q.why}
            </p>
          )}
          <button id="qc-next" type="button" className="btn btn--sm" disabled={picked === undefined} onClick={advance}>
            {step < t.questions.length - 1 ? t.next : t.finish}
          </button>
        </div>
      )}
    </section>
  );
}
