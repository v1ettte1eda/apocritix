import { useEffect, useRef, useState } from "react";
import disc from "../assets/optic-disc.webp";

/**
 * "See beyond the printout": a before/after slider. The printout is on the left, the
 * optic nerve those numbers describe is on the right, and a handle in the middle can be
 * dragged (or moved with the arrow keys). Both sides are visible from the start, and the
 * handle nudges once when the section comes into view so people know it moves.
 */
export default function XrayLens({ cdr, iop, rnfl }: { cdr?: string; iop?: string; rnfl?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);
  const splitRef = useRef(split);
  splitRef.current = split;

  // apply the split as a CSS variable (only changes while someone drags or the hint plays)
  useEffect(() => {
    stage.current?.style.setProperty("--split", `${split}%`);
  }, [split]);

  // drag anywhere on the picture
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let id = -1;
    const at = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      setSplit(Math.round(Math.min(96, Math.max(4, ((e.clientX - b.left) / b.width) * 100))));
    };
    const down = (e: PointerEvent) => {
      id = e.pointerId;
      el.classList.add("is-dragging");
      at(e);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === id) at(e);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      el.classList.remove("is-dragging");
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // one gentle nudge the first time it's on screen: 50 → 30 → 70 → 50
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        // several entries can arrive at once (e.g. a fast jump); the newest one counts
        if (!entries[entries.length - 1].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now() + 500;
        const dur = 2200;
        const step = (now: number) => {
          if (el.classList.contains("is-dragging")) return; // they took over
          const p = Math.min(1, Math.max(0, (now - t0) / dur));
          setSplit(Math.round((50 - Math.sin(p * Math.PI * 2) * 20) * 10) / 10);
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="xray">
      <div className="xray__stage" ref={stage}>
        {/* right: what Apocritix shows */}
        <div className="xray__view" role="img" aria-label="Illustration of an optic nerve with an enlarged cup">
          <img src={disc} alt="" loading="lazy" decoding="async" draggable={false} />
          <span className="xray__tag xray__tag--cup">
            <b>The cup</b> {cdr} of the disc
          </span>
          <span className="xray__tag xray__tag--rim">
            <b>Nerve rim</b> thinning
          </span>
          <span className="xray__side xray__side--right">With Apocritix</span>
        </div>
        {/* left: what the patient is handed today (clipped by the handle) */}
        <div className="xray__paper">
          <div className="xray__text">
            <p className="xray__head">VISIT SUMMARY · RIGHT EYE</p>
            <p>IOP ...... {iop}</p>
            <p>C/D ...... {cdr}</p>
            <p>RNFL ..... {rnfl}</p>
            <p>VF ....... nasal step</p>
            <p>Dx ....... early POAG</p>
            <p>Rx ....... gtts qhs OD</p>
          </div>
          <span className="xray__side xray__side--left">Today's printout</span>
        </div>
        <div className="xray__handle" aria-hidden="true">
          <span className="xray__knob">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <input
          id="xray-range"
          className="xray__range"
          type="range"
          min={0}
          max={100}
          value={Math.round(split)}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Compare the printout with the Apocritix view"
        />
      </div>
      <p className="xray__caption">
        Drag to compare. The printout says <b>C/D {cdr}</b>; Apocritix shows what that means for the nerve that carries
        her vision. <span className="xray__fine">Educational illustration, fictional patient.</span>
      </p>
    </div>
  );
}
