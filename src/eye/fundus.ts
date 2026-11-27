import { smooth } from "../data/glaucoma";

/**
 * Paints a fundus-photo-style view of the optic disc for a RIGHT eye
 * (disc on the right of the macula, so temporal is to the LEFT).
 *
 * Layout convention shared by every view that uses it: the disc radius is
 * 25% of the canvas size and the disc sits at the center.
 *
 * Changes with `stage` (0 healthy → 1 advanced), all illustrative:
 *  - cup enlarges, more vertically than horizontally (rim thins at the
 *    inferior and superior poles first)
 *  - vessels shift toward the nose and bend over the thinning rim
 *  - nerve fiber striations fade, inferior arcuate bundle first
 *  - temporal peripapillary atrophy and laminar pores appear late
 */
export interface DiscOptions {
  stage: number;
  background?: boolean; // retina around the disc (false = fade to transparent)
  fibers?: boolean;
  vessels?: boolean;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function cupRadii(stage: number) {
  const s = Math.min(1, Math.max(0, stage));
  return { rx: 0.3 + 0.48 * s, ry: 0.3 + 0.6 * s }; // fraction of disc radius
}

export function drawDisc(c: HTMLCanvasElement, opts: DiscOptions) {
  const { stage: s, background = true, fibers = true, vessels = true } = opts;
  const S = c.width;
  const g = c.getContext("2d")!;
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.25;
  const rand = rng(17);
  g.clearRect(0, 0, S, S);
  g.save();

  if (background) {
    const bg = g.createRadialGradient(cx - R * 1.2, cy, R * 0.5, cx, cy, S * 0.75);
    bg.addColorStop(0, "#b4462f");
    bg.addColorStop(0.5, "#c35a3e");
    bg.addColorStop(1, "#a9432e");
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rand() > 0.5 ? `rgba(110,30,20,${rand() * 0.1})` : `rgba(230,130,90,${rand() * 0.1})`;
      g.beginPath();
      g.arc(rand() * S, rand() * S, 2 + rand() * S * 0.012, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    const halo = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, S / 2);
    halo.addColorStop(0, "rgba(214,120,84,0.85)");
    halo.addColorStop(1, "rgba(196,89,63,0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, S, S);
  }

  // Nerve fiber striations: arcs sweeping from the temporal side (left) into the disc.
  if (fibers) {
    const supLoss = smooth(0.25, 0.85, s);
    const infLoss = smooth(0.12, 0.7, s);
    const generalLoss = smooth(0.05, 1, s) * 0.5;
    g.lineCap = "round";
    for (let i = 0; i < 420; i++) {
      const a = (rand() * 2 - 1) * Math.PI; // angle of entry around the disc
      const isSup = Math.sin(a) < 0 && Math.cos(a) < 0.3; // canvas y is down
      const isInf = Math.sin(a) > 0 && Math.cos(a) < 0.3;
      const loss = isSup ? supLoss : isInf ? infLoss : 0;
      const alpha = (0.05 + rand() * 0.11) * (1 - loss * 0.9) * (1 - generalLoss);
      if (alpha < 0.01) continue;
      const len = R * (0.8 + rand() * 1.4);
      const x0 = cx + Math.cos(a) * R * 1.02;
      const y0 = cy + Math.sin(a) * R * 1.02;
      const bend = Math.cos(a) < 0 ? -Math.sign(Math.sin(a) || 1) * 0.5 : 0; // arcuate curve toward temporal raphe
      const x1 = x0 + Math.cos(a) * len;
      const y1 = y0 + Math.sin(a) * len;
      g.strokeStyle = `rgba(255,214,186,${alpha})`;
      g.lineWidth = 1 + rand() * S * 0.003;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + Math.cos(a + bend) * len * 0.6, y0 + Math.sin(a + bend) * len * 0.6, x1, y1 + bend * len * 0.4);
      g.stroke();
    }
  }

  // Temporal peripapillary atrophy (late)
  const ppa = smooth(0.55, 1, s);
  if (ppa > 0) {
    g.fillStyle = `rgba(236,206,170,${0.55 * ppa})`;
    g.beginPath();
    g.ellipse(cx - R * 0.55, cy, R * (0.55 + 0.15 * ppa), R * (0.95 + 0.1 * ppa), 0, Math.PI * 0.5, Math.PI * 1.5);
    g.fill();
  }

  // Disc and neuroretinal rim
  const rim = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
  rim.addColorStop(0, "#f0b88f");
  rim.addColorStop(0.75, "#e4966e");
  rim.addColorStop(1, "#d07e59");
  g.fillStyle = rim;
  g.beginPath();
  g.ellipse(cx, cy, R * 0.92, R, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(250,225,195,0.55)";
  g.lineWidth = S * 0.008;
  g.stroke();

  // Cup: pale, vertically elongating, slightly temporal
  const { rx, ry } = cupRadii(s);
  const cupX = cx - R * 0.05 * (1 - s);
  const cup = g.createRadialGradient(cupX, cy, 0, cupX, cy, R * ry);
  cup.addColorStop(0, "#fff4e2");
  cup.addColorStop(0.75, "#f9e1bf");
  cup.addColorStop(1, "rgba(244,210,166,0)");
  g.fillStyle = cup;
  g.beginPath();
  g.ellipse(cupX, cy, R * rx * 0.92, R * ry, 0, 0, Math.PI * 2);
  g.fill();

  // Laminar pores at the cup floor (late)
  const pores = smooth(0.5, 0.95, s);
  if (pores > 0) {
    const pr = rng(5);
    for (let i = 0; i < 60; i++) {
      const a = pr() * Math.PI * 2;
      const d = Math.sqrt(pr()) * 0.6;
      g.fillStyle = `rgba(150,120,95,${0.45 * pores})`;
      g.beginPath();
      g.ellipse(cupX + Math.cos(a) * d * R * rx * 0.92, cy + Math.sin(a) * d * R * ry, S * 0.005, S * 0.007, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Central retinal vessels: leave the cup vertically, then arc around the macula
  // (temporal, left) or fan out nasally (right). They shift nasally and kink at
  // the rim edge ("bayoneting") as the cup enlarges.
  if (vessels) {
    const ox = cx + R * (0.06 + 0.16 * s);
    const kink = smooth(0.35, 0.9, s) * R * 0.14;
    const branches: { up: boolean; vein: boolean; ctrl: [number, number]; end: [number, number] }[] = [
      { up: true, vein: false, ctrl: [-0.25, -1.75], end: [-2.1, -1.35] },
      { up: true, vein: true, ctrl: [-0.5, -1.6], end: [-2.1, -1.05] },
      { up: false, vein: false, ctrl: [-0.25, 1.75], end: [-2.1, 1.35] },
      { up: false, vein: true, ctrl: [-0.5, 1.6], end: [-2.1, 1.05] },
      { up: true, vein: false, ctrl: [0.55, -1.3], end: [1.95, -1.55] },
      { up: false, vein: true, ctrl: [0.6, 1.25], end: [1.95, 1.5] },
    ];
    for (const b of branches) {
      const sign = b.up ? -1 : 1;
      const off = b.vein ? R * 0.07 : -R * 0.02;
      const rimY = cy + sign * R * Math.max(ry, 0.45) * 0.92;
      const w = (b.vein ? 0.07 : 0.05) * R;
      // inside the cup: paler and thinner
      g.strokeStyle = b.vein ? "rgba(110,22,26,0.6)" : "rgba(196,52,46,0.55)";
      g.lineWidth = w * 0.75;
      g.beginPath();
      g.moveTo(ox + off * 0.3, cy);
      g.lineTo(ox + off, rimY - sign * kink);
      g.stroke();
      // across the rim and out over the retina
      g.strokeStyle = b.vein ? "#6e1418" : "#c4302b";
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(ox + off, rimY - sign * kink);
      g.lineTo(ox + off - kink * 0.6, rimY);
      g.quadraticCurveTo(cx + b.ctrl[0] * R + off, cy + b.ctrl[1] * R, cx + b.end[0] * R, cy + b.end[1] * R);
      g.stroke();
    }
  }
  g.restore();
}

/** Height of the optic nerve head surface at (x, y) in disc radii (+y up). Used by the 3D view. */
export function discHeight(x: number, y: number, stage: number) {
  const s = Math.min(1, Math.max(0, stage));
  const r2 = x * x + y * y;
  const curvature = -0.03 * r2; // gentle curve of the back of the eye
  const de = Math.sqrt((x / 0.92) ** 2 + y * y);
  // Healthy rim sits slightly raised; the rim flattens as fibers are lost
  const rimLift = (0.09 * (1 - 0.7 * s)) * Math.exp(-((de - 0.78) ** 2) / 0.08);
  // Nerve fiber layer around the disc thins with stage
  const rnfl = 0.035 * (1 - 0.6 * s) * Math.exp(-((de - 1.25) ** 2) / 0.35);
  const { rx, ry } = cupRadii(s);
  const cupX = -0.05 * (1 - s);
  const ce = Math.sqrt(((x - cupX) / (rx * 0.92)) ** 2 + (y / ry) ** 2);
  const depth = 0.12 + 0.55 * s;
  const wall = 1 - smooth(0.55 - 0.25 * s, 1.0, ce); // steeper walls as cupping advances
  return curvature + rimLift + rnfl - depth * wall;
}
