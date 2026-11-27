import { smooth } from "../data/glaucoma";

/**
 * Illustrative visual-field simulation for a RIGHT eye.
 *
 * The scene covers about ±48° horizontally and ±27° vertically around
 * where the person is looking (the center cross). Temporal field is on
 * the right, nasal field on the left.
 *
 * Glaucoma rarely looks like black patches or a dark tunnel. People
 * usually describe missing areas as blurry, faded, or simply absent, and
 * the brain often fills them in. So affected areas here are blurred and
 * washed out rather than blacked out. The pattern follows the typical
 * order of glaucomatous loss: nasal step and arcuate defects (superior
 * first in this example), then both arcuates, then peripheral loss,
 * with a central island preserved longest.
 */

export const SCENE_W = 960;
export const SCENE_H = 540;
const PX_PER_DEG = 10;
const MASK_W = 96;
const MASK_H = 54;

let sceneCache: HTMLCanvasElement | null = null;
let degradedCache: HTMLCanvasElement | null = null;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A dusk street scene, painted procedurally (no image files). */
function paintScene(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SCENE_W;
  c.height = SCENE_H;
  const g = c.getContext("2d")!;
  const W = SCENE_W;
  const H = SCENE_H;
  const horizon = H * 0.5;
  const vx = W * 0.5;
  const rand = rng(23);

  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#27406d");
  sky.addColorStop(0.55, "#8f6a8c");
  sky.addColorStop(1, "#f2a463");
  g.fillStyle = sky;
  g.fillRect(0, 0, W, horizon + 2);

  // Mountains, two layers
  const ridge = (base: number, amp: number, color: string, seed: number) => {
    const r = rng(seed);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, horizon);
    let y = base;
    for (let x = 0; x <= W; x += 12) {
      y += (r() - 0.5) * amp;
      y = Math.min(horizon - 6, Math.max(base - 60, y));
      g.lineTo(x, y);
    }
    g.lineTo(W, horizon);
    g.closePath();
    g.fill();
  };
  ridge(horizon - 70, 22, "#7a5a78", 3);
  ridge(horizon - 40, 18, "#4f3f5c", 9);

  // Ground
  g.fillStyle = "#3b3836";
  g.fillRect(0, horizon, W, H - horizon);

  // Sidewalks
  g.fillStyle = "#8d8379";
  g.beginPath();
  g.moveTo(vx - 18, horizon);
  g.lineTo(0, H * 0.83);
  g.lineTo(0, H);
  g.lineTo(W * 0.08, H);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(vx + 18, horizon);
  g.lineTo(W, H * 0.83);
  g.lineTo(W, H);
  g.lineTo(W * 0.92, H);
  g.closePath();
  g.fill();

  // Road
  g.fillStyle = "#2c2b2e";
  g.beginPath();
  g.moveTo(vx - 16, horizon);
  g.lineTo(vx + 16, horizon);
  g.lineTo(W * 0.92, H);
  g.lineTo(W * 0.08, H);
  g.closePath();
  g.fill();

  // Lane dashes
  g.fillStyle = "#e9d27a";
  for (let i = 0; i < 9; i++) {
    const t0 = Math.pow(i / 9, 1.8);
    const t1 = Math.pow((i + 0.45) / 9, 1.8);
    const y0 = horizon + (H - horizon) * t0;
    const y1 = horizon + (H - horizon) * t1;
    const w0 = 1 + 7 * t0;
    const w1 = 1 + 7 * t1;
    g.beginPath();
    g.moveTo(vx - w0 / 2, y0);
    g.lineTo(vx + w0 / 2, y0);
    g.lineTo(vx + w1 / 2, y1);
    g.lineTo(vx - w1 / 2, y1);
    g.fill();
  }

  // Crosswalk
  g.fillStyle = "#e8e4dc";
  const cwTop = H * 0.8;
  const cwBot = H * 0.9;
  for (let i = 0; i < 12; i++) {
    const f0 = 0.1 + (i / 12) * 0.8;
    const f1 = f0 + 0.035;
    const xt0 = W * (0.5 + (f0 - 0.5) * 0.82);
    const xt1 = W * (0.5 + (f1 - 0.5) * 0.82);
    const xb0 = W * (0.5 + (f0 - 0.5) * 0.95);
    const xb1 = W * (0.5 + (f1 - 0.5) * 0.95);
    g.beginPath();
    g.moveTo(xt0, cwTop);
    g.lineTo(xt1, cwTop);
    g.lineTo(xb1, cwBot);
    g.lineTo(xb0, cwBot);
    g.fill();
  }

  // Buildings with lit windows
  const building = (x: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, horizon - h, w, h + 4);
    for (let wy = horizon - h + 10; wy < horizon - 8; wy += 14) {
      for (let wx = x + 6; wx < x + w - 8; wx += 12) {
        if (rand() > 0.45) {
          g.fillStyle = rand() > 0.3 ? "#ffd58a" : "#9fc7e8";
          g.fillRect(wx, wy, 6, 8);
        }
      }
    }
  };
  building(40, 120, 150, "#3a3346");
  building(170, 90, 110, "#463a4c");
  building(268, 70, 70, "#51424f");
  building(W - 160, 130, 170, "#3a3346");
  building(W - 250, 85, 115, "#463a4c");
  building(W - 330, 70, 72, "#51424f");

  // Distant car with headlights
  g.fillStyle = "#b8434a";
  g.fillRect(vx - 34, horizon + 22, 44, 18);
  g.fillStyle = "#2a1d22";
  g.fillRect(vx - 30, horizon + 14, 36, 10);
  g.fillStyle = "#fff3c4";
  g.beginPath();
  g.arc(vx - 28, horizon + 32, 3.5, 0, Math.PI * 2);
  g.arc(vx + 4, horizon + 32, 3.5, 0, Math.PI * 2);
  g.fill();

  // Pedestrian stepping off the left curb (nasal field)
  const px = W * 0.2;
  const py = H * 0.8;
  g.fillStyle = "#1c2733";
  g.beginPath();
  g.arc(px, py - 118, 13, 0, Math.PI * 2);
  g.fill();
  g.fillRect(px - 14, py - 104, 28, 58);
  g.fillStyle = "#2f6f8f";
  g.fillRect(px - 14, py - 104, 28, 30);
  g.fillStyle = "#1c2733";
  g.save();
  g.translate(px - 6, py - 48);
  g.rotate(0.25);
  g.fillRect(-5, 0, 10, 50);
  g.restore();
  g.save();
  g.translate(px + 6, py - 48);
  g.rotate(-0.3);
  g.fillRect(-5, 0, 10, 50);
  g.restore();

  // Stop sign (temporal field, right)
  const sx = W * 0.83;
  const sy = H * 0.42;
  g.fillStyle = "#6c6c6c";
  g.fillRect(sx - 3, sy, 6, 150);
  g.fillStyle = "#c62828";
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    g.lineTo(sx + Math.cos(a) * 32, sy + Math.sin(a) * 32);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = "#fff";
  g.font = "bold 16px 'IBM Plex Sans', Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("STOP", sx, sy + 1);

  // Street name sign, upper left
  g.fillStyle = "#6c6c6c";
  g.fillRect(W * 0.33 - 2, H * 0.18, 4, 150);
  g.fillStyle = "#1f6f43";
  g.fillRect(W * 0.33 - 70, H * 0.18, 140, 28);
  g.fillStyle = "#fff";
  g.font = "bold 15px 'IBM Plex Sans', Arial, sans-serif";
  g.fillText("FREMONT ST", W * 0.33, H * 0.18 + 15);

  // Traffic light, upper right
  g.fillStyle = "#22252a";
  g.fillRect(W * 0.64, H * 0.12, 22, 58);
  g.fillStyle = "#3dd17a";
  g.beginPath();
  g.arc(W * 0.64 + 11, H * 0.12 + 46, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#4a3a1f";
  g.beginPath();
  g.arc(W * 0.64 + 11, H * 0.12 + 13, 7, 0, Math.PI * 2);
  g.arc(W * 0.64 + 11, H * 0.12 + 29, 7, 0, Math.PI * 2);
  g.fill();

  // Ball rolling in from lower right
  g.fillStyle = "#f2b33d";
  g.beginPath();
  g.arc(W * 0.7, H * 0.93, 13, 0, Math.PI * 2);
  g.fill();

  return c;
}

export function getScene() {
  if (!sceneCache) sceneCache = paintScene();
  return sceneCache;
}

/** Blurred, washed-out version of the scene for affected areas. */
function getDegraded() {
  if (degradedCache) return degradedCache;
  const scene = getScene();
  const small = document.createElement("canvas");
  small.width = Math.round(SCENE_W / 14);
  small.height = Math.round(SCENE_H / 14);
  const sg = small.getContext("2d")!;
  sg.imageSmoothingQuality = "high";
  sg.drawImage(scene, 0, 0, small.width, small.height);
  const c = document.createElement("canvas");
  c.width = SCENE_W;
  c.height = SCENE_H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, SCENE_W, SCENE_H);
  // wash out: desaturate and lift toward a neutral gray
  g.globalCompositeOperation = "saturation";
  g.fillStyle = "rgba(128,128,128,0.75)";
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(120,118,122,0.35)";
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  degradedCache = c;
  return c;
}

/** How strongly a field location (degrees, +x temporal, +y up) is affected at a stage. 0..1 */
export function fieldLoss(x: number, y: number, s: number) {
  if (s <= 0.02) return 0;
  const r = Math.hypot(x, y);
  const sup = smooth(0.12, 0.6, s);
  const inf = smooth(0.38, 0.85, s);
  const per = smooth(0.6, 1.0, s);
  const end = smooth(0.86, 1.0, s);

  // Angle measured from the nasal horizontal meridian (0) to temporal (π)
  const phiSup = Math.atan2(Math.max(y, 0), -x);
  const phiInf = Math.atan2(Math.max(-y, 0), -x);

  const band = (scale: number) => smooth(3.5, 8, r) * (1 - smooth(20 + 14 * scale, 28 + 16 * scale, r));
  const reach = (scale: number, phi: number) => 1 - smooth(0.6 + 2.1 * scale - 0.5, 0.6 + 2.1 * scale, phi);

  const upper = smooth(-0.3, 1.2, y); // respects the horizontal meridian (nasal step)
  const lower = smooth(0.3, -1.2, y);

  const aSup = sup * band(sup) * reach(sup, phiSup) * upper;
  const aInf = inf * band(inf) * reach(inf, phiInf) * lower;
  const nasalStep = smooth(0.06, 0.35, s) * smooth(-14, -26, x) * upper * (1 - smooth(10 + 10 * sup, 18 + 10 * sup, y));
  const periph = per * smooth(30 - 16 * per, 42 - 14 * per, r) * (x < 0 ? 1 : 0.55 + 0.45 * end);
  const island = end * smooth(8, 13, r);

  const a = Math.max(aSup, aInf, nasalStep, periph, island);
  return Math.min(1, a);
}

export function renderVision(target: HTMLCanvasElement, stage: number, overlay: boolean) {
  const g = target.getContext("2d")!;
  const W = target.width;
  const H = target.height;
  const scene = getScene();
  g.imageSmoothingQuality = "high";
  g.drawImage(scene, 0, 0, W, H);

  if (stage > 0.02) {
    // Build the loss mask at 1 cell per degree
    const mask = document.createElement("canvas");
    mask.width = MASK_W;
    mask.height = MASK_H;
    const mg = mask.getContext("2d")!;
    const img = mg.createImageData(MASK_W, MASK_H);
    const noise = rng(41);
    for (let j = 0; j < MASK_H; j++) {
      for (let i = 0; i < MASK_W; i++) {
        const x = (i + 0.5 - MASK_W / 2) * ((SCENE_W / PX_PER_DEG) / MASK_W);
        const y = (MASK_H / 2 - j - 0.5) * ((SCENE_H / PX_PER_DEG) / MASK_H);
        const a = fieldLoss(x, y, stage) * (0.86 + 0.14 * noise());
        const k = (j * MASK_W + i) * 4;
        img.data[k] = 255;
        img.data[k + 1] = 190;
        img.data[k + 2] = 90;
        img.data[k + 3] = Math.round(255 * Math.min(1, a) * 0.92);
      }
    }
    mg.putImageData(img, 0, 0);

    const layer = document.createElement("canvas");
    layer.width = W;
    layer.height = H;
    const lg = layer.getContext("2d")!;
    lg.drawImage(getDegraded(), 0, 0, W, H);
    lg.globalCompositeOperation = "destination-in";
    lg.imageSmoothingEnabled = true;
    lg.imageSmoothingQuality = "high";
    lg.drawImage(mask, 0, 0, W, H);
    g.drawImage(layer, 0, 0);

    if (overlay) {
      g.save();
      g.globalAlpha = 0.45;
      g.imageSmoothingEnabled = true;
      g.drawImage(mask, 0, 0, W, H);
      g.restore();
    }
  }

  // Fixation cross: where the person is looking
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = Math.max(1.5, W / 480);
  const cx = W / 2;
  const cy = H / 2;
  const k = W / 80;
  g.beginPath();
  g.moveTo(cx - k, cy);
  g.lineTo(cx + k, cy);
  g.moveTo(cx, cy - k);
  g.lineTo(cx, cy + k);
  g.stroke();
}
