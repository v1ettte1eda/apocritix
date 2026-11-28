import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { FPS_START, FPS_STEPS, LITE } from "./canvasPrefs";

/**
 * Shared across both 3D canvases: the frame rate a touch screen can actually keep up.
 * Phones start at 60 fps and step down (60 → 30 → 24) only when frames start arriving
 * late, so fast phones get fully smooth motion and slow ones never stutter.
 */
let fps = FPS_START;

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
    const warmup = performance.now() + 1200;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const target = idle ? 6 : fps;
      if (!idle && prevTick && t > warmup && !document.hidden) {
        const gap = t - prevTick;
        seen++;
        // a frame arriving well after the display's next refresh means the GPU is behind
        if (gap > 1000 / target + 12 && gap < 250) late++;
        if (!windowStart) windowStart = t;
        if (t - windowStart > 1000 && seen >= 8) {
          const i = FPS_STEPS.indexOf(fps);
          if (late / seen > 0.2 && i < FPS_STEPS.length - 1) {
            fps = FPS_STEPS[i + 1];
            document.documentElement.dataset.fps = String(fps);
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
