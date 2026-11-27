import { useEffect, useRef, useState } from "react";
import AnimatedLogo from "./AnimatedLogo";
import { play } from "../data/speech";

/**
 * Opening screen: the animated logo, a short "calibrating" sequence while the 3D scene
 * loads, then a glowing Begin button. Begin opens the site with an iris-style reveal.
 * Optional narration greets the visitor (Begin is the click browsers need for sound).
 */
export default function Intro({ onDone }: { onDone: () => void }) {
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [sound, setSound] = useState(false);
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
    if (sound) {
      void play(
        "intro",
        "Welcome to Apocritix. We help patients see beyond the diagnosis, and truly understand their eyes. Take a look around.",
      );
    }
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
          <button
            id="intro-sound"
            type="button"
            className={`intro__sound${sound ? " is-on" : ""}`}
            aria-pressed={sound}
            onClick={() => setSound((s) => !s)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
              {sound ? <path d="M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5 M21 9.5l-5 5" />}
            </svg>
            {sound ? "Narrated welcome on" : "Play a narrated welcome"}
          </button>
          <p className="intro__fine">Educational prototype · fictional patient data</p>
        </div>
      </div>
    </div>
  );
}
