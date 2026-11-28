import { CANVAS_RESIZE, FX_SAMPLES, GL_ANTIALIAS, KEEP_FRAME, frameloopFor } from "./canvasPrefs";
import FpsCap from "./FpsCap";
import { useAutoQuality } from "./AutoQuality";
import { useMemo, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import EyeModel from "./EyeModel";
import { DISC_UV, fundusPoint, setCutAmount } from "./geometry";
import { Dust, Finish, HoloPlatform } from "../fx/Holo";
import { ExplorerContext, useExplorer } from "../state";

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Scroll-driven camera: outside the eye → through the cutaway → onto the optic disc. */
function Rig({ progress }: { progress: MutableRefObject<number> }) {
  const { path, targets } = useMemo(() => {
    const disc = fundusPoint(DISC_UV.u, DISC_UV.v);
    const toward = disc.clone().multiplyScalar(-1).normalize();
    const close = disc.clone().add(toward.clone().multiplyScalar(0.8)).add(new THREE.Vector3(-0.06, 0.05, 0));
    const path = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.2, 0.5, 5.4),
        new THREE.Vector3(-2.4, 1.9, 4.2),
        new THREE.Vector3(-3.0, 2.2, 1.8),
        new THREE.Vector3(-1.4, 1.1, 0.9),
        new THREE.Vector3(-0.45, 0.45, 0.35),
        close,
      ],
      false,
      "centripetal",
    );
    return { path, targets: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -0.2), disc] };
  }, []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const eased = useMemo(() => ({ p: 0 }), []);

  useFrame(({ camera, scene, size }, dt) => {
    // on wide screens, frame the eye to the right of the captions
    const cam = camera as THREE.PerspectiveCamera;
    if (size.width > 960) {
      if (!cam.view || Math.abs(cam.view.offsetX + size.width * 0.17) > 1 || cam.view.fullWidth !== size.width) {
        cam.setViewOffset(size.width, size.height, -size.width * 0.17, 0, size.width, size.height);
      }
    } else if (cam.view?.enabled) {
      cam.clearViewOffset();
    }
    // glide toward the chosen chapter instead of jumping
    eased.p += (progress.current - eased.p) * Math.min(1, dt * 2.2);
    const p = eased.p;
    setCutAmount(smooth(0.12, 0.34, p));
    camera.position.copy(path.getPointAt(THREE.MathUtils.clamp(p * 1.05, 0, 1)));
    const a = smooth(0.15, 0.45, p);
    const b = smooth(0.5, 0.85, p);
    look.copy(targets[0]).lerp(targets[1], a).lerp(targets[2], b);
    camera.lookAt(look);
    const lamp = scene.getObjectByName("journey-lamp");
    if (lamp) {
      lamp.position.copy(camera.position);
      (lamp as THREE.PointLight).intensity = 2.2 * (1 - 0.65 * b);
    }
  });
  return null;
}

export default function JourneyEye({ progress, cdr, active = true }: { progress: MutableRefObject<number>; cdr: number; active?: boolean }) {
  const q = useAutoQuality();
  const parent = useExplorer();
  const ctx = useMemo(() => ({ ...parent, selected: null, hovered: null, cdr }), [parent, cdr]);
  return (
    <Canvas
      className="journey__canvas"
      // off screen: "demand" draws the first frame (compiling shaders up front) and then rests
      frameloop={active ? frameloopFor(true) : "demand"}
      resize={CANVAS_RESIZE}
      dpr={q.dpr}
      camera={{ fov: 34, near: 0.02, far: 60, position: [1.2, 0.5, 5.4] }}
      gl={{ antialias: GL_ANTIALIAS, powerPreference: "high-performance", localClippingEnabled: true, preserveDrawingBuffer: KEEP_FRAME }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      style={{ pointerEvents: "none" }}
    >
      <color attach="background" args={["#04070c"]} />
      <fog attach="fog" args={["#04070c", 9, 18]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <directionalLight position={[-4, -1.5, -3]} intensity={0.6} color="#9cc7ff" />
      <directionalLight position={[0, 2, -6]} intensity={0.8} color="#6fd6ff" />
      <pointLight name="journey-lamp" distance={2.6} decay={1.4} intensity={2.2} color="#fff1e0" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.4} position={[0, 3, 5]} scale={[7, 2.5, 1]} />
        <Lightformer form="ring" intensity={1.4} position={[4, 2, 3]} scale={1.4} color="#ffe8d2" />
      </Environment>
      <ExplorerContext.Provider value={ctx}>
        <EyeModel />
      </ExplorerContext.Provider>
      <HoloPlatform />
      <Dust />
      <Rig progress={progress} />
      {q.fx && <Finish samples={FX_SAMPLES} />}
      {q.monitor}
      <FpsCap active={active} />
    </Canvas>
  );
}
