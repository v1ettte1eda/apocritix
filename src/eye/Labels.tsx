import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { STRUCTURES, type StructureId } from "../data/anatomy";
import { useExplorer } from "../state";
import { ANCHORS, SCLERA_R, isClipped } from "./geometry";

/**
 * Collision-free anatomy labels.
 *
 * The DOM overlay renders a button and a leader line per visible label.
 * Every frame, LabelTracker (inside the canvas) projects each anchor to
 * the screen, places its label beside it on the outer side of the eye,
 * and searches up and down for the nearest slot that doesn't overlap any
 * label already placed. Labels whose anchor is hidden behind the eye are
 * dimmed. Positions ease toward their targets so labels glide.
 */

interface Entry {
  el: HTMLButtonElement;
  line: SVGLineElement;
  dot: SVGCircleElement;
  x: number;
  y: number;
  init: boolean;
}

const registry = new Map<StructureId, Entry>();
const pending = new Map<StructureId, Partial<Entry>>();

function register(id: StructureId, part: Partial<Entry>) {
  const existing = registry.get(id);
  if (existing) {
    Object.assign(existing, part);
    return;
  }
  const cur = { ...(pending.get(id) ?? {}), ...part };
  if (cur.el && cur.line && cur.dot) {
    registry.set(id, { el: cur.el, line: cur.line, dot: cur.dot, x: 0, y: 0, init: false });
    pending.delete(id);
  } else {
    pending.set(id, cur);
  }
}
function unregister(id: StructureId) {
  registry.delete(id);
  pending.delete(id);
}

type Kind = "el" | "line" | "dot";
const refCache = new Map<string, (node: Element | null) => void>();
/** Stable ref callbacks, so React doesn't detach and re-attach labels on every render. */
function refFor(id: StructureId, kind: Kind) {
  const key = id + kind;
  let fn = refCache.get(key);
  if (!fn) {
    fn = (node: Element | null) => (node ? register(id, { [kind]: node } as Partial<Entry>) : unregister(id));
    refCache.set(key, fn);
  }
  return fn;
}

const LABEL_H = 26;
const GAP = 6;
const SAFE_TOP = 92;
const SAFE_BOTTOM = 96;

const v = new THREE.Vector3();
const cRight = new THREE.Vector3();
const ray = new THREE.Ray();
const sphere = new THREE.Sphere(new THREE.Vector3(), SCLERA_R * 0.995);
const hit = new THREE.Vector3();

export function LabelTracker() {
  const { camera, size } = useThree();
  const anchors = useRef(Object.fromEntries(STRUCTURES.map((s) => [s.id, new THREE.Vector3(...ANCHORS[s.id])])));

  useFrame((_, dt) => {
    if (registry.size === 0) return;
    const ease = 1 - Math.exp(-dt * 14); // frame-rate independent glide
    const W = size.width;
    const H = size.height;
    const toScreen = (p: THREE.Vector3) => {
      v.copy(p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, behind: v.z > 1 };
    };
    const center = toScreen(new THREE.Vector3());
    cRight.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(SCLERA_R);
    const edge = toScreen(cRight);
    const eyeR = Math.hypot(edge.x - center.x, edge.y - center.y);

    type Item = { id: StructureId; e: Entry; ax: number; ay: number; w: number; right: boolean; occluded: boolean };
    const items: Item[] = [];
    registry.forEach((e, id) => {
      const a = anchors.current[id];
      const s = toScreen(a);
      if (s.behind) {
        e.el.style.opacity = "0";
        e.line.style.opacity = "0";
        e.dot.style.opacity = "0";
        return;
      }
      // Is the anchor behind the eye's outer surface (and not exposed by the cutaway)?
      ray.origin.copy(camera.position);
      ray.direction.copy(a).sub(camera.position).normalize();
      let occluded = false;
      if (camera.position.length() > SCLERA_R && ray.intersectSphere(sphere, hit)) {
        const dHit = hit.distanceTo(camera.position);
        const dA = a.distanceTo(camera.position);
        occluded = dHit < dA - 0.03 && !isClipped(hit);
      }
      items.push({ id, e, ax: s.x, ay: s.y, w: e.el.offsetWidth || 120, right: s.x >= center.x, occluded });
    });

    // Two columns, one each side of the eye. Within a column, labels keep the
    // order of their anchors and are spaced so they can never overlap.
    const pitch = LABEL_H + GAP;
    const minY = SAFE_TOP;
    const maxY = H - SAFE_BOTTOM - LABEL_H;
    const targets = new Map<StructureId, { x: number; y: number }>();
    for (const right of [false, true]) {
      const col = items.filter((it) => it.right === right).sort((p, q) => p.ay - q.ay);
      const ys = col.map((it) => Math.min(Math.max(minY, it.ay - LABEL_H / 2), maxY));
      for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + pitch);
      for (let i = ys.length - 1; i >= 0; i--) {
        const limit = i === ys.length - 1 ? maxY : ys[i + 1] - pitch;
        ys[i] = Math.min(ys[i], limit);
      }
      col.forEach((it, i) => {
        let x = right ? center.x + eyeR + 28 : center.x - eyeR - 28 - it.w;
        // never place a label on the wrong side of its own anchor
        x = right ? Math.max(x, it.ax + 24) : Math.min(x, it.ax - 24 - it.w);
        x = Math.min(Math.max(10, x), W - it.w - 10);
        targets.set(it.id, { x, y: ys[i] });
      });
    }

    for (const it of items) {
      const { x, y } = targets.get(it.id)!;
      const e = it.e;
      if (!e.init) {
        e.x = x;
        e.y = y;
        e.init = true;
      } else {
        e.x += (x - e.x) * ease;
        e.y += (y - e.y) * ease;
      }
      const alpha = it.occluded ? "0.35" : "1";
      e.el.style.opacity = alpha;
      e.el.style.transform = `translate3d(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px, 0)`;
      const lx = it.right ? e.x : e.x + it.w;
      e.line.setAttribute("x1", it.ax.toFixed(1));
      e.line.setAttribute("y1", it.ay.toFixed(1));
      e.line.setAttribute("x2", lx.toFixed(1));
      e.line.setAttribute("y2", (e.y + LABEL_H / 2).toFixed(1));
      e.line.style.opacity = alpha;
      e.dot.setAttribute("cx", it.ax.toFixed(1));
      e.dot.setAttribute("cy", it.ay.toFixed(1));
      e.dot.style.opacity = alpha;
    }
  });
  return null;
}

export function LabelOverlay() {
  const { labels, selected, hovered, select } = useExplorer();
  const visible = STRUCTURES.filter((s) => labels || selected === s.id || hovered === s.id);
  return (
    <div className="labels" aria-hidden={visible.length === 0}>
      <svg className="labels__lines">
        {visible.map((s) => (
          <g key={s.id} className={selected === s.id ? "leader leader--on" : "leader"}>
            <line ref={refFor(s.id, "line")} />
            <circle r={3.5} ref={refFor(s.id, "dot")} />
          </g>
        ))}
      </svg>
      {visible.map((s) => (
        <button
          key={s.id}
          type="button"
          data-label={s.id}
          className={`pin${selected === s.id ? " pin--on" : ""}`}
          ref={refFor(s.id, "el")}
          onClick={() => select(s.id)}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}
