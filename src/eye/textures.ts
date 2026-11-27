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

/** Hazel-brown iris with radial stroma fibers, collarette and limbal ring. */
export function makeIrisTexture(innerFrac: number) {
  const S = 1024;
  const [c, g] = canvas(S);
  const cx = S / 2;
  const R = S / 2;
  const r0 = R * innerFrac;
  const rand = rng(7);

  const base = g.createRadialGradient(cx, cx, r0, cx, cx, R);
  base.addColorStop(0, "#3b2412");
  base.addColorStop(0.25, "#7a5226");
  base.addColorStop(0.6, "#5d6a48");
  base.addColorStop(0.9, "#3d4636");
  base.addColorStop(1, "#1a1c17");
  g.fillStyle = base;
  g.beginPath();
  g.arc(cx, cx, R, 0, Math.PI * 2);
  g.fill();

  // Radial fibers
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2;
    const wob = (rand() - 0.5) * 0.08;
    const start = r0 + rand() * 20;
    const end = R * (0.75 + rand() * 0.22);
    const light = rand() > 0.5;
    g.strokeStyle = light ? `rgba(214,170,104,${0.08 + rand() * 0.18})` : `rgba(25,18,10,${0.1 + rand() * 0.2})`;
    g.lineWidth = 0.6 + rand() * 1.8;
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

  // Collarette: wavy ring about a third of the way out
  g.strokeStyle = "rgba(196,140,70,0.55)";
  g.lineWidth = 5;
  g.beginPath();
  for (let i = 0; i <= 200; i++) {
    const a = (i / 200) * Math.PI * 2;
    const rr = r0 + (R - r0) * 0.3 + Math.sin(a * 23) * 6 + Math.sin(a * 7) * 4;
    const x = cx + Math.cos(a) * rr;
    const y = cx + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();

  // Crypts
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2;
    const rr = r0 + (R - r0) * (0.35 + rand() * 0.4);
    g.fillStyle = `rgba(20,14,8,${0.2 + rand() * 0.25})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * rr, cx + Math.sin(a) * rr, 4 + rand() * 9, 2 + rand() * 4, a, 0, Math.PI * 2);
    g.fill();
  }

  // Pupillary ruff
  g.strokeStyle = "#1b0f06";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(cx, cx, r0 + 4, 0, Math.PI * 2);
  g.stroke();
  return finish(c);
}

/** Off-white sclera with faint conjunctival vessels near the limbus (top of the UV map). */
export function makeScleraTexture() {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rand = rng(11);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#f3e9e1");
  grad.addColorStop(0.5, "#efe6dc");
  grad.addColorStop(1, "#e7d9c9");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Limbus: slightly darker, bluish-gray band where the sclera meets the cornea
  const limbus = g.createLinearGradient(0, 0, 0, 26);
  limbus.addColorStop(0, "rgba(96,104,122,0.55)");
  limbus.addColorStop(1, "rgba(96,104,122,0)");
  g.fillStyle = limbus;
  g.fillRect(0, 0, W, 26);
  // Soft mottling
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${rand() > 0.5 ? "214,196,178" : "250,244,238"},${rand() * 0.12})`;
    g.beginPath();
    g.arc(rand() * W, rand() * H, 4 + rand() * 18, 0, Math.PI * 2);
    g.fill();
  }

  for (let i = 0; i < 70; i++) {
    let x = rand() * W;
    let y = rand() * 18;
    const len = 30 + rand() * 120;
    g.strokeStyle = `rgba(178,52,48,${0.12 + rand() * 0.3})`;
    g.lineWidth = 0.6 + rand() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < len; s += 6) {
      x += (rand() - 0.5) * 9;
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
