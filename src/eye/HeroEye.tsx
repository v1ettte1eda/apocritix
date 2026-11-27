import { CANVAS_RESIZE, DECOR_DPR, FX_SAMPLES, KEEP_FRAME } from "./canvasPrefs";
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import EyeModel from "./EyeModel";
import { setCutAmount } from "./geometry";
import { Dust, Finish, HoloPlatform } from "../fx/Holo";

/** Slowly orbiting cutaway eye for the website hero. Not interactive. */
function Orbit() {
  const t = useRef(0);
  useFrame(({ camera }, dt) => {
    t.current += dt * 0.12;
    const a = -0.95 + Math.sin(t.current) * 0.35;
    camera.position.set(Math.sin(a) * 5.6, 1.6 + Math.sin(t.current * 0.7) * 0.25, Math.cos(a) * 5.6);
    camera.lookAt(0, -0.15, 0);
    setCutAmount(1);
  });
  return null;
}

export default function HeroEye({ active = true }: { active?: boolean }) {
  return (
    <Canvas
      className="hero-canvas"
      frameloop={active ? "always" : "never"}
      resize={CANVAS_RESIZE}
      dpr={DECOR_DPR}
      camera={{ fov: 32, near: 0.05, far: 60, position: [-4, 1.6, 4] }}
      gl={{ antialias: false, powerPreference: "high-performance", localClippingEnabled: true, preserveDrawingBuffer: KEEP_FRAME }}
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
      <Finish samples={FX_SAMPLES} />
    </Canvas>
  );
}
