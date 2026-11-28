import { useEffect, useRef, useState } from "react";
import AnimatedLogo from "./AnimatedLogo";

/**
 * Opening screen: the animated logo, a short "calibrating" sequence while the 3D scene
 * loads, then a glowing Begin button. Begin opens the site with an iris-style reveal.
 */
export default function Intro({ onDone, onLeave }: { onDone: () => void; onLeave?: () => void }) {
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const reduce = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const t = setTimeout(() => setReady(true), reduce ? 200 : 2200);
    return () => clearTimeout(t);
  }, [reduce]);
  useEffect(() => {
    if (ready) btn.current?.focus({ preventScroll: true });
  }, [ready]);

  const begin = () => {
    if (leaving) return;
    setLeaving(true);
    onLeave?.();
    setTimeout(onDone, reduce ? 250 : 1100);
  };

  return (
    <div className={`intro${leaving ? " intro--out" : ""}${ready ? " intro--ready" : ""}`} role="dialog" aria-modal="true" aria-label="Welcome to Apocritix">
      <div className="intro__stars" aria-hidden="true" />
      <div className="intro__grid" aria-hidden="true" />
      <div className="intro__scan" aria-hidden="true" />
      <div className="intro__center">
        <AnimatedLogo className="alogo--intro" tilt={false} />
        <p className="intro__tag">
          {"3D patient education for eye care".split(" ").map((w, i) => (
            <span key={i} style={{ animationDelay: `${0.5 + i * 0.09}s` }}>
              {w}&nbsp;
            </span>
          ))}
        </p>

        <div className="intro__action">
          <div className="intro__load" aria-hidden={ready}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="52" className="intro__track" />
              <circle cx="60" cy="60" r="52" className="intro__fill" />
            </svg>
            <ul className="intro__log" aria-hidden="true">
              <li>Calibrating 3D eye</li>
              <li>Mapping optic nerve</li>
              <li>Ready</li>
            </ul>
          </div>
          <button ref={btn} id="intro-begin" type="button" className="intro__begin" onClick={begin} disabled={!ready} tabIndex={ready ? 0 : -1}>
            <span className="intro__ring" aria-hidden="true" />
            <span className="intro__label">Begin</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14 M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        <div className="intro__opts">
          <p className="intro__fine">Educational prototype · fictional patient data</p>
        </div>
      </div>
    </div>
  );
}
