import { useMemo, useState } from "react";
import { Prov } from "../ui/Provenance";
import VisionSim from "../sim/VisionSim";
import { DiscCanvas, Illustrative, Scrubber, usePlayer } from "../ui/Controls";
import { cdrForStage, clamp01, GLAUCOMA_SOURCES, rnflForStage, stageInfo } from "../data/glaucoma";

/**
 * Illustrative comparisons over time. Rates are chosen to show the
 * general pattern from clinical trials (lower pressure → slower
 * progression on average). They are not fitted to any data and are
 * not predictions for an individual.
 */

interface Scenario {
  name: string;
  detail: string;
  stageAt: (years: number) => number;
  tone: "good" | "bad";
}

interface Pair {
  id: string;
  label: string;
  question: string;
  a: Scenario;
  b: Scenario;
  event?: { years: number; label: string; side: "b" };
}

const SLOW = 0.012; // illustrative change per year with pressure controlled
const FAST = 0.055; // illustrative change per year with pressure uncontrolled

const PAIRS: Pair[] = [
  {
    id: "adherence",
    label: "Treatment followed vs. missed",
    question: "Why does following my treatment plan matter?",
    a: {
      name: "Treatment followed",
      detail: "Drops used as prescribed and checkups kept, so pressure stays in the target range.",
      stageAt: (t) => clamp01(0.28 + SLOW * t),
      tone: "good",
    },
    b: {
      name: "Treatment often missed",
      detail: "Doses skipped and checkups missed, so pressure stays high.",
      stageAt: (t) => clamp01(0.28 + FAST * t),
      tone: "bad",
    },
  },
  {
    id: "detection",
    label: "Found early vs. found late",
    question: "Why do regular eye exams matter if I feel fine?",
    a: {
      name: "Found at a routine exam",
      detail: "Detected early, before any symptoms, and treated from the start.",
      stageAt: (t) => clamp01(0.18 + SLOW * t),
      tone: "good",
    },
    b: {
      name: "Found after vision problems",
      detail: "No exams for years. Damage builds without symptoms until it is noticed and treated at year 6.",
      stageAt: (t) => clamp01(0.18 + FAST * Math.min(t, 6) + SLOW * Math.max(0, t - 6)),
      tone: "bad",
    },
    event: { years: 6, label: "Treatment starts", side: "b" },
  },
];

const YEARS = 10;
const START = 0.28;

/**
 * "Build your own" scenario. Applies the trial's population-average finding
 * (about 10% lower progression risk per 1 mmHg of pressure lowering) to the
 * speed of change, scaled by how many doses are taken. A deliberate
 * simplification for teaching, labeled as such in the UI.
 */
function customPair(mm: number, adh: number): Pair {
  const eff = mm * (adh / 100);
  const rate = FAST * Math.pow(0.9, eff);
  return {
    id: "custom",
    label: "Build your own",
    question: "What changes when pressure is lowered?",
    a: {
      name: "Your scenario",
      detail: `Pressure lowered by ${mm} mmHg, with about ${adh}% of doses taken.`,
      stageAt: (t) => clamp01(START + rate * t),
      tone: "good",
    },
    b: {
      name: "No treatment",
      detail: "Pressure stays where it started.",
      stageAt: (t) => clamp01(START + FAST * t),
      tone: "bad",
    },
  };
}

/** First year (0–10) a scenario reaches a stage, or null if it doesn't within ten years. */
function yearReaching(sc: Scenario, stage: number) {
  for (let t = 0; t <= YEARS; t += 0.1) if (sc.stageAt(t) >= stage) return t;
  return null;
}

function Chart({ pair, years }: { pair: Pair; years: number }) {
  const W = 1000;
  const H = 280;
  const L = 84;
  const R = 36;
  const T = 12;
  const B = 30;
  const x = (t: number) => L + (t / YEARS) * (W - L - R);
  const y = (s: number) => T + (1 - s) * (H - T - B);
  const line = (sc: Scenario) =>
    Array.from({ length: 101 }, (_, i) => {
      const t = (i / 100) * YEARS;
      return `${i ? "L" : "M"}${x(t).toFixed(1)},${y(sc.stageAt(t)).toFixed(1)}`;
    }).join(" ");
  const bands = [
    { from: 0, to: 0.15, label: "Healthy" },
    { from: 0.15, to: 0.42, label: "Early" },
    { from: 0.42, to: 0.72, label: "Moderate" },
    { from: 0.72, to: 1, label: "Advanced" },
  ];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Illustrative stage over ten years for both scenarios">
      {bands.map((b, i) => (
        <g key={b.label}>
          <rect x={L} y={y(b.to)} width={W - L - R} height={y(b.from) - y(b.to)} className={i % 2 ? "chart__band chart__band--alt" : "chart__band"} />
          <text x={L - 6} y={(y(b.from) + y(b.to)) / 2 + 4} textAnchor="end" className="chart__ylab">
            {b.label}
          </text>
        </g>
      ))}
      {Array.from({ length: YEARS + 1 }, (_, t) => (
        <text key={t} x={x(t)} y={H - 10} textAnchor="middle" className="chart__xlab">
          {t === 0 ? "Now" : t % 2 === 0 ? `${t} yr` : ""}
        </text>
      ))}
      {pair.event && (
        <g>
          <line x1={x(pair.event.years)} x2={x(pair.event.years)} y1={T} y2={H - B} className="chart__event" />
          <text x={x(pair.event.years) + 6} y={H - B - 8} className="chart__eventlab">
            {pair.event.label}
          </text>
        </g>
      )}
      <path d={line(pair.b)} className="chart__line chart__line--b" />
      <path d={line(pair.a)} className="chart__line chart__line--a" />
      <line x1={x(years)} x2={x(years)} y1={T} y2={H - B} className="chart__now" />
      <circle cx={x(years)} cy={y(pair.a.stageAt(years))} r={5} className="chart__dot chart__dot--a" />
      <circle cx={x(years)} cy={y(pair.b.stageAt(years))} r={5} className="chart__dot chart__dot--b" />
    </svg>
  );
}

function Side({ sc, years, which }: { sc: Scenario; years: number; which: "a" | "b" }) {
  const s = sc.stageAt(years);
  const info = stageInfo(s);
  return (
    <article className={`scenario scenario--${which}`}>
      <header className="scenario__head">
        <span className={`scenario__key scenario__key--${which}`} aria-hidden="true" />
        <div>
          <h3 className="scenario__name">{sc.name}</h3>
          <p className="scenario__detail">{sc.detail}</p>
        </div>
      </header>
      <div className="scenario__visuals">
        <DiscCanvas stage={s} label={`Illustrative optic disc, ${info.label}`} />
        <dl className="scenario__stats">
          <div>
            <dt>Stage</dt>
            <dd>{info.label.replace(" (illustrative)", "")}</dd>
          </div>
          <div>
            <dt>Cup-to-disc</dt>
            <dd>{cdrForStage(s).toFixed(2)}</dd>
          </div>
          <div>
            <dt>Nerve fiber layer</dt>
            <dd>{rnflForStage(s)}%</dd>
          </div>
        </dl>
      </div>
      <VisionSim stage={s} label={`Year ${years.toFixed(1)}`} sublabel={info.field} />
    </article>
  );
}

export default function WhatIf() {
  const [pairId, setPairId] = useState(PAIRS[0].id);
  const [years, setYears] = useState(0);
  const [mm, setMm] = useState(6);
  const [adh, setAdh] = useState(80);
  const player = usePlayer(years, setYears, 0, YEARS, 10000);
  const custom = useMemo(() => customPair(mm, adh), [mm, adh]);
  const all = [...PAIRS, custom];
  const pair = all.find((p) => p.id === pairId)!;
  const ma = yearReaching(pair.a, 0.42);
  const mb = yearReaching(pair.b, 0.42);

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">What-if scenarios</p>
        <h1 className="page__title">{pair.question}</h1>
        <p className="provrow">
          <Prov kind="hypothetical" />
        </p>
        <Illustrative>
          These are educational scenarios for a hypothetical person with glaucoma. They are not predictions for the demo patient
          or anyone else. Real progression depends on many factors only an eye-care professional can assess.
        </Illustrative>
        <div className="chips" role="group" aria-label="Choose a comparison">
          {all.map((p) => (
            <button
              key={p.id}
              id={`pair-${p.id}`}
              type="button"
              className={`chip chip--lg${p.id === pairId ? " chip--on" : ""}`}
              aria-pressed={p.id === pairId}
              onClick={() => {
                player.stop();
                setPairId(p.id);
                setYears(0);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {pair.id === "custom" && (
        <section className="wibuild" aria-label="Build your own scenario">
          <label className="field" htmlFor="wi-mm">
            <span className="field__row">
              <span>Pressure lowered by</span>
              <span className="field__val">{mm} mmHg</span>
            </span>
            <input id="wi-mm" type="range" min={0} max={10} step={1} value={mm} style={{ ["--pct" as string]: `${mm * 10}%` }} onChange={(e) => setMm(+e.target.value)} />
          </label>
          <label className="field" htmlFor="wi-adh">
            <span className="field__row">
              <span>Doses taken</span>
              <span className="field__val">{adh}%</span>
            </span>
            <input id="wi-adh" type="range" min={0} max={100} step={5} value={adh} style={{ ["--pct" as string]: `${adh}%` }} onChange={(e) => setAdh(+e.target.value)} />
          </label>
          <p className="fine">
            Teaching simplification: applies the trial's average finding of about 10% lower risk for each 1 mmHg of lowering to how
            fast change happens, scaled by doses taken. Real people vary widely; this is not a prediction or a treatment target.
          </p>
        </section>
      )}

      <div className="milestone" aria-live="polite">
        <div className="milestone__item milestone__item--a">
          <span className="milestone__k">{pair.a.name}</span>
          <span className="milestone__v">{ma === null ? "Not within 10 years" : `Year ${ma.toFixed(1)}`}</span>
        </div>
        <div className="milestone__mid">
          <span>Reaches the moderate stage</span>
          <strong>
            {ma === null && mb === null
              ? "Neither within 10 years"
              : ma === null || mb === null
                ? `More than ${(YEARS - (ma ?? mb ?? 0)).toFixed(1)} years apart`
                : Math.abs(ma - mb) < 0.1
                  ? "At about the same time"
                  : `${Math.abs(ma - mb).toFixed(1)} years apart`}
          </strong>
          <Prov kind="hypothetical" short />
        </div>
        <div className="milestone__item milestone__item--b">
          <span className="milestone__k">{pair.b.name}</span>
          <span className="milestone__v">{mb === null ? "Not within 10 years" : `Year ${mb.toFixed(1)}`}</span>
        </div>
      </div>

      <div className="timebar">
        <Scrubber
          id="years"
          label="Time from today"
          value={years}
          min={0}
          max={YEARS}
          step={0.05}
          onChange={setYears}
          onUserInput={player.stop}
          display={years < 0.05 ? "Now" : `${years.toFixed(1)} years`}
          ticks={[0, 2, 4, 6, 8, 10].map((t) => ({ at: t, label: t === 0 ? "Now" : `${t} yr` }))}
          playing={player.playing}
          onTogglePlay={player.toggle}
        />
      </div>

      <div className="scenarios">
        <Side sc={pair.a} years={years} which="a" />
        <Side sc={pair.b} years={years} which="b" />
      </div>

      <section className="block">
        <div className="block__head">
          <div>
            <p className="eyebrow">Over ten years</p>
            <h2 className="block__title">The two paths, side by side</h2>
          </div>
          <p className="legend">
            <span className="key key--a" /> {pair.a.name} <span className="key key--b" /> {pair.b.name}
          </p>
        </div>
        <Chart pair={pair} years={years} />
        <div className="evidence">
          <h3>What the research shows</h3>
          <p>
            In the Early Manifest Glaucoma Trial, 45% of people whose pressure was lowered with treatment showed progression over
            4–9 years of follow-up, compared with 62% of people who were not treated. Each 1 mmHg drop in eye pressure lowered the
            risk of progression by about 10%. The curves above illustrate that general pattern; they are not drawn from trial data.
          </p>
        </div>
      </section>

      <section className="refs refs--page">
        <h3 className="list__heading">Sources</h3>
        <ul>
          {GLAUCOMA_SOURCES.slice(0, 2).map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                {r.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
