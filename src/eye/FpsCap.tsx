import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { FPS, LITE } from "./canvasPrefs";

/**
 * Drives a canvas running in frameloop "demand": on touch screens it asks for frames at
 * FPS; while `idle` (covered by the intro) only a few a second, so shaders are compiled
 * and the first frame is ready without spending the GPU on something nobody sees.
 */
export default function FpsCap({ active = true, idle = false }: { active?: boolean; idle?: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active || (!LITE && !idle)) return;
    const fps = idle ? 6 : FPS;
    let raf = 0;
    let last = 0;
    const gap = 1000 / fps - 2;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last >= gap) {
        last = t;
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, idle, invalidate]);
  return null;
}
