import { getScene, SCENE_H, SCENE_W } from "./vision";

/**
 * Illustrative simulations of how three other conditions can affect vision,
 * drawn on the same dusk street scene as the glaucoma simulation.
 * Not predictions and not a substitute for an exam.
 */
export type CondKind = "myopia" | "diabetic" | "amd";

function blurred(src: HTMLCanvasElement, factor: number) {
  const f = Math.max(1, factor);
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(SCENE_W / f));
  small.height = Math.max(1, Math.round(SCENE_H / f));
  const sg = small.getContext("2d")!;
  sg.imageSmoothingQuality = "high";
  sg.drawImage(src, 0, 0, small.width, small.height);
  const c = document.createElement("canvas");
  c.width = SCENE_W;
  c.height = SCENE_H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, SCENE_W, SCENE_H);
  return c;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cross(g: CanvasRenderingContext2D, W: number, H: number) {
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(W / 2 - 9, H / 2);
  g.lineTo(W / 2 + 9, H / 2);
  g.moveTo(W / 2, H / 2 - 9);
  g.lineTo(W / 2, H / 2 + 9);
  g.stroke();
}

/** amount: 0 (typical) … 1 (more advanced). */
export function renderCondition(target: HTMLCanvasElement, kind: CondKind | null, amount: number) {
  const g = target.getContext("2d")!;
  const W = target.width;
  const H = target.height;
  const scene = getScene();
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.drawImage(scene, 0, 0, W, H);
  const a = Math.max(0, Math.min(1, amount));

  if (kind === "myopia" && a > 0) {
    // distance blur: far things (upper half, toward the horizon) blur most; the near foreground stays sharper
    const soft = blurred(scene, 2 + a * 14);
    const t = document.createElement("canvas");
    t.width = W;
    t.height = H;
    const tg = t.getContext("2d")!;
    tg.drawImage(soft, 0, 0, W, H);
    tg.globalCompositeOperation = "destination-in";
    const grad = tg.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.62, "rgba(0,0,0,1)");
    grad.addColorStop(1, `rgba(0,0,0,${0.35 + 0.4 * a})`);
    tg.fillStyle = grad;
    tg.fillRect(0, 0, W, H);
    g.drawImage(t, 0, 0);
  }

  if (kind === "diabetic" && a > 0) {
    // scattered dark spots and smudges from leaking or bleeding vessels
    const r = rng(7);
    const n = Math.round(6 + a * 16);
    const soft = blurred(scene, 6 + a * 8);
    for (let i = 0; i < n; i++) {
      const x = r() * W;
      const y = r() * H;
      const rad = (18 + r() * 46) * (0.6 + a * 0.7);
      // a blurry patch
      g.save();
      g.beginPath();
      g.arc(x, y, rad * 1.3, 0, Math.PI * 2);
      g.clip();
      g.globalAlpha = 0.55 + 0.35 * a;
      g.drawImage(soft, 0, 0, W, H);
      g.restore();
      // a dark floater-like spot
      const spot = g.createRadialGradient(x, y, 0, x, y, rad);
      const k = (0.35 + 0.5 * a) * (0.5 + r() * 0.5);
      spot.addColorStop(0, `rgba(25,18,16,${k})`);
      spot.addColorStop(0.6, `rgba(25,18,16,${k * 0.55})`);
      spot.addColorStop(1, "rgba(25,18,16,0)");
      g.fillStyle = spot;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // overall slight haze
    g.fillStyle = `rgba(120,110,100,${0.08 * a})`;
    g.fillRect(0, 0, W, H);
  }

  if (kind === "amd" && a > 0) {
    // central vision blurred, faded and darker; side vision stays
    const rad = 70 + a * 150;
    const soft = blurred(scene, 10 + a * 10);
    const t = document.createElement("canvas");
    t.width = W;
    t.height = H;
    const tg = t.getContext("2d")!;
    tg.drawImage(soft, 0, 0, W, H);
    tg.globalCompositeOperation = "destination-in";
    const m = tg.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, rad);
    m.addColorStop(0, "rgba(0,0,0,1)");
    m.addColorStop(0.55, "rgba(0,0,0,0.9)");
    m.addColorStop(1, "rgba(0,0,0,0)");
    tg.fillStyle = m;
    tg.fillRect(0, 0, W, H);
    g.drawImage(t, 0, 0);
    const d = g.createRadialGradient(W / 2 + 8, H / 2 - 4, 0, W / 2, H / 2, rad * 0.8);
    d.addColorStop(0, `rgba(48,42,40,${0.35 + 0.5 * a})`);
    d.addColorStop(0.7, `rgba(48,42,40,${0.15 + 0.25 * a})`);
    d.addColorStop(1, "rgba(48,42,40,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, W, H);
  }

  cross(g, W, H);
}
