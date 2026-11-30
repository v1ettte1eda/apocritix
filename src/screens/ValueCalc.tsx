import { useState } from "react";

/**
 * Practice value calculator for the website. Every input is the practice's own
 * estimate; the output is arithmetic on those estimates, not a measured result.
 */
const VISITS_PER_YEAR = 3; // typical glaucoma follow-up rhythm, adjustable below

type K = "patients" | "minutes" | "missed" | "better" | "fee";
const FIELDS: { k: K; label: string; hint: string; min: number; max: number; step: number; fmt: (v: number) => string }[] = [
  { k: "patients", label: "Glaucoma patients and suspects you follow", hint: "Your panel", min: 25, max: 1500, step: 25, fmt: (v) => `${v}` },
  { k: "minutes", label: "Minutes saved explaining, per visit", hint: "Your estimate", min: 0, max: 8, step: 0.5, fmt: (v) => `${v} min` },
  { k: "missed", label: "Follow-up visits missed today", hint: "Your estimate", min: 0, max: 50, step: 1, fmt: (v) => `${v}%` },
  { k: "better", label: "Of those, kept with better understanding", hint: "Your estimate", min: 0, max: 50, step: 1, fmt: (v) => `${v}%` },
  { k: "fee", label: "Average follow-up visit fee", hint: "Your practice", min: 40, max: 300, step: 5, fmt: (v) => `$${v}` },
];

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export default function ValueCalc() {
  const [v, setV] = useState<Record<K, number>>({ patients: 300, minutes: 2, missed: 20, better: 15, fee: 120 });
  const visits = v.patients * VISITS_PER_YEAR;
  const hours = (visits * v.minutes) / 60;
  const kept = visits * (v.missed / 100) * (v.better / 100);
  const revenue = kept * v.fee;

  return (
    <div className="calc">
      <div className="calc__inputs">
        {FIELDS.map((f) => (
          <label key={f.k} className="field" htmlFor={`calc-${f.k}`}>
            <span className="field__row">
              <span>
                {f.label} <small className="calc__hint">{f.hint}</small>
              </span>
              <span className="field__val">{f.fmt(v[f.k])}</span>
            </span>
            <input
              id={`calc-${f.k}`}
              type="range"
              min={f.min}
              max={f.max}
              step={f.step}
              value={v[f.k]}
              style={{ ["--pct" as string]: `${((v[f.k] - f.min) / (f.max - f.min)) * 100}%` }}
              onChange={(e) => setV({ ...v, [f.k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="calc__out" aria-live="polite">
        <div className="calc__stat">
          <span className="calc__num" id="calc-hours">
            {nf.format(hours)}
          </span>
          <span className="calc__lab">hours of chair time freed per year</span>
        </div>
        <div className="calc__stat">
          <span className="calc__num" id="calc-kept">
            {nf.format(kept)}
          </span>
          <span className="calc__lab">follow-up visits kept per year</span>
        </div>
        <div className="calc__stat calc__stat--big">
          <span className="calc__num" id="calc-rev">
            ${nf.format(revenue)}
          </span>
          <span className="calc__lab">in follow-up visits that would otherwise be missed</span>
        </div>
        <p className="calc__fine">
          Illustrative arithmetic on your own estimates, assuming about {VISITS_PER_YEAR} glaucoma visits per patient per year. Not a
          measured or promised result; we'll validate these numbers with optometrists in our first pilots.
        </p>
      </div>
    </div>
  );
}
