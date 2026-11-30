import { useEffect, useRef, useState } from "react";
import disc from "../assets/optic-disc.webp";

/**
 * "See beyond the printout": the exam printout sits on top, and a glass lens that follows
 * the cursor (or a finger) reveals what those numbers look like on the optic nerve. When
 * nobody is pointing at it, the lens drifts on its own so the effect shows on phones too.
 *
 * Performance: the lens is a round window that slides with `transform`, and the picture
 * inside it slides the opposite way, so the GPU only moves two layers each frame; nothing
 * is repainted. It animates only while on screen.
 */
function Picture({ cdr }: { cdr?: string }) {
  return (
    <>
      <img src={disc} alt="" loading="lazy" decoding="async" draggable={false} />
      <span className="xray__tag xray__tag--cup">
        <b>The cup</b> {cdr} of the disc
      </span>
      <span className="xray__tag xray__tag--rim">
        <b>Nerve rim</b> thinning, where vision is carried
      </span>
      <span className="xray__tag xray__tag--note">Educational illustration</span>
    </>
  );
}

export default function XrayLens({ cdr, iop, rnfl }: { cdr?: string; iop?: string; rnfl?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const el = stage.current;
    const ln = lens.current;
    const inn = inner.current;
    if (!el || !ln || !inn) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const pos = { x: 0.5, y: 0.5 };
    const vel = { x: 0, y: 0 };
    const target = { x: 0.5, y: 0.5 };
    let W = el.clientWidth;
    let H = el.clientHeight;
    let R = 0;
    let lastUser = -1e9;
    let visible = false;
    let raf = 0;
    let last = 0;
    const t0 = performance.now();

    const measure = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      R = Math.round(Math.min(W, H) * 0.26);
      ln.style.width = ln.style.height = `${R * 2}px`;
      inn.style.width = `${W}px`;
      inn.style.height = `${H}px`;
    };
    const place = () => {
      const x = Math.round(pos.x * W - R);
      const y = Math.round(pos.y * H - R);
      ln.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      inn.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (now - lastUser > 2600) {
        // idle: drift over the disc in a slow figure-eight
        const t = (now - t0) / 1000;
        target.x = 0.5 + Math.sin(t * 0.55) * 0.2;
        target.y = 0.5 + Math.sin(t * 1.1) * 0.12;
      }
      // a spring toward the target: a little lag and overshoot reads as "liquid"
      const k = 70;
      const d = 11;
      vel.x += ((target.x - pos.x) * k - vel.x * d) * dt;
      vel.y += ((target.y - pos.y) * k - vel.y * d) * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      place();
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible && !reduce) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      target.x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
      target.y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      lastUser = performance.now();
      if (reduce) {
        pos.x = target.x;
        pos.y = target.y;
        place();
      }
      kick();
    };
    const leave = () => {
      lastUser = performance.now() - 1800; // start drifting again shortly
    };

    measure();
    place();
    const ro = new ResizeObserver(() => {
      measure();
      place();
    });
    ro.observe(el);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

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
        {/* the lens: a round window onto the picture */}
        <div className="xray__lens" ref={lens} aria-hidden="true">
          <div className="xray__inner" ref={inner}>
            <Picture cdr={cdr} />
          </div>
        </div>
        {/* "Reveal it all": the whole picture fades in */}
        <div className="xray__view" aria-hidden={!full || undefined} role="img" aria-label="Illustration of an optic nerve with an enlarged cup">
          <Picture cdr={cdr} />
        </div>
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
