import { CANVAS_RESIZE, FX_SAMPLES, GL_ANTIALIAS, KEEP_FRAME, frameloopFor } from "./canvasPrefs";
import FpsCap from "./FpsCap";
import { useAutoQuality } from "./AutoQuality";
import { heroScroll } from "../screens/useMotion";
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import EyeModel from "./EyeModel";
import { setCutAmount } from "./geometry";
import { Dust, Finish, HoloPlatform } from "../fx/Holo";

// Pointer position across the window, -1…1 (desktop only; touch screens keep the slow orbit).
const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
}

/**
 * Drag-to-spin: grab the eye and throw it. While dragged it follows the pointer; when let
 * go it keeps turning with the speed it was thrown at and eases to a stop.
 */
export const spin = { angle: 0, vel: 0, dragging: false };

/** Slowly orbiting cutaway eye for the website hero; it leans gently toward the mouse. */
function Orbit() {
  const t = useRef(0);
  const p = useRef({ x: 0, y: 0 });
  useFrame(({ camera, size }, dt) => {
    // keep the whole eye in frame on narrow (phone) canvases: back the camera off as the
    // canvas gets taller than it is wide
    const aspect = size.width / Math.max(1, size.height);
    // scrolling down the page turns the eye and draws it a little closer
    const sp = heroScroll.p;
    const dist = 5.6 * Math.max(1, 1.3 / aspect) * (1 - sp * 0.22);
    t.current += dt * 0.12;
    if (!spin.dragging) {
      spin.angle += spin.vel * dt;
      spin.vel *= Math.exp(-dt * 1.4);
    }
    // ease toward the pointer so the motion feels weighty, never twitchy
    const k = Math.min(1, dt * 2.5);
    p.current.x += (pointer.x - p.current.x) * k;
    p.current.y += (pointer.y - p.current.y) * k;
    const a = -0.95 + Math.sin(t.current) * 0.35 + p.current.x * 0.28 + spin.angle + sp * 1.1;
    const h = 1.6 + Math.sin(t.current * 0.7) * 0.25 - p.current.y * 0.55;
    camera.position.set(Math.sin(a) * dist, h * (dist / 5.6), Math.cos(a) * dist);
    camera.lookAt(0, -0.15, 0);
    setCutAmount(1);
  });
  return null;
}

export default function HeroEye({ active = true, idle = false }: { active?: boolean; idle?: boolean }) {
  const q = useAutoQuality();
  return (
    <Canvas
      className="hero-canvas"
      frameloop={frameloopFor(active, idle)}
      resize={CANVAS_RESIZE}
      dpr={q.dpr}
      camera={{ fov: 32, near: 0.05, far: 60, position: [-4, 1.6, 4] }}
      gl={{ antialias: GL_ANTIALIAS, powerPreference: "high-performance", localClippingEnabled: true, preserveDrawingBuffer: KEEP_FRAME }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      // decorative: pointer events off so the page scrolls normally
      style={{ pointerEvents: "none" }}
    >
      <color attach="background" args={["#04070c"]} />
      <fog attach="fog" args={["#04070c", 8, 16]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <directionalLight position={[-4, -1.5, -3]} intensity={0.6} color="#9cc7ff" />
      <directionalLight position={[0, 2, -6]} intensity={0.8} color="#6fd6ff" />
      <pointLight position={[-0.3, 0.3, 0.4]} distance={3} decay={1.5} intensity={1.6} color="#ffe9d6" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.4} position={[0, 3, 5]} scale={[7, 2.5, 1]} />
        <Lightformer form="ring" intensity={1.4} position={[4, 2, 3]} scale={1.4} color="#ffe8d2" />
      </Environment>
      <EyeModel />
      <HoloPlatform />
      <Dust />
      <Orbit />
      {q.fx && <Finish samples={FX_SAMPLES} />}
      {q.monitor}
      <FpsCap active={active} idle={idle} />
    </Canvas>
  );
}
