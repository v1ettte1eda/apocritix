/**
 * Settings that keep the 3D canvases smooth on iPhone and iPad:
 * - no re-measuring on scroll, and resizes debounced (Safari's toolbar changes the
 *   viewport height while scrolling; every canvas resize clears it, which flashes)
 * - a lower pixel ratio and lighter post-processing on touch screens
 */
export const isTouch =
  typeof window !== "undefined" && !!window.matchMedia?.("(hover: none) and (pointer: coarse)").matches;

export const CANVAS_RESIZE = { scroll: false, debounce: { scroll: 0, resize: 250 } } as const;

export const DECOR_DPR: [number, number] = isTouch ? [1, 1.25] : [1, 1.5];

export const FX_SAMPLES = isTouch ? 0 : 2;

/**
 * Keep the last drawn frame on touch devices. Some Android GPUs show a blank or black
 * flash when a paused canvas is recomposited if the drawing buffer isn't preserved.
 */
export const KEEP_FRAME = isTouch;

/** Phones and tablets get a lighter scene: no glow pass, fewer particles, smaller textures. */
export const LITE = isTouch;
export const TEX_SIZE = LITE ? 1024 : 2048;

/** Decorative canvases run at 30 fps on touch screens (half the GPU work, still smooth). */
export const frameloopFor = (active: boolean) => (!active ? "never" : LITE ? "demand" : "always") as "never" | "demand" | "always";
