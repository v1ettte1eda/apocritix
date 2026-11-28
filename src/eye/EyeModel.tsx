import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StructureId } from "../data/anatomy";
import { useExplorer } from "../state";
import {
  ANGLE_R,
  ANGLE_Z,
  CHOROID_R,
  CILIARY_R,
  CILIARY_Z,
  CLIP_PLANES,
  CORNEA_CAP_THETA,
  CORNEA_CENTER_Z,
  CORNEA_R,
  CUT_A,
  DISC_DIR,
  DISC_RADIUS,
  DISC_UV,
  FOVEA_DIR,
  FUNDUS_R,
  IRIS_OUTER_R,
  IRIS_Z,
  LENS_HALF_THICKNESS,
  LENS_RADIUS,
  LENS_Z,
  PUPIL_R,
  RETINA_R,
  SCLERA_R,
  SCLERA_THETA_START,
  VITREOUS_R,
  fundusPoint,
  isClipped,
} from "./geometry";
import {
  makeIrisTexture,
  reliefFrom,
  makeMaculaTexture,
  makeNerveEndTexture,
  makeNerveSheathTexture,
  makeRetinaTexture,
  makeScleraTexture,
} from "./textures";
import { drawDisc } from "./fundus";
import { stageForCdr } from "../data/glaucoma";

const HIGHLIGHT = new THREE.Color("#7cc4ff");
const clip = { clippingPlanes: CLIP_PLANES, clipIntersection: true };
// Spheres are built around +Y; this turns their pole to face forward (+Z).
const POLE_FORWARD: [number, number, number] = [Math.PI / 2, 0, 0];

/* ------------------------------------------------------------------ */
/* Interaction wrapper: hover, select, highlight glow                  */
/* ------------------------------------------------------------------ */

function Part({ id, children, pickable = true }: { id: StructureId; children: ReactNode; pickable?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const { selected, hovered, select, hover } = useExplorer();

  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const k =
      selected === id ? 0.16 + 0.08 * Math.sin(clock.elapsedTime * 3) : hovered === id ? 0.12 : 0;
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && "emissive" in m) {
        m.emissive.copy(HIGHLIGHT);
        // Textured decals (optic disc, macula) wash out easily, so they glow less
        m.emissiveIntensity = m.transparent && m.map ? k * 0.3 : k;
      }
    });
  });

  if (!pickable) return <group ref={ref}>{children}</group>;

  const visible = (e: ThreeEvent<PointerEvent | MouseEvent>) => !isClipped(e.point);

  return (
    <group
      ref={ref}
      onPointerMove={(e) => {
        if (!visible(e)) return;
        e.stopPropagation();
        if (hovered !== id) hover(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (hovered === id) hover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        if (!visible(e) || e.delta > 5) return;
        e.stopPropagation();
        select(id);
      }}
    >
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** A square patch that hugs the inner retinal surface, centered on `dir`. */
function useFundusPatch(dir: THREE.Vector3, size: number, r = FUNDUS_R) {
  return useMemo(() => {
    const geo = new THREE.PlaneGeometry(size, size, 32, 32);
    const d = dir.clone().normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const t2 = up.sub(d.clone().multiplyScalar(up.dot(d))).normalize();
    const t1 = new THREE.Vector3().crossVectors(d, t2);
    const pos = geo.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.copy(d)
        .multiplyScalar(r)
        .addScaledVector(t1, pos.getX(i))
        .addScaledVector(t2, pos.getY(i))
        .normalize()
        .multiplyScalar(r);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, [dir, size, r]);
}

type UV = [number, number];

/** Retinal vessel paths on a flat fundus map (u = nasal, v = up), from the optic disc. */
const D: UV = [DISC_UV.u, DISC_UV.v];
const VESSEL_PATHS: { pts: UV[]; w: number }[] = [
  // Superior and inferior temporal arcades curve around the macula
  { pts: [D, [0.26, 0.16], [0.12, 0.27], [-0.08, 0.31], [-0.32, 0.27], [-0.55, 0.17], [-0.74, 0.07]], w: 1 },
  { pts: [D, [0.26, -0.1], [0.12, -0.22], [-0.08, -0.27], [-0.32, -0.24], [-0.55, -0.15], [-0.74, -0.06]], w: 1 },
  // Nasal branches
  { pts: [D, [0.4, 0.18], [0.55, 0.32], [0.7, 0.46]], w: 0.85 },
  { pts: [D, [0.42, -0.12], [0.58, -0.27], [0.72, -0.41]], w: 0.85 },
  { pts: [D, [0.48, 0.04], [0.66, 0.06], [0.84, 0.1]], w: 0.6 },
  // Small branches toward the macula
  { pts: [[0.12, 0.27], [0.04, 0.16], [-0.03, 0.09]], w: 0.45 },
  { pts: [[0.12, -0.22], [0.04, -0.13], [-0.03, -0.07]], w: 0.45 },
  { pts: [[-0.32, 0.27], [-0.38, 0.45], [-0.46, 0.62]], w: 0.6 },
  { pts: [[-0.32, -0.24], [-0.4, -0.42], [-0.48, -0.6]], w: 0.6 },
  { pts: [[-0.08, 0.31], [-0.14, 0.5], [-0.12, 0.7]], w: 0.5 },
  { pts: [[-0.08, -0.27], [-0.14, -0.46], [-0.12, -0.68]], w: 0.5 },
];

function Vessels() {
  const geos = useMemo(() => {
    const out: { geo: THREE.TubeGeometry; vein: boolean }[] = [];
    // Each vessel is split into three pieces that get thinner as it branches outward.
    const pieces: [number, number, number][] = [
      [0, 0.42, 1],
      [0.38, 0.76, 0.78],
      [0.72, 1, 0.55],
    ];
    for (const path of VESSEL_PATHS) {
      for (const vein of [false, true]) {
        const off = vein ? 0.018 : 0;
        const pts = path.pts.map(([u, v], i) =>
          fundusPoint(u + (i === 0 ? 0 : off * 0.6), v + (i === 0 ? 0 : off), FUNDUS_R - (vein ? 0.005 : 0.004)),
        );
        const curve = new THREE.CatmullRomCurve3(pts);
        const base = (vein ? 0.0085 : 0.006) * (0.55 + 0.45 * path.w);
        for (const [a, b, k] of pieces) {
          const sub = new THREE.CatmullRomCurve3(
            Array.from({ length: 12 }, (_, i) => curve.getPoint(a + ((b - a) * i) / 11)),
          );
          out.push({ geo: new THREE.TubeGeometry(sub, 40, base * k, 8), vein });
        }
      }
    }
    // Two draw calls instead of dozens: one merged mesh for arteries, one for veins
    return {
      arteries: mergeGeometries(out.filter((o) => !o.vein).map((o) => o.geo))!,
      veins: mergeGeometries(out.filter((o) => o.vein).map((o) => o.geo))!,
    };
  }, []);

  return (
    <>
      <mesh geometry={geos.arteries}>
        <meshStandardMaterial color="#c4302b" roughness={0.4} {...clip} />
      </mesh>
      <mesh geometry={geos.veins}>
        <meshStandardMaterial color="#6e1418" roughness={0.4} {...clip} />
      </mesh>
    </>
  );
}

function OpticNerve() {
  const { tube, capPos, capQuat } = useMemo(() => {
    const d = DISC_DIR.clone();
    const nasal = new THREE.Vector3(1, 0, 0);
    const pts = [
      d.clone().multiplyScalar(1.17),
      d.clone().multiplyScalar(1.6),
      d.clone().multiplyScalar(2.05).addScaledVector(nasal, 0.1),
      d.clone().multiplyScalar(2.55).addScaledVector(nasal, 0.3),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const end = curve.getPoint(1);
    const tangent = curve.getTangent(1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    return { tube: new THREE.TubeGeometry(curve, 64, 0.18, 32), capPos: end, capQuat: q };
  }, []);
  const sheath = useMemo(() => makeNerveSheathTexture(), []);
  const nerveEnd = useMemo(() => makeNerveEndTexture(), []);
  return (
    <>
      <mesh geometry={tube}>
        <meshStandardMaterial map={sheath} roughness={0.62} {...clip} />
      </mesh>
      <mesh position={capPos} quaternion={capQuat}>
        <circleGeometry args={[0.18, 48]} />
        <meshStandardMaterial map={nerveEnd} roughness={0.85} {...clip} />
      </mesh>
    </>
  );
}

function Zonules() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const n = 120;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const dz = (i % 2 === 0 ? 1 : -1) * 0.035;
      pts.push(Math.cos(a) * LENS_RADIUS * 0.97, Math.sin(a) * LENS_RADIUS * 0.97, LENS_Z + dz);
      pts.push(Math.cos(a) * (CILIARY_R - 0.06), Math.sin(a) * (CILIARY_R - 0.06), CILIARY_Z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#e8dcc8" transparent opacity={0.55} {...clip} />
    </lineSegments>
  );
}

/** The pupil looks black because the inside of the eye is dark. This thin
 *  shade recreates that from the front and fades out when the cutaway opens. */
function PupilShade() {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  // Set the opacity at draw time: the hero eye and the journey eye share the cut planes,
  // so a value read earlier in the frame can belong to the other canvas.
  const onBefore = useCallback(() => {
    if (mat.current) mat.current.opacity = THREE.MathUtils.clamp(CUT_A.constant / 4, 0, 1) * 0.97;
  }, []);
  return (
    <mesh position={[0, 0, IRIS_Z - 0.012]} raycast={() => null} renderOrder={4.6} onBeforeRender={onBefore}>
      <circleGeometry args={[PUPIL_R + 0.02, 64]} />
      <meshBasicMaterial ref={mat} color="#030406" transparent depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* The eye                                                              */
/* ------------------------------------------------------------------ */

/** Iris as a shallow cone: its inner edge rests forward on the lens. */
function useIrisGeometry() {
  return useMemo(() => {
    const g = new THREE.RingGeometry(PUPIL_R, IRIS_OUTER_R, 160, 12);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i));
      const t = (r - PUPIL_R) / (IRIS_OUTER_R - PUPIL_R);
      pos.setZ(i, 0.035 * (1 - t) * (1 - t) - 0.01 * Math.sin(t * Math.PI));
    }
    g.computeVertexNormals();
    return g;
  }, []);
}

/** Optic disc patch whose cup follows the cup-to-disc ratio in use. */
function useDiscTexture(cdr: number) {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    return c;
  }, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
  useEffect(() => {
    drawDisc(canvas, { stage: stageForCdr(cdr), background: false, fibers: false, vessels: false });
    tex.needsUpdate = true;
  }, [cdr, canvas, tex]);
  return tex;
}

export default function EyeModel() {
  const { cdr } = useExplorer();
  const tex = useMemo(() => {
    const iris = makeIrisTexture(PUPIL_R / IRIS_OUTER_R);
    return {
      iris,
      irisRelief: reliefFrom(iris),
      sclera: makeScleraTexture(),
      retina: makeRetinaTexture(),
      macula: makeMaculaTexture(),
    };
  }, []);
  const discTex = useDiscTexture(cdr);
  const irisGeo = useIrisGeometry();
  const discPatch = useFundusPatch(DISC_DIR, DISC_RADIUS * 4, FUNDUS_R);
  const maculaPatch = useFundusPatch(FOVEA_DIR, 0.62, FUNDUS_R + 0.002);
  const vitreousStart = Math.acos(0.6 / VITREOUS_R);

  return (
    <group>
      {/* Outer coat */}
      <Part id="sclera">
        <mesh rotation={POLE_FORWARD}>
          <sphereGeometry args={[SCLERA_R, 160, 96, 0, Math.PI * 2, SCLERA_THETA_START, Math.PI - SCLERA_THETA_START]} />
          <meshPhysicalMaterial
            map={tex.sclera}
            roughness={0.38}
            clearcoat={0.8}
            clearcoatRoughness={0.18}
            side={THREE.DoubleSide}
            {...clip}
          />
        </mesh>
      </Part>

      <Part id="choroid">
        <mesh rotation={POLE_FORWARD}>
          <sphereGeometry args={[CHOROID_R, 128, 80, 0, Math.PI * 2, 0.68, Math.PI - 0.68]} />
          <meshStandardMaterial color="#4b1a15" roughness={0.9} side={THREE.DoubleSide} {...clip} />
        </mesh>
      </Part>

      <Part id="retina">
        <mesh rotation={POLE_FORWARD}>
          <sphereGeometry args={[RETINA_R, 128, 80, 0, Math.PI * 2, 0.8, Math.PI - 0.8]} />
          <meshStandardMaterial map={tex.retina} roughness={0.7} side={THREE.DoubleSide} {...clip} />
        </mesh>
      </Part>

      <Part id="macula">
        <mesh geometry={maculaPatch}>
          <meshStandardMaterial map={tex.macula} transparent depthWrite={false} roughness={0.7} side={THREE.DoubleSide} {...clip} />
        </mesh>
      </Part>

      <Part id="disc">
        <mesh geometry={discPatch} renderOrder={2}>
          <meshStandardMaterial map={discTex} transparent depthWrite={false} roughness={0.6} side={THREE.DoubleSide} {...clip} />
        </mesh>
      </Part>

      <Part id="vessels">
        <Vessels />
      </Part>

      <Part id="nerve">
        <OpticNerve />
      </Part>

      {/* Front of the eye */}
      <Part id="ciliary">
        <mesh position={[0, 0, CILIARY_Z]} scale={[1, 1, 1.6]}>
          <torusGeometry args={[CILIARY_R, 0.075, 24, 160]} />
          <meshStandardMaterial color="#3d1b13" roughness={0.75} {...clip} />
        </mesh>
        <Zonules />
      </Part>

      <Part id="iris">
        <PupilShade />
        <mesh position={[0, 0, IRIS_Z]} geometry={irisGeo}>
          <meshStandardMaterial map={tex.iris} bumpMap={tex.irisRelief} bumpScale={1.6} roughness={0.5} side={THREE.DoubleSide} {...clip} />
        </mesh>
      </Part>

      <Part id="angle">
        <mesh position={[0, 0, ANGLE_Z]}>
          <torusGeometry args={[ANGLE_R, 0.02, 16, 160]} />
          <meshStandardMaterial color="#1c2540" roughness={0.6} {...clip} />
        </mesh>
      </Part>

      <Part id="lens">
        <mesh position={[0, 0, LENS_Z]} scale={[LENS_RADIUS, LENS_RADIUS, LENS_HALF_THICKNESS]} renderOrder={3}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshPhysicalMaterial
            color="#f1e2bf"
            transparent
            opacity={0.5}
            roughness={0.12}
            clearcoat={1}
            depthWrite={false}
            side={THREE.DoubleSide}
            {...clip}
          />
        </mesh>
      </Part>

      {/* Vitreous is selected from the list only, so it never blocks clicks on the retina. */}
      <Part id="vitreous" pickable={false}>
        <mesh rotation={POLE_FORWARD} renderOrder={4} raycast={() => null}>
          <sphereGeometry args={[VITREOUS_R, 96, 64, 0, Math.PI * 2, vitreousStart, Math.PI - vitreousStart]} />
          <meshPhysicalMaterial
            color="#cfe8f2"
            transparent
            opacity={0.07}
            roughness={0.2}
            depthWrite={false}
            side={THREE.DoubleSide}
            {...clip}
          />
        </mesh>
      </Part>

      <Part id="cornea">
        <mesh position={[0, 0, CORNEA_CENTER_Z]} rotation={POLE_FORWARD} renderOrder={5}>
          <sphereGeometry args={[CORNEA_R, 96, 32, 0, Math.PI * 2, 0, CORNEA_CAP_THETA]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.08}
            roughness={0.02}
            ior={1.376}
            clearcoat={1}
            clearcoatRoughness={0.02}
            envMapIntensity={2.2}
            depthWrite={false}
            {...clip}
          />
        </mesh>
      </Part>
    </group>
  );
}
