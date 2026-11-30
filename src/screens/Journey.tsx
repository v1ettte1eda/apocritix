import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useExam } from "../data/live";

const JourneyEye = lazy(() => import("../eye/JourneyEye"));

const AUTO_MS = 5200;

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
 * Next / arrow keys) and the camera glides there.
 */
export default function Journey({ onTour, onExplore }: { onTour: () => void; onExplore: () => void }) {
  const exam = useExam();
  const sec = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [auto, setAuto] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  // run the 3D scene only while the section is on (or near) screen; once created it stays mounted
  useEffect(() => {
    const el = sec.current;
    if (!el || typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver((es) => setNear(es[es.length - 1].isIntersecting), { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (near) setMounted(true);
  }, [near]);
  // Build the 3D scene early, while the browser is idle, so scrolling down to it never
  // stalls on loading and shader setup; it draws one frame and then waits off screen.
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const t = window.setTimeout(() => {
      if (w.requestIdleCallback) w.requestIdleCallback(() => setMounted(true), { timeout: 2000 });
      else setMounted(true);
    }, 2500);
    return () => window.clearTimeout(t);
  }, []);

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

  // Autoplay: moves to the next chapter every few seconds, silently; stops at the end,
  // when the visitor picks a chapter themselves, or when the section scrolls away.
  useEffect(() => {
    if (!auto) return;
    if (!near || step >= CHAPTERS.length - 1) return setAuto(false);
    const t = setTimeout(() => goTo(step + 1), AUTO_MS);
    return () => clearTimeout(t);
  }, [auto, step, near, goTo]);
  const pick = (i: number) => {
    setAuto(false);
    goTo(i);
  };
  const toggleAuto = () => {
    if (auto) return setAuto(false);
    if (step >= CHAPTERS.length - 1) goTo(0);
    setAuto(true);
  };

  // swipe left/right on phones to change chapter
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s0 = touch.current;
    touch.current = null;
    if (!s0 || (e.target as HTMLElement).closest(".journey__chapters")) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s0.x;
    const dy = t.clientY - s0.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pick(step + (dx < 0 ? 1 : -1));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input,textarea,select")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      pick(step + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      pick(step - 1);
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
    <section id="sec-journey" ref={sec} className="journey" aria-label="A journey into the eye" onKeyDown={onKey} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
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
                  onClick={() => pick(i)}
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
          <button id="journey-prev" type="button" className="jbtn" onClick={() => pick(step - 1)} disabled={step === 0} aria-label="Previous chapter">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button id="journey-next" type="button" className="jbtn jbtn--next" onClick={() => pick(step + 1)} disabled={last}>
            {last ? "Done" : `Next: ${chapters[step + 1].label}`}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button id="journey-auto" type="button" className={`jbtn jbtn--auto${auto ? " is-on" : ""}`} aria-pressed={auto} onClick={toggleAuto}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{auto ? <path d="M8 6v12 M16 6v12" /> : <path d="M8 5.5v13l10.5-6.5z" />}</svg>
            {auto ? "Pause" : last ? "Replay" : "Autoplay"}
          </button>
        </div>
        <div className="journey__bar" aria-hidden="true">
          <i key={`${step}-${auto}`} className={auto ? "is-run" : ""} style={{ width: auto ? undefined : `${(step / (CHAPTERS.length - 1)) * 100}%`, animationDuration: `${AUTO_MS}ms` }} />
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
