import { CANVAS_RESIZE, SHARP_DPR, isTouch } from "./canvasPrefs";
import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CameraControls, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import EyeModel from "./EyeModel";
import { setCutAmount } from "./geometry";
import { LabelOverlay, LabelTracker } from "./Labels";
import { DEFAULT_VIEW, STRUCTURE_BY_ID } from "../data/anatomy";
import { Dust, Finish, HoloPlatform } from "../fx/Holo";
import { useExplorer } from "../state";

const DIST0 = Math.hypot(...DEFAULT_VIEW.position);

/** Drives the camera: fly-in on load, fly to the selected structure, reset, auto-rotate. */
function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const { selected, resetToken, autoRotate, setAutoRotate } = useExplorer();

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.smoothTime = 0.55;
    c.setLookAt(-8, 4, 9.5, 0, 0, 0, false);
    const { position: p, target: t } = DEFAULT_VIEW;
    const id = setTimeout(() => c.setLookAt(...p, ...t, true), 60);
    const stop = () => setAutoRotate(false);
    c.addEventListener("controlstart", stop);
    return () => {
      clearTimeout(id);
      c.removeEventListener("controlstart", stop);
    };
  }, [setAutoRotate]);

  useEffect(() => {
    const c = controls.current;
    if (!c || !selected) return;
    const { position: p, target: t } = STRUCTURE_BY_ID[selected].view;
    c.setLookAt(...p, ...t, true);
  }, [selected]);

  useEffect(() => {
    const c = controls.current;
    if (!c || resetToken === 0) return;
    const { position: p, target: t } = DEFAULT_VIEW;
    c.setLookAt(...p, ...t, true);
  }, [resetToken]);

  const hud = useRef<{ az: HTMLElement | null; el: HTMLElement | null; zm: HTMLElement | null }>({ az: null, el: null, zm: null });
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (autoRotate) c.azimuthAngle += dt * 0.18;
    // Live telemetry for the HUD overlay (written straight to the DOM, no re-render)
    const h = hud.current;
    if (!h.az) {
      h.az = document.getElementById("hud-az");
      h.el = document.getElementById("hud-el");
      h.zm = document.getElementById("hud-zm");
    }
    const deg = (r: number) => ((((r * 180) / Math.PI) % 360) + 360) % 360;
    const az = deg(c.azimuthAngle).toFixed(0).padStart(3, "0") + "°";
    const el = (90 - (c.polarAngle * 180) / Math.PI).toFixed(0) + "°";
    const zm = (DIST0 / c.distance).toFixed(2) + "×";
    if (h.az && h.az.textContent !== az) h.az.textContent = az;
    if (h.el && h.el.textContent !== el) h.el.textContent = el;
    if (h.zm && h.zm.textContent !== zm) h.zm.textContent = zm;
  });

  return <CameraControls ref={controls} minDistance={0.9} maxDistance={9} dollySpeed={0.6} />;
}

/** Animates the cutaway in and out, and lights the inside of the eye when it is open. */
function Cutaway() {
  const { cutaway } = useExplorer();
  const t = useRef(0);
  const inner = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    const goal = cutaway ? 1 : 0;
    t.current += (goal - t.current) * Math.min(1, dt * 4);
    if (Math.abs(goal - t.current) < 0.001) t.current = goal;
    setCutAmount(t.current);
    if (inner.current) inner.current.intensity = 1.6 * t.current;
  });
  return <pointLight ref={inner} position={[-0.3, 0.3, 0.4]} distance={3} decay={1.5} color="#ffe9d6" />;
}

/** Scanner-style frame and live telemetry over the 3D view. */
function Hud() {
  const { selected, cutaway } = useExplorer();
  return (
    <div className="hud" aria-hidden="true">
      <span className="hud__corner hud__corner--tl" />
      <span className="hud__corner hud__corner--tr" />
      <span className="hud__corner hud__corner--bl" />
      <span className="hud__corner hud__corner--br" />
      <span className="hud__scan" />
      <dl className="hud__tele">
        <div>
          <dt>Azimuth</dt>
          <dd id="hud-az">000°</dd>
        </div>
        <div>
          <dt>Elevation</dt>
          <dd id="hud-el">0°</dd>
        </div>
        <div>
          <dt>Zoom</dt>
          <dd id="hud-zm">1.00×</dd>
        </div>
        <div>
          <dt>Mode</dt>
          <dd>{cutaway ? "Cutaway" : "Surface"}</dd>
        </div>
        <div>
          <dt>Target</dt>
          <dd className="hud__target">{selected ? STRUCTURE_BY_ID[selected].name : "None"}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function Viewer() {
  const { select } = useExplorer();
  return (
    <>
    <Canvas
      className="viewer-canvas"
      dpr={isTouch ? [1, SHARP_DPR] : [1, 2]}
      resize={CANVAS_RESIZE}
      camera={{ fov: 32, near: 0.05, far: 60, position: [-6.5, 3.4, 7.5] }}
      gl={{ antialias: true, localClippingEnabled: true }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      onPointerMissed={(e) => {
        if (e.type === "click") select(null);
      }}
    >
      <color attach="background" args={["#05090e"]} />
      <fog attach="fog" args={["#05090e", 9, 18]} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#dfefff", "#2a1a14", 0.45]} />
      <directionalLight position={[3, 4, 5]} intensity={2.1} />
      <directionalLight position={[-4, -1.5, -3]} intensity={0.7} color="#9cc7ff" />
      <directionalLight position={[-2, 3, 2]} intensity={0.6} color="#ffe2c8" />
      {/* Cool rim light from behind, for a holographic edge */}
      <directionalLight position={[0, 2, -6]} intensity={0.7} color="#6fd6ff" />

      {/* Studio reflections built locally (no downloaded HDR files). */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.5} position={[0, 3, 5]} scale={[7, 2.5, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[5, 2, 1]} color="#bcd9ff" />
        <Lightformer form="ring" intensity={1.6} position={[4, 2, 3]} scale={1.4} color="#ffe8d2" />
      </Environment>

      <Suspense fallback={null}>
        <EyeModel />
      </Suspense>
      <HoloPlatform />
      <Dust />
      <Cutaway />
      <LabelTracker />
      <CameraRig />
      <Finish />
    </Canvas>
    <Hud />
    <LabelOverlay />
    </>
  );
}
