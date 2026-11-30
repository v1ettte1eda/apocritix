import { useEffect, useRef, useState } from "react";
import disc from "../assets/optic-disc.webp";

/**
 * "See beyond the printout": the exam printout sits on top, and a soft, liquid lens that
 * follows the cursor (or a finger) reveals what those numbers look like on the optic nerve.
 * When nobody is pointing at it, the lens drifts on its own so the effect is visible on phones.
 * It only animates while on screen.
 */
export default function XrayLens({ cdr, iop, rnfl }: { cdr?: string; iop?: string; rnfl?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const fullRef = useRef(full);
  fullRef.current = full;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // lens state in 0…1 stage coordinates
    const pos = { x: 0.5, y: 0.52 };
    const vel = { x: 0, y: 0 };
    const target = { x: 0.5, y: 0.52 };
    let r = 0.2; // radius as a fraction of the stage width
    let lastUser = -1e9;
    let visible = false;
    let raf = 0;
    let last = 0;
    let t0 = performance.now();

    const set = () => {
      const w = el.clientWidth;
      el.style.setProperty("--lx", `${(pos.x * 100).toFixed(2)}%`);
      el.style.setProperty("--ly", `${(pos.y * 100).toFixed(2)}%`);
      el.style.setProperty("--lr", `${Math.round(r * w)}px`);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (now - lastUser > 2600) {
        // idle: drift over the disc in a slow figure-eight
        const t = (now - t0) / 1000;
        target.x = 0.5 + Math.sin(t * 0.55) * 0.22;
        target.y = 0.52 + Math.sin(t * 1.1) * 0.13;
      }
      // spring toward the target: a little lag and overshoot reads as "liquid"
      const k = 70;
      const d = 11;
      vel.x += ((target.x - pos.x) * k - vel.x * d) * dt;
      vel.y += ((target.y - pos.y) * k - vel.y * d) * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      const speed = Math.hypot(vel.x, vel.y);
      const goal = fullRef.current ? 1.2 : 0.19 + Math.min(0.05, speed * 0.05);
      r += (goal - r) * Math.min(1, dt * (fullRef.current ? 5 : 8));
      set();
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      target.x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
      target.y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      lastUser = performance.now();
      kick();
    };
    const leave = () => {
      lastUser = performance.now() - 1800; // resume drifting soon after
      t0 = performance.now() - 1000 * Math.asin(Math.max(-1, Math.min(1, (pos.x - 0.5) / 0.22))) / 0.55;
    };

    set();
    if (reduce) return;
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // reduced motion: the button still reveals everything, without the lens animation
  useEffect(() => {
    const el = stage.current;
    if (el && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--lr", full ? "200%" : "22%");
    }
  }, [full]);

  return (
    <div className="xray">
      <div className={`xray__stage${full ? " xray__stage--full" : ""}`} ref={stage}>
        {/* what the patient is handed today */}
        <div className="xray__paper" aria-hidden={full || undefined}>
          <p className="xray__head">VISIT SUMMARY · RIGHT EYE</p>
          <p>IOP ................ {iop}</p>
          <p>C/D ratio .......... {cdr}</p>
          <p>RNFL avg ........... {rnfl}</p>
          <p>Visual field ....... nasal step</p>
          <p>Assessment ......... early POAG</p>
          <p>Plan ............... gtts qhs OD</p>
          <p className="xray__hint">
            <span className="xray__hint--mouse">Move over the printout to see beyond it</span>
            <span className="xray__hint--touch">Touch the printout to see beyond it</span>
          </p>
        </div>
        {/* what those numbers mean, revealed by the lens */}
        <div className="xray__view" aria-hidden={!full || undefined}>
          <img src={disc} alt="Illustration of an optic nerve with an enlarged cup" loading="lazy" decoding="async" />
          <span className="xray__tag xray__tag--cup">
            <b>The cup</b> {cdr} of the disc
          </span>
          <span className="xray__tag xray__tag--rim">
            <b>Nerve rim</b> thinning, where vision is carried
          </span>
          <span className="xray__tag xray__tag--note">Educational illustration</span>
        </div>
        <div className="xray__ring" aria-hidden="true" />
      </div>
      <div className="xray__bar">
        <p>
          Same numbers, two experiences. The printout says <b>C/D {cdr}</b>. Apocritix shows what that means for the
          nerve that carries her vision.
        </p>
        <button id="xray-toggle" className="btn btn--ghost" type="button" onClick={() => setFull((f) => !f)} aria-pressed={full}>
          {full ? "Back to the printout" : "Reveal it all"}
        </button>
      </div>
    </div>
  );
}
