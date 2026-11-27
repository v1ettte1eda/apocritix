import { drawDisc } from "./fundus";
import { stageForCdr } from "../data/glaucoma";

/**
 * Paints a SYNTHETIC wide-field fundus photo of a right eye (disc on the
 * right, macula in the middle), like a retinal camera image. Used for the
 * demo's sample "upload", the fictional earlier visits and the eye–body
 * illustrations. Every image carries a burned-in "synthetic" watermark so it
 * can never be mistaken for real scan data.
 *
 * Optional signs are drawn as textbook illustrations of what an eye exam
 * can show. Their placement and amounts are illustrative only.
 */
export interface FundusSigns {
  microaneurysms?: number; // 0–1 diabetes: tiny red dots
  hemorrhages?: number; // 0–1 diabetes / hypertension: blot and flame bleeds
  exudates?: number; // 0–1 diabetes: yellow lipid deposits
  cottonWool?: number; // 0–1 diabetes / hypertension: fluffy white spots
  narrowing?: number; // 0–1 hypertension: thinner arteries
  nicking?: number; // 0–1 hypertension: veins pinched where arteries cross
  swelling?: number; // 0–1 neurological: swollen disc with blurred margins
  pallor?: number; // 0–1 neurological: pale disc
}

export interface FundusPhotoOptions {
  cdr: number;
  signs?: FundusSigns;
  watermark?: string | false;
  seed?: number;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type P = [number, number];

/** Quadratic bezier point. */
function qp(a: P, c: P, b: P, t: number): P {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

export function drawFundusPhoto(cv: HTMLCanvasElement, opts: FundusPhotoOptions) {
  const W = cv.width;
  const H = cv.height;
  const g = cv.getContext("2d")!;
  const sg = opts.signs ?? {};
  const rand = rng(opts.seed ?? 11);
  const cx = W / 2;
  const cy = H / 2;
  const AR = Math.min(W, H) * 0.47; // camera aperture radius
  const disc: P = [cx + AR * 0.5, cy - AR * 0.03];
  const DR = AR * 0.13; // disc radius
  const mac: P = [cx - AR * 0.08, cy + AR * 0.02];

  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.arc(cx, cy, AR, 0, Math.PI * 2);
  g.clip();

  // Background retina with camera vignette
  const bg = g.createRadialGradient(cx + AR * 0.1, cy, AR * 0.1, cx, cy, AR);
  bg.addColorStop(0, "#d0663f");
  bg.addColorStop(0.55, "#b9492c");
  bg.addColorStop(0.9, "#7d2618");
  bg.addColorStop(1, "#3a0e08");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // choroidal mottling
  for (let i = 0; i < 1600; i++) {
    const r = AR * (0.004 + rand() * 0.02);
    g.fillStyle = rand() > 0.5 ? `rgba(120,30,18,${rand() * 0.09})` : `rgba(236,140,96,${rand() * 0.07})`;
    g.beginPath();
    g.arc(cx + (rand() * 2 - 1) * AR, cy + (rand() * 2 - 1) * AR, r, 0, Math.PI * 2);
    g.fill();
  }
  // macula and fovea
  const m = g.createRadialGradient(mac[0], mac[1], 0, mac[0], mac[1], AR * 0.2);
  m.addColorStop(0, "rgba(70,18,10,0.55)");
  m.addColorStop(0.35, "rgba(95,26,14,0.3)");
  m.addColorStop(1, "rgba(95,26,14,0)");
  g.fillStyle = m;
  g.beginPath();
  g.arc(mac[0], mac[1], AR * 0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,220,170,0.5)";
  g.beginPath();
  g.arc(mac[0], mac[1], AR * 0.008, 0, Math.PI * 2);
  g.fill();

  // Optic disc, reusing the clinical disc painter (cup grows with cdr)
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = Math.round(DR * 4);
  drawDisc(tmp, { stage: stageForCdr(opts.cdr), background: false, fibers: true, vessels: false });
  const swell = sg.swelling ?? 0;
  g.save();
  if (swell > 0) g.filter = `blur(${(DR * 0.12 * swell).toFixed(1)}px)`;
  const scale = 1 + 0.25 * swell;
  g.drawImage(tmp, disc[0] - DR * 2 * scale, disc[1] - DR * 2 * scale, DR * 4 * scale, DR * 4 * scale);
  g.restore();
  if (swell > 0) {
    // hyperemic, raised disc with a blurred halo
    const h = g.createRadialGradient(disc[0], disc[1], DR * 0.6, disc[0], disc[1], DR * (1.6 + 0.4 * swell));
    h.addColorStop(0, `rgba(232,120,90,${0.55 * swell})`);
    h.addColorStop(1, "rgba(232,120,90,0)");
    g.fillStyle = h;
    g.beginPath();
    g.arc(disc[0], disc[1], DR * 2.1, 0, Math.PI * 2);
    g.fill();
  }
  if ((sg.pallor ?? 0) > 0) {
    g.fillStyle = `rgba(250,242,226,${0.55 * sg.pallor!})`;
    g.beginPath();
    g.ellipse(disc[0], disc[1], DR * 0.9, DR, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Vessel arcades. Arteries: lighter and thinner. Veins: darker and wider.
  const narrow = 1 - 0.45 * (sg.narrowing ?? 0);
  const vesselPaths: { a: P; c: P; b: P; vein: boolean; w: number }[] = [];
  const arc = (dy: number, vein: boolean, reach: number, w: number) => {
    const a: P = [disc[0] - DR * 0.1 + (vein ? DR * 0.12 : 0), disc[1] + dy * DR * 0.6];
    const c: P = [disc[0] - AR * 0.25, disc[1] + dy * AR * (0.55 + (vein ? 0.04 : 0))];
    const b: P = [mac[0] - AR * reach, mac[1] + dy * AR * (0.32 + (vein ? 0.05 : 0))];
    vesselPaths.push({ a, c, b, vein, w });
  };
  arc(-1, false, 0.62, 0.028 * narrow);
  arc(-1, true, 0.6, 0.04);
  arc(1, false, 0.62, 0.028 * narrow);
  arc(1, true, 0.6, 0.04);
  // nasal branches
  for (const [dx, dy, vein] of [
    [0.4, -0.55, false],
    [0.42, -0.45, true],
    [0.4, 0.55, false],
    [0.42, 0.48, true],
  ] as [number, number, boolean][]) {
    const a: P = [disc[0] + DR * 0.1, disc[1] + Math.sign(dy) * DR * 0.5];
    vesselPaths.push({ a, c: [disc[0] + AR * dx * 0.5, disc[1] + AR * dy * 0.4], b: [disc[0] + AR * dx, disc[1] + AR * dy], vein, w: vein ? 0.026 : 0.018 * narrow });
  }
  // small macular branches
  for (const dy of [-1, 1]) {
    vesselPaths.push({
      a: [disc[0] - DR, disc[1] + dy * DR * 0.3],
      c: [mac[0] + AR * 0.2, mac[1] + dy * AR * 0.12],
      b: [mac[0] + AR * 0.05, mac[1] + dy * AR * 0.07],
      vein: dy > 0,
      w: 0.012,
    });
  }
  g.lineCap = "round";
  for (const v of [...vesselPaths].sort((p, q) => Number(q.vein) - Number(p.vein))) {
    g.strokeStyle = v.vein ? "#5e1012" : "#b42d24";
    g.lineWidth = v.w * AR * 0.5;
    g.beginPath();
    g.moveTo(v.a[0], v.a[1]);
    g.quadraticCurveTo(v.c[0], v.c[1], v.b[0], v.b[1]);
    g.stroke();
    // light reflex down the middle
    g.strokeStyle = v.vein ? "rgba(255,170,150,0.15)" : "rgba(255,200,170,0.35)";
    g.lineWidth = v.w * AR * 0.12;
    g.stroke();
  }
  // AV nicking: veins look pinched where arteries cross them
  const nick = sg.nicking ?? 0;
  if (nick > 0) {
    for (const v of vesselPaths.filter((p) => p.vein && p.w > 0.03)) {
      for (const t of [0.42, 0.7]) {
        const [x, y] = qp(v.a, v.c, v.b, t);
        g.fillStyle = `rgba(190,75,48,${0.9 * nick})`;
        g.beginPath();
        g.ellipse(x, y, AR * 0.012, AR * 0.024 * nick, Math.PI / 5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#b42d24";
        g.lineWidth = 0.02 * AR * 0.5 * narrow;
        g.beginPath();
        g.moveTo(x - AR * 0.03, y - AR * 0.035);
        g.lineTo(x + AR * 0.03, y + AR * 0.035);
        g.stroke();
      }
    }
  }

  // Lesions, scattered mostly around the macula and arcades
  const spot = (spread: number) => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * AR * spread;
    return [mac[0] + Math.cos(a) * d, mac[1] + Math.sin(a) * d * 0.85] as P;
  };
  const ma = sg.microaneurysms ?? 0;
  for (let i = 0; i < Math.round(40 * ma); i++) {
    const [x, y] = spot(0.55);
    g.fillStyle = "rgba(120,10,12,0.95)";
    g.beginPath();
    g.arc(x, y, AR * 0.006, 0, Math.PI * 2);
    g.fill();
  }
  const hem = sg.hemorrhages ?? 0;
  for (let i = 0; i < Math.round(14 * hem); i++) {
    const [x, y] = spot(0.6);
    g.fillStyle = "rgba(105,8,10,0.85)";
    g.beginPath();
    if (i % 2) g.ellipse(x, y, AR * 0.03, AR * 0.009, rand() * Math.PI, 0, Math.PI * 2);
    // flame
    else g.arc(x, y, AR * (0.012 + rand() * 0.01), 0, Math.PI * 2); // blot
    g.fill();
  }
  const ex = sg.exudates ?? 0;
  for (let i = 0; i < Math.round(30 * ex); i++) {
    const a = rand() * Math.PI * 2;
    const d = AR * (0.1 + rand() * 0.12);
    g.fillStyle = `rgba(250,226,140,${0.7 + rand() * 0.3})`;
    g.beginPath();
    g.arc(mac[0] + Math.cos(a) * d, mac[1] + Math.sin(a) * d, AR * (0.005 + rand() * 0.008), 0, Math.PI * 2);
    g.fill();
  }
  const cw = sg.cottonWool ?? 0;
  for (let i = 0; i < Math.round(6 * cw); i++) {
    const v = vesselPaths[i % 4];
    const [x, y] = qp(v.a, v.c, v.b, 0.3 + rand() * 0.4);
    const r = AR * (0.025 + rand() * 0.015);
    const cwg = g.createRadialGradient(x, y + r * 0.6, 0, x, y + r * 0.6, r);
    cwg.addColorStop(0, "rgba(255,248,236,0.9)");
    cwg.addColorStop(1, "rgba(255,248,236,0)");
    g.fillStyle = cwg;
    g.beginPath();
    g.arc(x, y + r * 0.6, r, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  // Aperture edge
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, AR, 0, Math.PI * 2);
  g.stroke();

  // Labels burned into the image
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.font = `600 ${Math.round(H * 0.035)}px ui-monospace, monospace`;
  g.fillText("OD", W * 0.04, H * 0.07);
  if (opts.watermark !== false) {
    const wm = opts.watermark ?? "SYNTHETIC SAMPLE · NOT A REAL SCAN";
    g.font = `600 ${Math.round(H * 0.026)}px ui-monospace, monospace`;
    g.fillStyle = "rgba(255,214,120,0.9)";
    g.textAlign = "center";
    g.fillText(wm, W / 2, H * 0.975);
    g.textAlign = "start";
  }
}

/** A synthetic fundus photo as a JPEG data URL. */
export function syntheticFundus(opts: FundusPhotoOptions, w = 960, h = 720) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  drawFundusPhoto(c, opts);
  return c.toDataURL("image/jpeg", 0.86);
}

/** Downscales an uploaded image to at most `max` px on its long side. */
export function resizeImage(file: File, max = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file (JPEG or PNG)."));
    if (file.size > 25 * 1024 * 1024) return reject(new Error("That image is larger than 25 MB."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be read as an image."));
    };
    img.src = url;
  });
}
