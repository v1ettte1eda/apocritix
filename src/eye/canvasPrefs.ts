/**
 * Settings that keep the 3D canvases smooth on iPhone and iPad:
 * - no re-measuring on scroll, and resizes debounced (Safari's toolbar changes the
 *   viewport height while scrolling; every canvas resize clears it, which flashes)
 * - a lower pixel ratio and lighter post-processing on touch screens
 */
export const isTouch =
  typeof window !== "undefined" && !!window.matchMedia?.("(hover: none) and (pointer: coarse)").matches;

export const CANVAS_RESIZE = { scroll: false, debounce: { scroll: 0, resize: 250 } } as const;

/**
 * Lower-end phones (few CPU cores or little memory, as reported by Android Chrome) get
 * full-pixel rendering only and a slightly lower frame cap.
 */
const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
export const LOW_END = isTouch && !!nav && ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 2);

/**
 * Pixel ratio for the 3D scenes. Phones have 2-3 screen pixels per CSS pixel, so drawing
 * at 1x looks blurry; draw at up to 2x (1.5x on lower-end phones) and let FpsCap step it
 * down only if a phone genuinely can't keep up.
 */
const screenDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
export const SHARP_DPR = Math.min(screenDpr, LOW_END ? 1.5 : 2);
export const DECOR_DPR: [number, number] = [1, isTouch ? SHARP_DPR : 2];

export const FX_SAMPLES = isTouch ? 0 : 2;

/**
 * Keep the last drawn frame on touch devices. Some Android GPUs show a blank or black
 * flash when a paused canvas is recomposited if the drawing buffer isn't preserved.
 */
export const KEEP_FRAME = isTouch;

/** Phones and tablets get a lighter scene: no glow pass, fewer particles, smaller textures. */
export const LITE = isTouch;
export const TEX_SIZE = LOW_END ? 1024 : 2048;

/**
 * Frame rates a touch screen steps through (see FpsCap): most phones hold 60 fps,
 * lower-end ones start at 30, and any phone that falls behind steps down.
 */
export type QualityStep = { fps: number; dpr: number };
const steps: QualityStep[] = [
  { fps: 60, dpr: SHARP_DPR },
  { fps: 30, dpr: SHARP_DPR }, // smoothness gives way first, sharpness stays
  { fps: 30, dpr: Math.min(SHARP_DPR, 1.5) },
  { fps: 24, dpr: Math.min(SHARP_DPR, 1.25) },
];
// drop duplicate steps (e.g. a 1.5x screen)
export const QUALITY_STEPS = steps.filter((q, i) => i === 0 || q.fps !== steps[i - 1].fps || q.dpr !== steps[i - 1].dpr);
export const QUALITY_START = LOW_END ? 1 : 0;
/** Phones get smooth edges from the GPU itself (desktop gets them from the glow pass). */
export const GL_ANTIALIAS = isTouch;
/** "idle": the canvas is covered (e.g. by the intro) - keep it warm at a few frames a second. */
export const frameloopFor = (active: boolean, idle = false) =>
  (!active ? "never" : LITE || idle ? "demand" : "always") as "never" | "demand" | "always";
