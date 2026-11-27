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
