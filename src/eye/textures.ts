import * as THREE from "three";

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
  const S = 1024;
  const [c, g] = canvas(S);
  const cx = S / 2;
  const R = S / 2;
  const r0 = R * innerFrac;
  const rand = rng(7);

  const base = g.createRadialGradient(cx, cx, r0, cx, cx, R);
  base.addColorStop(0, "#14223b");
  base.addColorStop(0.18, "#2c5a7e");
  base.addColorStop(0.45, "#4f93bd");
  base.addColorStop(0.72, "#3d6fa8");
  base.addColorStop(0.9, "#3a3f8c");
  base.addColorStop(1, "#11132e");
  g.fillStyle = base;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Radial stroma fibers: pale cyan strands over darker navy furrows
  for (let i = 0; i < 1400; i++) {
    const a = rand() * Math.PI * 2;
    const wob = (rand() - 0.5) * 0.07;
    const start = r0 + rand() * 18;
    const end = R * (0.72 + rand() * 0.24);
    const light = rand() > 0.45;
    g.strokeStyle = light ? `rgba(168,224,255,${0.06 + rand() * 0.16})` : `rgba(8,16,38,${0.1 + rand() * 0.22})`;
    g.lineWidth = 0.5 + rand() * 1.6;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * start, cx + Math.sin(a) * start);
    g.quadraticCurveTo(
      cx + Math.cos(a + wob) * (start + end) * 0.5,
      cx + Math.sin(a + wob) * (start + end) * 0.5,
      cx + Math.cos(a + wob * 2) * end,
      cx + Math.sin(a + wob * 2) * end,
    );
    g.stroke();
  }

  // Inner ring of the iris: slightly warmer and lighter, as in real blue eyes
  const inner = g.createRadialGradient(cx, cx, r0, cx, cx, r0 + (R - r0) * 0.38);
  inner.addColorStop(0, "rgba(120,150,170,0.35)");
  inner.addColorStop(1, "rgba(120,150,170,0)");
  g.fillStyle = inner;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Collarette: a soft, wavy lighter ring about a third of the way out
  g.strokeStyle = "rgba(190,226,245,0.32)";
  g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const rr = r0 + (R - r0) * 0.32 + Math.sin(a * 23) * 6 + Math.sin(a * 7) * 4;
    const x = cx + Math.cos(a) * rr;
    const y = cx + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();

  // Crypts
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const rr = r0 + (R - r0) * (0.36 + rand() * 0.42);
    g.fillStyle = `rgba(6,12,30,${0.18 + rand() * 0.25})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * rr, cx + Math.sin(a) * rr, 4 + rand() * 9, 2 + rand() * 4, a, 0, Math.PI * 2);
    g.fill();
  }

  // Dark limbal ring at the outer edge (gives the eye depth)
  const limbal = g.createRadialGradient(cx, cx, R * 0.86, cx, cx, R);
  limbal.addColorStop(0, "rgba(10,10,36,0)");
  limbal.addColorStop(1, "rgba(10,10,36,0.85)");
  g.fillStyle = limbal;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Pupillary ruff
  g.strokeStyle = "#050812";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(cx, cx, r0 + 4, 0, Math.PI * 2);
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
