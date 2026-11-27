import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useExam } from "../data/live";

const JourneyEye = lazy(() => import("../eye/JourneyEye"));

const STEPS = [
  { at: 0, title: "This is a human eye.", text: "About 24 millimeters across. Everything you see starts here." },
  { at: 0.2, title: "Light enters through the cornea and lens.", text: "Together they focus it onto the back of the eye." },
  { at: 0.42, title: "The retina turns light into signals.", text: "About 1.2 million nerve fibers carry those signals to the brain." },
  { at: 0.64, title: "They all leave through one spot: the optic disc.", text: "This is where glaucoma does its damage, slowly and without pain." },
  { at: 0.84, title: "", text: "" }, // filled with the patient's own number below
];

/** Scroll-driven fly-through on the website. The camera follows the visitor's scroll. */
export default function Journey({ onTour, onExplore }: { onTour: () => void; onExplore: () => void }) {
  const exam = useExam();
  const sec = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);
  // once the 3D scene exists it stays mounted (iOS limits WebGL contexts; re-creating one causes flashes)
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (near) setMounted(true);
  }, [near]);

  // only run the 3D scene while the section is on (or near) screen
  useEffect(() => {
    const el = sec.current;
    if (!el || typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let raf = 0;
    const tick = () => {
      const el = sec.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
        progress.current = p;
        bar.current?.style.setProperty("--p", String(p));
        let i = 0;
        STEPS.forEach((s, k) => {
          if (p >= s.at) i = k;
        });
        setStep((old) => (old === i ? old : i));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [near]);

  const steps = STEPS.map((s, i) =>
    i === STEPS.length - 1
      ? {
          ...s,
          title: `Maya's cup-to-disc ratio: ${exam.cdr.toFixed(2)}.`,
          text: "A larger cup can mean lost nerve fibers. Apocritix shows every patient their own result, in 3D.",
        }
      : s,
  );

  return (
    <section id="sec-journey" ref={sec} className="journey" aria-label="A journey into the eye">
      <div className="journey__sticky">
        <div className="journey__stage" aria-hidden="true">
          {mounted && (
            <Suspense fallback={null}>
              <JourneyEye progress={progress} cdr={exam.cdr} active={near} />
            </Suspense>
          )}
        </div>
        <div className="journey__copy">
          <p className="eyebrow">A journey into the eye · scroll</p>
          {steps.map((s, i) => (
            <div key={i} className={`journey__step${i === step ? " is-on" : ""}`} aria-hidden={i !== step}>
              <h2 className="journey__title">{s.title}</h2>
              <p className="journey__text">{s.text}</p>
              {i === steps.length - 1 && (
                <div className="hero__cta">
                  <button id="journey-tour" type="button" className="btn" tabIndex={i === step ? 0 : -1} onClick={onTour}>
                    Watch the guided demo
                  </button>
                  <button id="journey-3d" type="button" className="btn btn--ghost" tabIndex={i === step ? 0 : -1} onClick={onExplore}>
                    Explore it yourself
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="journey__rail" ref={bar} aria-hidden="true">
          <i />
          {steps.map((s, i) => (
            <span key={i} className={i <= step ? "on" : ""} style={{ top: `${s.at * 100}%` }} />
          ))}
        </div>
        <p className="journey__note">Illustrative reference model · fictional patient</p>
      </div>
    </section>
  );
}
