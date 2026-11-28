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
export const LOW_END = isTouch && !!nav && ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4);

export const DECOR_DPR: [number, number] = LOW_END ? [1, 1] : isTouch ? [1, 1.25] : [1, 1.5];

export const FX_SAMPLES = isTouch ? 0 : 2;

/**
 * Keep the last drawn frame on touch devices. Some Android GPUs show a blank or black
 * flash when a paused canvas is recomposited if the drawing buffer isn't preserved.
 */
export const KEEP_FRAME = isTouch;

/** Phones and tablets get a lighter scene: no glow pass, fewer particles, smaller textures. */
export const LITE = isTouch;
export const TEX_SIZE = LITE ? 1024 : 2048;

/**
 * Frame rates a touch screen steps through (see FpsCap): most phones hold 60 fps,
 * lower-end ones start at 30, and any phone that falls behind steps down.
 */
export const FPS_STEPS = [60, 30, 24];
export const FPS_START = LOW_END ? 30 : 60;
/** "idle": the canvas is covered (e.g. by the intro) - keep it warm at a few frames a second. */
export const frameloopFor = (active: boolean, idle = false) =>
  (!active ? "never" : LITE || idle ? "demand" : "always") as "never" | "demand" | "always";
