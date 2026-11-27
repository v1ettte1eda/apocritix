import * as THREE from "three";
import { TEX_SIZE } from "./canvasPrefs";

/** Small seeded random so textures look the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!] as const;
}

function finish(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Blue iris with a violet limbal ring, matching the Apocritix palette while staying
 * a believable human eye: radial stroma fibers, a lighter collarette, crypts,
 * a dark pupillary ruff and a soft dark rim.
 */
export function makeIrisTexture(innerFrac: number) {
  const S = TEX_SIZE;
  const k = S / 1024;
  const [c, g] = canvas(S);
  const cx = S / 2;
  const R = S / 2;
  const r0 = R * innerFrac;
  const rand = rng(7);
  const at = (a: number, r: number) => [cx + Math.cos(a) * r, cx + Math.sin(a) * r] as const;

  // Base: deep navy at the pupil, clear blue through the middle, violet-navy at the rim
  const base = g.createRadialGradient(cx, cx, r0, cx, cx, R);
  base.addColorStop(0, "#13203a");
  base.addColorStop(0.14, "#2a5578");
  base.addColorStop(0.4, "#5199c4");
  base.addColorStop(0.62, "#4c8ec0");
  base.addColorStop(0.8, "#3b62a6");
  base.addColorStop(0.92, "#343a86");
  base.addColorStop(1, "#0d0f2a");
  g.fillStyle = base;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Soft angular color variation (real irises are never uniform)
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const w = 0.12 + rand() * 0.25;
    const grd = g.createRadialGradient(...at(a, R * 0.55), 0, ...at(a, R * 0.55), R * 0.45);
    grd.addColorStop(0, rand() > 0.5 ? `rgba(140,205,240,${0.08 + rand() * 0.1})` : `rgba(20,40,90,${0.1 + rand() * 0.12})`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(cx, cx);
    g.arc(cx, cx, R, a - w, a + w);
    g.closePath();
    g.fill();
  }

  // Radial stroma: two layers of fibers, fine pale strands over darker furrows
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 2600 : 1400;
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const wob = (rand() - 0.5) * 0.06;
      const start = r0 + rand() * 30 * k;
      const end = R * (0.7 + rand() * 0.26);
      const light = layer === 1 ? true : rand() > 0.55;
      g.strokeStyle = light ? `rgba(${170 + rand() * 50},${220 + rand() * 30},255,${0.05 + rand() * 0.14})` : `rgba(6,14,36,${0.1 + rand() * 0.2})`;
      g.lineWidth = (0.4 + rand() * (layer === 1 ? 0.9 : 1.6)) * k;
      g.beginPath();
      g.moveTo(...at(a, start));
      g.bezierCurveTo(...at(a + wob, start + (end - start) * 0.33), ...at(a - wob, start + (end - start) * 0.66), ...at(a + wob * 1.5, end));
      g.stroke();
    }
  }

  // Pupillary zone: a lighter, slightly warmer ring around the pupil (common in blue eyes)
  const inner = g.createRadialGradient(cx, cx, r0, cx, cx, r0 + (R - r0) * 0.36);
  inner.addColorStop(0, "rgba(150,170,180,0.42)");
  inner.addColorStop(0.7, "rgba(150,170,180,0.12)");
  inner.addColorStop(1, "rgba(150,170,180,0)");
  g.fillStyle = inner;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Collarette: the wavy ridge between the two zones
  for (const [w, col] of [
    [7 * k, "rgba(10,20,40,0.35)"],
    [3.5 * k, "rgba(200,232,248,0.42)"],
  ] as const) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i <= 360; i++) {
      const a = (i / 360) * Math.PI * 2;
      const rr = r0 + (R - r0) * 0.33 + (Math.sin(a * 23) * 6 + Math.sin(a * 7) * 4 + Math.sin(a * 41) * 2) * k;
      const [x, y] = at(a, rr);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  // Crypts: small dark pits with a bright lip
  for (let i = 0; i < 110; i++) {
    const a = rand() * Math.PI * 2;
    const rr = r0 + (R - r0) * (0.3 + rand() * 0.5);
    const [x, y] = at(a, rr);
    const ex = (4 + rand() * 10) * k;
    const ey = (2 + rand() * 4) * k;
    g.fillStyle = `rgba(4,10,28,${0.22 + rand() * 0.3})`;
    g.beginPath();
    g.ellipse(x, y, ex, ey, a + Math.PI / 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `rgba(190,230,250,${0.08 + rand() * 0.12})`;
    g.lineWidth = 1 * k;
    g.stroke();
  }

  // Contraction furrows: faint broken rings in the outer iris
  for (let ring = 0; ring < 4; ring++) {
    const rr = r0 + (R - r0) * (0.62 + ring * 0.08);
    g.strokeStyle = `rgba(8,16,44,${0.18 + rand() * 0.1})`;
    g.lineWidth = 2 * k;
    for (let seg = 0; seg < 7; seg++) {
      const a0 = rand() * Math.PI * 2;
      g.beginPath();
      g.arc(cx, cx, rr + (rand() - 0.5) * 10 * k, a0, a0 + 0.4 + rand() * 0.8);
      g.stroke();
    }
  }

  // Dark limbal ring gives the eye depth
  const limbal = g.createRadialGradient(cx, cx, R * 0.84, cx, cx, R);
  limbal.addColorStop(0, "rgba(8,8,32,0)");
  limbal.addColorStop(0.7, "rgba(8,8,32,0.55)");
  limbal.addColorStop(1, "rgba(6,6,24,0.92)");
  g.fillStyle = limbal;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Pupillary ruff: the dark, slightly frilled pupil edge
  g.strokeStyle = "#040710";
  g.lineWidth = 9 * k;
  g.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const [x, y] = at(a, r0 + (4 + Math.sin(a * 60) * 1.2) * k);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  return finish(c);
}

/** Clean, slightly cool white sclera with a few faint vessels near the limbus. */
export function makeScleraTexture() {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rand = rng(11);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#f2f1f0");
  grad.addColorStop(0.5, "#ecebea");
  grad.addColorStop(1, "#e2dfdd");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Limbus: a soft bluish-gray band where the sclera meets the cornea
  const limbus = g.createLinearGradient(0, 0, 0, 22);
  limbus.addColorStop(0, "rgba(70,82,112,0.45)");
  limbus.addColorStop(1, "rgba(70,82,112,0)");
  g.fillStyle = limbus;
  g.fillRect(0, 0, W, 22);
  // Very soft mottling
  for (let i = 0; i < 380; i++) {
    g.fillStyle = `rgba(${rand() > 0.5 ? "214,206,204" : "252,250,248"},${rand() * 0.08})`;
    g.beginPath();
    g.arc(rand() * W, rand() * H, 4 + rand() * 18, 0, Math.PI * 2);
    g.fill();
  }

  // A few fine, faint conjunctival vessels (a healthy eye, not a bloodshot one)
  for (let i = 0; i < 26; i++) {
    let x = rand() * W;
    let y = 6 + rand() * 30;
    const len = 20 + rand() * 60;
    g.strokeStyle = `rgba(170,70,78,${0.05 + rand() * 0.12})`;
    g.lineWidth = 0.4 + rand() * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < len; s += 6) {
      x += (rand() - 0.5) * 8;
      y += 3 + rand() * 4;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return finish(c);
}

/** Darker macular pigment with a small foveal reflex. */
export function makeMaculaTexture() {
  const [c, g] = canvas(512);
  const cx = 256;
  const m = g.createRadialGradient(cx, cx, 0, cx, cx, 256);
  m.addColorStop(0, "rgba(58,16,10,0.95)");
  m.addColorStop(0.2, "rgba(92,28,18,0.85)");
  m.addColorStop(0.55, "rgba(128,44,28,0.45)");
  m.addColorStop(1, "rgba(160,60,40,0)");
  g.fillStyle = m;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,236,210,0.85)";
  g.beginPath();
  g.arc(cx, cx, 5, 0, Math.PI * 2);
  g.fill();
  return finish(c);
}

/** Mottled fundus color for the inside of the retina. */
export function makeRetinaTexture() {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rand = rng(3);
  g.fillStyle = "#c2583e";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 2 + rand() * 7;
    g.fillStyle = rand() > 0.5 ? `rgba(120,34,22,${rand() * 0.12})` : `rgba(226,128,90,${rand() * 0.12})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return finish(c);
}

/** Dural sheath of the optic nerve: creamy with faint lengthwise fibers and small vessels. */
export function makeNerveSheathTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rand = rng(29);
  g.fillStyle = "#dcc49a";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const y = rand() * H;
    g.strokeStyle = rand() > 0.5 ? `rgba(255,240,210,${0.1 + rand() * 0.15})` : `rgba(150,118,80,${0.08 + rand() * 0.12})`;
    g.lineWidth = 0.5 + rand() * 1.5;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 8, W * 0.7, y + (rand() - 0.5) * 8, W, y + (rand() - 0.5) * 6);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    let x = rand() * W;
    let y = rand() * H;
    g.strokeStyle = `rgba(170,60,50,${0.25 + rand() * 0.2})`;
    g.lineWidth = 1 + rand();
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 10; k++) {
      x += 10 + rand() * 14;
      y += (rand() - 0.5) * 12;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return finish(c);
}

/** Cut end of the optic nerve: bundles of fibers (fascicles) inside the sheath. */
export function makeNerveEndTexture() {
  const [c, g] = canvas(256);
  const rand = rng(31);
  g.fillStyle = "#cdb083";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#e9d6b0";
  g.beginPath();
  g.arc(128, 128, 110, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 95;
    g.fillStyle = `rgba(${200 + rand() * 30},${170 + rand() * 30},${130 + rand() * 20},0.9)`;
    g.beginPath();
    g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 6 + rand() * 7, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#b8463d";
  g.beginPath();
  g.arc(128, 128, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#5e1a1e";
  g.beginPath();
  g.arc(140, 132, 8, 0, Math.PI * 2);
  g.fill();
  return finish(c);
}

/** A height map from any texture's canvas: light = raised. Used for iris relief. */
export function reliefFrom(tex: THREE.CanvasTexture) {
  const src = tex.image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext("2d")!;
  g.filter = "grayscale(1) contrast(1.6)";
  g.drawImage(src, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
