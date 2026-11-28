import { useEffect, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { DECOR_DPR, LITE } from "./canvasPrefs";
import { onTouchDpr, touchDpr } from "./FpsCap";

/**
 * Desktop safety net: if a laptop can't hold a smooth frame rate, drop the pixel ratio
 * and the glow pass instead of stuttering. Shared by both canvases, so the second one
 * starts in whatever mode the first one settled on. (Touch screens adapt their frame rate
 * in FpsCap instead.)
 */
let degraded = false;
const listeners = new Set<(d: boolean) => void>();

export function useAutoQuality() {
  const [low, setLow] = useState(degraded);
  const [phoneDpr, setPhoneDpr] = useState(touchDpr);
  useEffect(() => (LITE ? onTouchDpr(setPhoneDpr) : undefined), []);
  useEffect(() => {
    listeners.add(setLow);
    return () => void listeners.delete(setLow);
  }, []);
  const monitor = LITE ? null : (
    <PerformanceMonitor
      bounds={() => [45, 200]}
      flipflops={2}
      onDecline={() => {
        if (degraded) return;
        degraded = true;
        listeners.forEach((l) => l(true));
      }}
    />
  );
  const dpr: [number, number] = LITE ? [1, phoneDpr] : low ? [1, 1.25] : DECOR_DPR;
  return { dpr, fx: !low, monitor };
}
