import { useEffect, useRef, useState } from "react";
import { goldmannIop, NORMAL_IOP } from "../data/glaucoma";

/**
 * Side-view diagram of the front of the eye with animated aqueous flow.
 * Fluid is made by the ciliary body, passes through the pupil, and drains
 * at the angle. Pressure comes from the simplified Goldmann equation;
 * the particles are a visual aid.
 */

type P = { x: number; y: number };
const W = 760;
const H = 380;
const MID = H / 2;

const pathTop: P[] = [
  { x: 492, y: 78 },
  { x: 500, y: 118 },
  { x: 512, y: 166 },
  { x: 560, y: 156 },
  { x: 590, y: 112 },
  { x: 566, y: 70 },
  { x: 556, y: 58 },
];
const pathBot = pathTop.map((p) => ({ x: p.x, y: H - p.y }));
const DRAIN_INDEX = pathTop.length - 2; // waits here (the angle) until it can drain

interface Particle {
  path: P[];
  seg: number;
  t: number;
  wait: number;
  jx: number;
  jy: number;
}

const PRESETS = [
  { id: "typical", label: "Typical eye", F: 2.5, C: 0.28 },
  { id: "reduced", label: "Drainage reduced", F: 2.5, C: 0.12 },
  { id: "less-fluid", label: "Drops that reduce fluid", F: 1.7, C: 0.12 },
  { id: "better-drain", label: "Treatment that improves drainage", F: 2.5, C: 0.2 },
];

function drawAnatomy(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, W, H);

  // Sclera wall
  g.strokeStyle = "#e9dfd3";
  g.lineWidth = 16;
  g.lineCap = "round";
  g.beginPath();
  g.arc(360, MID, 230, -1.05, 1.05, true);
  g.stroke();

  // Cornea
  g.strokeStyle = "rgba(190,225,245,0.75)";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(556, 50);
  g.quadraticCurveTo(720, MID, 556, H - 50);
  g.stroke();

  // Anterior chamber fluid tint
  g.fillStyle = "rgba(124,196,255,0.06)";
  g.beginPath();
  g.moveTo(556, 54);
  g.quadraticCurveTo(712, MID, 556, H - 54);
  g.lineTo(522, H - 60);
  g.lineTo(518, MID + 26);
  g.lineTo(518, MID - 26);
  g.lineTo(522, 60);
  g.closePath();
  g.fill();

  // Lens
  const lens = g.createRadialGradient(470, MID, 10, 470, MID, 110);
  lens.addColorStop(0, "rgba(246,232,200,0.55)");
  lens.addColorStop(1, "rgba(220,200,160,0.2)");
  g.fillStyle = lens;
  g.beginPath();
  g.ellipse(470, MID, 46, 104, 0, 0, Math.PI * 2);
  g.fill();

  // Ciliary bodies
  g.fillStyle = "#6b2e22";
  for (const y of [72, H - 72]) {
    g.beginPath();
    g.ellipse(486, y, 22, 30, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Iris
  g.strokeStyle = "#7b5530";
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(534, 62);
  g.quadraticCurveTo(526, 120, 518, MID - 24);
  g.moveTo(534, H - 62);
  g.quadraticCurveTo(526, H - 120, 518, MID + 24);
  g.stroke();

  // Trabecular meshwork + Schlemm's canal at the angle
  for (const s of [1, -1]) {
    const y = s === 1 ? 52 : H - 52;
    g.fillStyle = "rgba(124,196,255,0.9)";
    g.beginPath();
    g.ellipse(548, y, 7, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(233,183,102,0.9)";
    g.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(556 + k * 3, y + s * 6);
      g.lineTo(560 + k * 3, y + s * 16);
      g.stroke();
    }
  }

  // Labels
  g.fillStyle = "#8ea2ae";
  g.font = "13px 'IBM Plex Sans', system-ui, sans-serif";
  g.textAlign = "left";
  g.fillText("Ciliary body makes fluid", 300, 40);
  g.fillText("Drains at the angle", 584, 34);
  g.fillText("Lens", 452, MID + 4);
  g.fillText("Cornea", 664, MID + 4);
  g.fillText("Iris", 532, 130);
}

export default function PressureFlow() {
  const [F, setF] = useState(2.5);
  const [C, setC] = useState(0.28);
  const canvas = useRef<HTMLCanvasElement>(null);
  const params = useRef({ F, C });
  params.current = { F, C };
  const iop = goldmannIop(F, C);
  const high = iop > NORMAL_IOP.high;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    const parts: Particle[] = [];
    let spawn = 0;
    let raf = 0;
    let last = performance.now();
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { F: f, C: cf } = params.current;
      spawn += dt * f * 4.2;
      while (spawn >= 1 && parts.length < 420) {
        spawn -= 1;
        parts.push({ path: Math.random() < 0.5 ? pathTop : pathBot, seg: 0, t: 0, wait: 0, jx: (Math.random() - 0.5) * 10, jy: (Math.random() - 0.5) * 10 });
      }
      const drainChance = cf * 7 * dt; // per particle per frame at the angle
      const queue = { top: 0, bot: 0 };
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (p.seg >= DRAIN_INDEX) {
          const key = p.path === pathTop ? "top" : "bot";
          queue[key]++;
          if (Math.random() < drainChance * (4 / Math.max(4, queue[key]))) p.seg = DRAIN_INDEX + 0.0001;
          if (p.seg > DRAIN_INDEX) {
            p.t += dt * 2;
            if (p.t >= 1) parts.splice(i, 1);
          }
          continue;
        }
        p.t += dt * 1.1;
        if (p.t >= 1) {
          p.t = 0;
          p.seg += 1;
        }
      }

      drawAnatomy(g);
      for (const p of parts) {
        const i = Math.floor(p.seg);
        const a = p.path[i];
        const b = p.path[Math.min(i + 1, p.path.length - 1)];
        let x: number;
        let y: number;
        if (p.seg >= DRAIN_INDEX && p.seg === DRAIN_INDEX) {
          // waiting in the crowd at the angle
          x = a.x + p.jx * 1.4;
          y = a.y + p.jy * 1.2 + (p.path === pathTop ? 12 : -12);
        } else {
          const t = p.seg > DRAIN_INDEX ? p.t : p.t;
          x = a.x + (b.x - a.x) * t + p.jx * (1 - (p.seg >= DRAIN_INDEX ? 1 : 0));
          y = a.y + (b.y - a.y) * t + p.jy * (1 - (p.seg >= DRAIN_INDEX ? 1 : 0));
        }
        g.fillStyle = "rgba(124,196,255,0.85)";
        g.beginPath();
        g.arc(x, y, 2.6, 0, Math.PI * 2);
        g.fill();
      }
      if (!reduce) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const gaugeMax = 40;
  const pct = Math.min(1, iop / gaugeMax);

  return (
    <div className="flow">
      <div className="flow__diagram">
        <canvas ref={canvas} width={W} height={H} className="flow__canvas" role="img" aria-label="Animated diagram of fluid flowing from the ciliary body, through the pupil, and out through the drainage angle." />
      </div>
      <div className="flow__side">
        <div className="gauge" aria-live="polite">
          <p className="eyebrow">Eye pressure (illustrative)</p>
          <p className={`gauge__value${high ? " gauge__value--high" : ""}`}>
            {iop.toFixed(0)}
            <span> mmHg</span>
          </p>
          <div className="gauge__bar" aria-hidden="true">
            <span className="gauge__band" style={{ left: `${(NORMAL_IOP.low / gaugeMax) * 100}%`, width: `${((NORMAL_IOP.high - NORMAL_IOP.low) / gaugeMax) * 100}%` }} />
            <span className="gauge__needle" style={{ left: `${pct * 100}%` }} />
          </div>
          <p className="gauge__scale">
            <span>0</span>
            <span>Typical range 10–21</span>
            <span>40</span>
          </p>
          <p className="gauge__note">{high ? "Above the typical range. Higher pressure raises the risk of optic nerve damage, but some people develop glaucoma at normal pressure and some never do with high pressure." : "Within the typical range."}</p>
        </div>

        <label className="field" htmlFor="flow-c">
          <span className="field__row">
            <span>Drainage</span>
            <span className="field__val">{C.toFixed(2)} µL/min/mmHg</span>
          </span>
          <input id="flow-c" type="range" min={0.08} max={0.35} step={0.01} value={C} onChange={(e) => setC(+e.target.value)} />
        </label>
        <label className="field" htmlFor="flow-f">
          <span className="field__row">
            <span>Fluid production</span>
            <span className="field__val">{F.toFixed(1)} µL/min</span>
          </span>
          <input id="flow-f" type="range" min={1.2} max={3.2} step={0.1} value={F} onChange={(e) => setF(+e.target.value)} />
        </label>

        <div className="chips" role="group" aria-label="Examples">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              id={`flow-${p.id}`}
              type="button"
              className={`chip${Math.abs(p.F - F) < 0.01 && Math.abs(p.C - C) < 0.001 ? " chip--on" : ""}`}
              onClick={() => {
                setF(p.F);
                setC(p.C);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="fine">Pressure = production ÷ drainage + venous pressure (9 mmHg), a simplified version of the Goldmann equation. Real eyes vary.</p>
      </div>
    </div>
  );
}
