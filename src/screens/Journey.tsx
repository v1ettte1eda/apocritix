import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useExam } from "../data/live";
import { play, stopAll, useNowPlaying } from "../data/speech";
import ListenButton from "../ui/ListenButton";

const JourneyEye = lazy(() => import("../eye/JourneyEye"));

/** Each chapter is a camera position along the fly-through (0 = outside, 1 = at the optic disc). */
const CHAPTERS = [
  { at: 0, label: "The eye", title: "This is a human eye.", text: "About 24 millimeters across. Everything you see starts here." },
  { at: 0.22, label: "Cornea & lens", title: "Light enters through the cornea and lens.", text: "Together they focus it onto the back of the eye." },
  { at: 0.46, label: "Retina", title: "The retina turns light into signals.", text: "About 1.2 million nerve fibers carry those signals to the brain." },
  { at: 0.7, label: "Optic disc", title: "They all leave through one spot: the optic disc.", text: "This is where glaucoma does its damage, slowly and without pain." },
  { at: 1, label: "Your result", title: "", text: "" }, // filled with the patient's own number below
];

/**
 * "A journey into the eye": a chapter viewer. Visitors pick a chapter (or use Previous /
 * Next / arrow keys) and the camera glides there. Every chapter can be read aloud, or
 * "Play all" narrates the whole journey, moving chapter by chapter.
 */
export default function Journey({ onTour, onExplore }: { onTour: () => void; onExplore: () => void }) {
  const exam = useExam();
  const sec = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [auto, setAuto] = useState(false);
  const autoRef = useRef(false);
  const now = useNowPlaying();

  // run the 3D scene only while the section is on (or near) screen; once created it stays mounted
  useEffect(() => {
    const el = sec.current;
    if (!el || typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (near) setMounted(true);
  }, [near]);

  const chapters = CHAPTERS.map((c, i) =>
    i === CHAPTERS.length - 1
      ? {
          ...c,
          title: `Maya's cup-to-disc ratio: ${exam.cdr.toFixed(2)}.`,
          text: "A larger cup can mean lost nerve fibers. Apocritix shows every patient their own result, in 3D.",
        }
      : c,
  );

  const goTo = useCallback((i: number) => {
    const n = Math.max(0, Math.min(CHAPTERS.length - 1, i));
    setStep(n);
    progress.current = CHAPTERS[n].at;
  }, []);

  // stop "play all" if the visitor stops the audio or starts another reading
  useEffect(() => {
    if (autoRef.current && now !== null && !now.startsWith("journey-")) {
      autoRef.current = false;
      setAuto(false);
    }
  }, [now]);

  const playAll = async () => {
    if (autoRef.current) {
      autoRef.current = false;
      setAuto(false);
      stopAll();
      return;
    }
    autoRef.current = true;
    setAuto(true);
    for (let i = step; i < chapters.length; i++) {
      if (!autoRef.current) return;
      goTo(i);
      await play(`journey-all-${i}`, `${chapters[i].title} ${chapters[i].text}`);
      if (!autoRef.current) return;
      await new Promise((r) => setTimeout(r, 450));
    }
    autoRef.current = false;
    setAuto(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input,textarea,select")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      goTo(step + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      goTo(step - 1);
    }
  };

  // keep the current chapter button in view in the scrollable row (phones)
  useEffect(() => {
    const b = document.getElementById(`journey-ch-${step}`);
    const row = b?.closest(".journey__chapters") as HTMLElement | null;
    if (!b || !row || row.scrollWidth <= row.clientWidth) return;
    const left = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [step]);

  const c = chapters[step];
  const last = step === chapters.length - 1;

  return (
    <section id="sec-journey" ref={sec} className="journey" aria-label="A journey into the eye" onKeyDown={onKey}>
      <div className="journey__stage" aria-hidden="true">
        {mounted && (
          <Suspense fallback={null}>
            <JourneyEye progress={progress} cdr={exam.cdr} active={near} />
          </Suspense>
        )}
      </div>

      <div className="journey__copy">
        <nav className="journey__chapters" aria-label="Chapters">
          <ol>
            {chapters.map((ch, i) => (
              <li key={i}>
                <button
                  id={`journey-ch-${i}`}
                  type="button"
                  className={`jch${i === step ? " jch--on" : ""}${i < step ? " jch--done" : ""}`}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => goTo(i)}
                >
                  <span className="jch__n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="jch__label">{ch.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <p className="eyebrow">
          A journey into the eye · Chapter {step + 1} of {chapters.length}
        </p>
        <div key={step} className={`journey__step is-on${last ? " journey__step--result" : ""}`} aria-live="polite">
          <h2 className="journey__title">{c.title}</h2>
          <p className="journey__text">{c.text}</p>
        </div>

        <div className="journey__controls">
          <button id="journey-prev" type="button" className="jbtn" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Previous chapter">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button id="journey-next" type="button" className="jbtn jbtn--next" onClick={() => goTo(step + 1)} disabled={last}>
            {last ? "Done" : `Next: ${chapters[step + 1].label}`}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <ListenButton id={`journey-${step}`} text={() => `${c.title} ${c.text}`} label="Listen" />
          <button id="journey-playall" type="button" className={`listen listen--ghost${auto ? " listen--on" : ""}`} aria-pressed={auto} onClick={playAll}>
            <span className="listen__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">{auto ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <path d="M7 5v14l12-7z" />}</svg>
            </span>
            <span className="listen__text">{auto ? "Stop tour" : "Play all with audio"}</span>
          </button>
        </div>

        {last && (
          <div className="hero__cta journey__cta">
            <button id="journey-tour" type="button" className="btn" onClick={onTour}>
              Watch the guided demo
            </button>
            <button id="journey-3d" type="button" className="btn btn--ghost" onClick={onExplore}>
              Explore it yourself
            </button>
          </div>
        )}
      </div>

      <p className="journey__note">Illustrative reference model · fictional patient</p>
    </section>
  );
}
