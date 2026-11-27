import { useRef } from "react";
import logo from "../assets/apocritix-logo.webp";
import wordmark from "../assets/apocritix-wordmark.webp";

/**
 * The Apocritix logo, brought to life:
 *  - the O's eye blinks at a calm, moderate pace (an eyelid closes within the iris)
 *  - the pupil breathes and a soft light drifts across the iris
 *  - particles keep drifting off the X
 *  - the whole mark tilts in 3D toward the pointer, with depth layers
 * The artwork is the team's logo image; the motion is drawn on top in SVG.
 * Coordinates below are in the cropped image's pixels (1830 × 510).
 */
/** Two crops of the same artwork, in that crop's own pixels. */
const VARIANTS = {
  // full logo with tagline (hero, intro)
  full: {
    src: logo,
    W: 1830,
    H: 510,
    eye: { x: 596, y: 238, r: 90 },
    dust: [
      { x: 1688, y: 196, s: 10, d: 0 },
      { x: 1700, y: 176, s: 8, d: 0.6 },
      { x: 1716, y: 206, s: 7, d: 1.3 },
      { x: 1730, y: 160, s: 9, d: 1.9 },
      { x: 1744, y: 188, s: 6, d: 2.6 },
      { x: 1706, y: 150, s: 6, d: 3.2 },
      { x: 1760, y: 170, s: 5, d: 3.8 },
      { x: 1690, y: 168, s: 5, d: 4.4 },
    ],
  },
  // wordmark only (top bar)
  wordmark: {
    src: wordmark,
    W: 1800,
    H: 330,
    eye: { x: 576, y: 178, r: 90 },
    dust: [
      { x: 1668, y: 136, s: 14, d: 0 },
      { x: 1690, y: 112, s: 12, d: 1.1 },
      { x: 1712, y: 140, s: 10, d: 2.2 },
      { x: 1734, y: 98, s: 12, d: 3.3 },
    ],
  },
};

export default function AnimatedLogo({
  className = "",
  tilt = true,
  label = "Apocritix. See beyond the diagnosis.",
  variant = "full",
}: {
  className?: string;
  tilt?: boolean;
  label?: string;
  variant?: keyof typeof VARIANTS;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const { src, W, H, eye: EYE, dust: DUST } = VARIANTS[variant];
  const clipId = `alogo-iris-${variant}`;

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tilt || !stage.current || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    stage.current.style.setProperty("--rx", `${(-py * 10).toFixed(2)}deg`);
    stage.current.style.setProperty("--ry", `${(px * 14).toFixed(2)}deg`);
  };
  const leave = () => {
    stage.current?.style.setProperty("--rx", "0deg");
    stage.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div className={`alogo ${className}`} role="img" aria-label={label} onPointerMove={move} onPointerLeave={leave}>
      <div className={`alogo__stage${tilt ? " alogo__stage--float" : ""}`} ref={stage} style={{ aspectRatio: `${W} / ${H}` }}>
        <div className="alogo__glow" aria-hidden="true" />
        <img className="alogo__img" src={src} alt="" draggable={false} />
        <svg className="alogo__fx" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <circle cx={EYE.x} cy={EYE.y} r={EYE.r} />
            </clipPath>
            <radialGradient id="alogo-lid" cx="0.5" cy="0.5" r="0.7">
              <stop offset="0" stopColor="#120f33" />
              <stop offset="1" stopColor="#05040f" />
            </radialGradient>
            <linearGradient id="alogo-lash" x1="0" x2="1">
              <stop offset="0" stopColor="#7a6cff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#d9d4ff" />
              <stop offset="1" stopColor="#7a6cff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="alogo-sheen" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {/* light drifting slowly across the iris */}
            <ellipse className="alogo__sheen" cx={EYE.x - 30} cy={EYE.y - 34} rx="46" ry="26" fill="url(#alogo-sheen)" />
            {/* breathing pupil */}
            <circle className="alogo__pupil" cx={EYE.x - 2} cy={EYE.y - 2} r="34" fill="#04030c" />
            {/* the blink: upper and lower lids meet in the middle, each with a glowing lash line */}
            <g className="alogo__lid alogo__lid--top">
              <path d={`M${EYE.x - 110} ${EYE.y - 110} H${EYE.x + 110} V${EYE.y} Q${EYE.x} ${EYE.y + 22} ${EYE.x - 110} ${EYE.y} Z`} fill="url(#alogo-lid)" />
              <path d={`M${EYE.x - 110} ${EYE.y} Q${EYE.x} ${EYE.y + 22} ${EYE.x + 110} ${EYE.y}`} fill="none" stroke="url(#alogo-lash)" strokeWidth="5" />
            </g>
            <g className="alogo__lid alogo__lid--bottom">
              <path d={`M${EYE.x - 110} ${EYE.y + 110} H${EYE.x + 110} V${EYE.y} Q${EYE.x} ${EYE.y + 22} ${EYE.x - 110} ${EYE.y} Z`} fill="url(#alogo-lid)" />
            </g>
          </g>
          {/* particles drifting off the X */}
          {DUST.map((p, i) => (
            <rect key={i} className="alogo__dust" x={p.x} y={p.y} width={p.s} height={p.s} rx="1.5" style={{ animationDelay: `${p.d}s` }} />
          ))}
        </svg>
      </div>
    </div>
  );
}
