import { useEffect, useRef, useState, type ReactNode } from "react";
import { drawDisc } from "../eye/fundus";

/** Banner used wherever a hypothetical scenario or simulation appears. */
export function Illustrative({ children }: { children: ReactNode }) {
  return (
    <div className="illus" role="note">
      <span className="illus__tag">Illustrative</span>
      <p>{children}</p>
    </div>
  );
}

/**
 * Animates a value from its current position to `max` over `duration` ms.
 * Starting from the end restarts from `min`.
 */
export function usePlayer(value: number, setValue: (v: number) => void, min: number, max: number, duration: number) {
  const [playing, setPlaying] = useState(false);
  const v = useRef(value);
  v.current = value;
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    if (v.current >= max - 1e-3) setValue(min);
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const next = Math.min(max, v.current + ((max - min) * dt) / duration);
      setValue(next);
      v.current = next;
      if (next >= max) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, min, max, duration, setValue]);
  return { playing, toggle: () => setPlaying((p) => !p), stop: () => setPlaying(false) };
}

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
  ticks: { at: number; label: string }[];
  playing: boolean;
  onTogglePlay: () => void;
  onUserInput?: () => void;
}

/** Big scrubber with play/pause and labeled ticks. */
export function Scrubber({ id, label, value, min, max, step, onChange, display, ticks, playing, onTogglePlay, onUserInput }: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="scrub">
      <div className="scrub__head">
        <label htmlFor={id} className="scrub__label">
          {label}
        </label>
        <span className="scrub__value">{display}</span>
      </div>
      <div className="scrub__row">
        <button
          id={`${id}-play`}
          type="button"
          className="play"
          aria-label={playing ? "Pause" : "Play"}
          aria-pressed={playing}
          onClick={onTogglePlay}
        >
          {playing ? (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="3" y="2" width="3.5" height="12" rx="1" />
              <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 2.5v11a.6.6 0 0 0 .9.5l9-5.5a.6.6 0 0 0 0-1l-9-5.5a.6.6 0 0 0-.9.5z" />
            </svg>
          )}
        </button>
        <div className="scrub__track">
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            style={{ ["--pct" as string]: `${pct}%` }}
            onChange={(e) => {
              onUserInput?.();
              onChange(+e.target.value);
            }}
          />
          <div className="scrub__ticks" aria-hidden="true">
            {ticks.map((t) => (
              <button
                key={t.label}
                type="button"
                tabIndex={-1}
                className="scrub__tick"
                style={{ left: `${((t.at - min) / (max - min)) * 100}%` }}
                onClick={() => {
                  onUserInput?.();
                  onChange(t.at);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 2D fundus-style optic disc at a stage. */
export function DiscCanvas({ stage, label }: { stage: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!ref.current) return;
      drawDisc(ref.current, { stage, background: true, fibers: true, vessels: true });
      const g = ref.current.getContext("2d")!;
      g.save();
      g.globalCompositeOperation = "destination-in";
      const S = ref.current.width;
      const fade = g.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S * 0.5);
      fade.addColorStop(0, "#000");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, S, S);
      g.restore();
    });
    return () => cancelAnimationFrame(id);
  }, [stage]);
  return <canvas ref={ref} width={420} height={420} className="disc-canvas" role="img" aria-label={label} />;
}

export const STAGE_TICKS = [
  { at: 0, label: "Healthy" },
  { at: 0.28, label: "Early" },
  { at: 0.57, label: "Moderate" },
  { at: 0.86, label: "Advanced" },
];
