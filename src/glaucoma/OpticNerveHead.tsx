import { CANVAS_RESIZE, SHARP_DPR, isTouch } from "../eye/canvasPrefs";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CameraControls, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { discHeight, drawDisc } from "../eye/fundus";
import { Dust, Finish, HoloPlatform } from "../fx/Holo";

/**
 * 3D close-up of the optic nerve head (about 4 disc-widths across).
 * Surface height and color both come from the same illustrative stage, so
 * the cup you see deepen is the same cup drawn on the 2D disc views.
 */

const SIZE = 4.2; // scene units; disc radius = 1
const SEG = 180;
const HALF = SIZE / 2;
const CUT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
const NO_CLIP: THREE.Plane[] = [];

function Surface({ stage, section }: { stage: number; section: boolean }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG), []);
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    return c;
  }, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);

  useEffect(() => {
    // Surface shape
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // texture spans 4 disc radii from center to edge → map plane units to disc radii
      const x = (pos.getX(i) / HALF) * 2;
      const y = (pos.getY(i) / HALF) * 2;
      pos.setZ(i, discHeight(x, y, stage) * 0.55);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Surface color, faded to transparent at the edge
    drawDisc(canvas, { stage, background: true, fibers: true, vessels: true });
    const g = canvas.getContext("2d")!;
    g.save();
    g.globalCompositeOperation = "destination-in";
    const fade = g.createRadialGradient(512, 512, 330, 512, 512, 505);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 1024, 1024);
    g.restore();
    tex.needsUpdate = true;
  }, [stage, geo, canvas, tex]);

  const planes = section ? [CUT] : NO_CLIP;

  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial map={tex} transparent roughness={0.55} side={THREE.DoubleSide} clippingPlanes={planes} />
      </mesh>
      {section && <SectionWall stage={stage} />}
    </group>
  );
}

/** Tissue slab revealed by the cross-section: nerve fiber layer, retina, and lamina below the surface. */
function SectionWall({ stage }: { stage: number }) {
  const geo = useMemo(() => {
    const n = 220;
    const verts: number[] = [];
    const colors: number[] = [];
    const idx: number[] = [];
    const layers = [
      { d: 0, c: new THREE.Color("#e6a07c") },
      { d: 0.05, c: new THREE.Color("#d9826a") },
      { d: 0.14, c: new THREE.Color("#8a3a2c") },
      { d: 0.24, c: new THREE.Color("#4a1a15") },
      { d: 0.5, c: new THREE.Color("#e3d2b4") },
    ];
    for (let i = 0; i <= n; i++) {
      const yl = -HALF + (i / n) * SIZE;
      const yd = (yl / HALF) * 2;
      const top = discHeight(0, yd, stage) * 0.55;
      for (const L of layers) {
        verts.push(0.001, yl, top - L.d);
        colors.push(L.c.r, L.c.g, L.c.b);
      }
    }
    const per = layers.length;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < per - 1; k++) {
        const a = i * per + k;
        const b = (i + 1) * per + k;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [stage]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Rig({ playing }: { playing: boolean }) {
  const ref = useRef<CameraControls>(null);
  const idle = useRef(true);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.smoothTime = 0.8;
    c.setLookAt(0, 6.5, 5.5, 0, -0.15, 0, false);
    const id = setTimeout(() => c.setLookAt(0.8, 4.0, 4.4, 0, -0.25, 0, true), 50);
    const stop = () => (idle.current = false);
    c.addEventListener("controlstart", stop);
    return () => {
      clearTimeout(id);
      c.removeEventListener("controlstart", stop);
    };
  }, []);
  useFrame((_, dt) => {
    if (ref.current && idle.current && playing) ref.current.azimuthAngle += dt * 0.08;
  });
  return <CameraControls ref={ref} minDistance={2} maxDistance={8} maxPolarAngle={Math.PI * 0.46} />;
}

export default function OpticNerveHead({ stage, section, playing }: { stage: number; section: boolean; playing: boolean }) {
  return (
    <Canvas
      className="onh-canvas"
      dpr={isTouch ? [1, SHARP_DPR] : [1, 2]}
      resize={CANVAS_RESIZE}
      camera={{ fov: 32, position: [0, 6.5, 5.5] }}
      gl={{ antialias: true, localClippingEnabled: true }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
    >
      <color attach="background" args={["#05090e"]} />
      <fog attach="fog" args={["#05090e", 7, 14]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[2, 5, 3]} intensity={2.2} />
      <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#9cc7ff" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={1.6} position={[0, 4, 3]} scale={[6, 2, 1]} />
      </Environment>
      <directionalLight position={[0, 1.5, -5]} intensity={1.2} color="#6fd6ff" />
      <Surface stage={stage} section={section} />
      <HoloPlatform y={-0.95} radius={2.6} />
      <Dust scale={6} count={50} />
      <Rig playing={playing} />
      <Finish bloom={0.45} />
    </Canvas>
  );
}
