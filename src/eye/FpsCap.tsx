import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { LITE } from "./canvasPrefs";

/** On touch screens (frameloop "demand"), asks for a new frame at most `fps` times a second. */
export default function FpsCap({ fps = 30, active = true }: { fps?: number; active?: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!LITE || !active) return;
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
  }, [fps, active, invalidate]);
  return null;
}
