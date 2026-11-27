import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { LITE } from "../eye/canvasPrefs";

/**
 * Shared "holographic lab" effects for the 3D views: a glowing scanner
 * platform, drifting particles, and a bloom + vignette finish. Purely
 * visual; none of it represents anatomy.
 */

const CYAN = new THREE.Color("#5fd8ff");

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(95,216,255,0.55)");
  grad.addColorStop(0.35, "rgba(95,216,255,0.16)");
  grad.addColorStop(1, "rgba(95,216,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Concentric rings, tick marks and a rotating sweep under the model. */
export function HoloPlatform({ y = -1.75, radius = 2.2 }: { y?: number; radius?: number }) {
  const spin = useRef<THREE.Group>(null);
  const sweep = useRef<THREE.Mesh>(null);
  const { rings, ticks, glow } = useMemo(() => {
    const rings: THREE.BufferGeometry[] = [];
    for (const f of [0.38, 0.62, 0.8, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius * f, 0, Math.sin(a) * radius * f));
      }
      rings.push(new THREE.BufferGeometry().setFromPoints(pts));
    }
    const tp: number[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const inner = i % 6 === 0 ? 0.9 : 0.95;
      tp.push(Math.cos(a) * radius * inner, 0, Math.sin(a) * radius * inner, Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }
    const ticks = new THREE.BufferGeometry();
    ticks.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
    return { rings, ticks, glow: glowTexture() };
  }, [radius]);

  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.06;
    if (sweep.current) sweep.current.rotation.z -= dt * 0.9;
  });

  return (
    <group position={[0, y, 0]} raycast={() => null}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[radius * 2.6, radius * 2.6]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <group ref={spin}>
        {rings.map((g, i) => (
          <lineLoop key={i} geometry={g} raycast={() => null}>
            <lineBasicMaterial color={CYAN} transparent opacity={i === 3 ? 0.55 : 0.22} toneMapped={false} />
          </lineLoop>
        ))}
        <lineSegments geometry={ticks} raycast={() => null}>
          <lineBasicMaterial color={CYAN} transparent opacity={0.45} toneMapped={false} />
        </lineSegments>
      </group>
      <mesh ref={sweep} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[radius * 0.4, radius, 64, 1, 0, Math.PI / 7]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Dust({ scale = 7, count = 70 }: { scale?: number; count?: number }) {
  return <Sparkles count={LITE ? Math.round(count * 0.35) : count} scale={[scale, scale * 0.6, scale]} size={2.2} speed={0.25} opacity={0.55} color="#8fe3ff" noise={0.6} />;
}

/** Cinematic finish: soft glow on bright highlights, darkened edges. */
export function Finish({ bloom = 0.65, samples = 4 }: { bloom?: number; samples?: number }) {
  // the glow pass is the heaviest GPU work; phones keep the plain (already tone-mapped) render
  if (LITE) return null;
  return (
    <EffectComposer multisampling={samples}>
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={0.86} luminanceSmoothing={0.12} />
      <Vignette offset={0.28} darkness={0.62} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
