import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { LITE, QUALITY_START, QUALITY_STEPS } from "./canvasPrefs";

/**
 * Shared across both 3D canvases: the frame rate a touch screen can actually keep up.
 * Phones start at 60 fps and step down (60 → 30 → 24) only when frames start arriving
 * late, so fast phones get fully smooth motion and slow ones never stutter.
 */
let level = QUALITY_START;
const listeners = new Set<(dpr: number) => void>();
/** Current touch-screen pixel ratio, and a way for canvases to follow changes to it. */
export const touchDpr = () => QUALITY_STEPS[level].dpr;
export function onTouchDpr(fn: (dpr: number) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/**
 * Drives a canvas running in frameloop "demand": on touch screens it asks for frames at
 * the adaptive rate; while `idle` (covered by the intro) only a few a second, so shaders
 * are compiled and the first frame is ready without spending the GPU on something nobody sees.
 */
export default function FpsCap({ active = true, idle = false }: { active?: boolean; idle?: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active || (!LITE && !idle)) return;
    let raf = 0;
    let last = 0;
    let prevTick = 0;
    // frame-timing sample: how often the browser actually gave us a frame
    let late = 0;
    let seen = 0;
    let windowStart = 0;
    let warmup = performance.now() + 1200;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const target = idle ? 6 : QUALITY_STEPS[level].fps;
      if (!idle && prevTick && t > warmup && !document.hidden) {
        const gap = t - prevTick;
        seen++;
        // a frame arriving well after the display's next refresh means the GPU is behind
        if (gap > 1000 / target + 12 && gap < 250) late++;
        if (!windowStart) windowStart = t;
        if (t - windowStart > 1000 && seen >= 8) {
          if (late / seen > 0.2 && level < QUALITY_STEPS.length - 1) {
            const before = QUALITY_STEPS[level].dpr;
            level++;
            document.documentElement.dataset.fps = String(QUALITY_STEPS[level].fps);
            document.documentElement.dataset.dpr = String(QUALITY_STEPS[level].dpr);
            if (QUALITY_STEPS[level].dpr !== before) listeners.forEach((l) => l(QUALITY_STEPS[level].dpr));
            // give the new setting a moment before judging it
            warmup = t + 800;
          }
          late = 0;
          seen = 0;
          windowStart = t;
        }
      }
      prevTick = t;
      if (t - last >= 1000 / target - 2) {
        last = t;
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, idle, invalidate]);
  return null;
}
