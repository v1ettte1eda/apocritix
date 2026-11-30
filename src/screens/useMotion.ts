import { useEffect } from "react";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

/** Scroll progress through the hero (0 at the top, 1 once it has scrolled away), read by the 3D eye. */
export const heroScroll = { p: 0 };

/**
 * Scroll-linked motion for the home page. Everything here moves with transform/opacity only
 * and runs at most once per frame while scrolling, so it stays smooth on phones.
 *  - the hero copy drifts up and fades as you scroll past, while the 3D eye turns and leans in
 *  - the "How it works" line draws across the four steps, lighting each one as it arrives
 */
export function useScrollMotion(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const site = root.current;
    if (!site || reduced()) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const hero = site.querySelector<HTMLElement>(".hero");
      const copy = site.querySelector<HTMLElement>(".hero__copy");
      if (hero) {
        const r = hero.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height));
        heroScroll.p = p;
        if (copy) {
          copy.style.transform = p > 0 ? `translate3d(0, ${(-p * 70).toFixed(1)}px, 0)` : "";
          copy.style.opacity = p > 0 ? String(1 - p * 0.9) : "";
        }
      }
      const steps = site.querySelector<HTMLElement>(".steps4");
      if (steps) {
        const r = steps.getBoundingClientRect();
        const q = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
        steps.style.setProperty("--draw", q.toFixed(3));
        const cards = steps.querySelectorAll<HTMLElement>(".stepcard");
        cards.forEach((c, i) => c.classList.toggle("is-lit", q >= (i + 0.35) / cards.length));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", onScroll, { capture: true } as EventListenerOptions);
      window.removeEventListener("resize", onScroll);
      heroScroll.p = 0;
    };
  }, [root]);
}

/** Magnetic buttons (mouse only): .magnet elements lean toward the cursor and spring back. */
export function useMagnets(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const site = root.current;
    if (!site || reduced() || !finePointer()) return;
    const els = [...site.querySelectorAll<HTMLElement>(".magnet")];
    const offs = els.map((el) => {
      const move = (e: PointerEvent) => {
        const b = el.getBoundingClientRect();
        const dx = e.clientX - (b.left + b.width / 2);
        const dy = e.clientY - (b.top + b.height / 2);
        el.style.transform = `translate3d(${(dx * 0.18).toFixed(1)}px, ${(dy * 0.28).toFixed(1)}px, 0)`;
      };
      const leave = () => {
        el.style.transform = "";
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      };
    });
    return () => offs.forEach((f) => f());
  }, [root]);
}

/** Section labels "decode" from scrambled characters the first time they appear (a HUD touch). */
export function useDecode(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const site = root.current;
    if (!site || reduced() || typeof IntersectionObserver === "undefined") return;
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#";
    const els = [...site.querySelectorAll<HTMLElement>(".eyebrow")].filter((el) => !el.closest(".hero"));
    const timers: number[] = [];
    const run = (el: HTMLElement) => {
      const text = el.textContent ?? "";
      if (!text.trim() || el.children.length) return;
      el.setAttribute("aria-label", text);
      const t0 = performance.now();
      const dur = 650;
      const tick = (now: number) => {
        const k = clamp((now - t0) / dur);
        const fixed = Math.floor(k * text.length);
        let out = text.slice(0, fixed);
        for (let i = fixed; i < text.length; i++) out += text[i] === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0];
        el.textContent = out;
        if (k < 1) timers.push(requestAnimationFrame(tick));
        else {
          el.textContent = text;
          el.removeAttribute("aria-label");
        }
      };
      timers.push(requestAnimationFrame(tick));
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            run(e.target as HTMLElement);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach((t) => cancelAnimationFrame(t));
    };
  }, [root]);
}

/** Cards tilt toward the cursor in 3D (mouse only), with a soft glare that follows it. */
export function useTilt(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const site = root.current;
    if (!site || reduced() || !finePointer()) return;
    const SEL = ".featcard, .stepcard, .statcard, .goal, .tier";
    let cur: HTMLElement | null = null;
    let frame = 0;
    let ev: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      if (!cur || !ev) return;
      const b = cur.getBoundingClientRect();
      const x = (ev.clientX - b.left) / b.width - 0.5;
      const y = (ev.clientY - b.top) / b.height - 0.5;
      cur.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(0)`;
      cur.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
      cur.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
    };
    const release = (el: HTMLElement) => {
      el.classList.remove("is-tilting");
      el.style.transform = "";
    };
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(SEL) ?? null;
      if (el !== cur) {
        if (cur) release(cur);
        cur = el;
        // only once its reveal has finished, so the two never fight
        if (cur && (cur.classList.contains("in") || !cur.hasAttribute("data-reveal"))) cur.classList.add("is-tilting");
        else cur = null;
      }
      ev = e;
      if (cur && !frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => {
      if (cur) release(cur);
      cur = null;
    };
    site.addEventListener("pointermove", move, { passive: true });
    site.addEventListener("pointerleave", leave);
    return () => {
      site.removeEventListener("pointermove", move);
      site.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, [root]);
}
