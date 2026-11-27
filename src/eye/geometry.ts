import * as THREE from "three";

/**
 * Reference geometry for a generic adult RIGHT eye (OD).
 *
 * Scene units: 1 unit = 10 mm. Typical adult values, simplified:
 *  - axial length ~24 mm (sclera radius 12 mm)
 *  - cornea ~11.5 mm wide, ~7.8 mm radius of curvature
 *  - lens ~9.2 mm wide, ~4 mm thick
 *  - optic disc ~1.8 mm wide, ~15° nasal to the fovea
 *
 * This is an educational reference model. It is NOT built from any
 * patient's measurements and is not to scale in every detail (retinal
 * vessels and layer thicknesses are exaggerated so they are visible).
 *
 * Orientation: the eye looks along +Z. Patient's left is +X, so for a
 * right eye the nasal side (toward the nose) is +X and temporal is -X.
 */

export const MM = 0.1;

export const SCLERA_R = 1.2;
export const CHOROID_R = 1.17;
export const RETINA_R = 1.15;
export const FUNDUS_R = 1.143; // surface details sit just inside the retina

export const CORNEA_R = 0.78;
export const CORNEA_OPENING_R = 0.575;
const scleraZAtLimbus = Math.sqrt(SCLERA_R ** 2 - CORNEA_OPENING_R ** 2);
export const CORNEA_CENTER_Z = scleraZAtLimbus - Math.sqrt(CORNEA_R ** 2 - CORNEA_OPENING_R ** 2);
export const CORNEA_APEX_Z = CORNEA_CENTER_Z + CORNEA_R;
/** Polar angle (from +Z) of the cornea cap edge, measured on the cornea sphere. */
export const CORNEA_CAP_THETA = Math.asin(CORNEA_OPENING_R / CORNEA_R);
/** Polar angle where the sclera opens for the cornea. */
export const SCLERA_THETA_START = Math.asin(CORNEA_OPENING_R / SCLERA_R);

export const IRIS_Z = 1.0;
export const PUPIL_R = 0.17;
export const IRIS_OUTER_R = 0.6;

export const ANGLE_R = 0.565;
export const ANGLE_Z = 1.03;

export const LENS_Z = 0.78;
export const LENS_RADIUS = 0.46;
export const LENS_HALF_THICKNESS = 0.2;

export const CILIARY_R = 0.7;
export const CILIARY_Z = 0.84;

export const VITREOUS_R = 1.13;

/** Fovea sits on the visual axis at the back of the eye. */
export const FOVEA_DIR = new THREE.Vector3(0, 0, -1);
/** Optic disc: ~15° nasal (+X) and slightly above the fovea. */
export const DISC_DIR = new THREE.Vector3(Math.sin((15 * Math.PI) / 180), 0.03, -Math.cos((15 * Math.PI) / 180)).normalize();
export const DISC_RADIUS = 0.09;

/**
 * Project a point from a flat "fundus map" (u = nasal +, v = superior +,
 * in scene units around the posterior pole) onto the inner retinal surface.
 */
export function fundusPoint(u: number, v: number, r = FUNDUS_R - 0.004): THREE.Vector3 {
  const R = RETINA_R;
  const z = -Math.sqrt(Math.max(R * R - u * u - v * v, 0.0001));
  return new THREE.Vector3(u, v, z).normalize().multiplyScalar(r);
}

export const DISC_UV = { u: DISC_DIR.x * RETINA_R, v: DISC_DIR.y * RETINA_R };

/* ---------- Cutaway ----------
 * Two clipping planes remove the upper-temporal quadrant (x < 0, y > 0)
 * so the inside of the eye is visible while the optic disc (nasal) stays
 * intact. `clipIntersection` clips only where BOTH planes say so.
 */
export const CUT_A = new THREE.Plane(new THREE.Vector3(1, 0, 0), 4);
export const CUT_B = new THREE.Plane(new THREE.Vector3(0, -1, 0), 4);
export const CLIP_PLANES = [CUT_A, CUT_B];

export function setCutAmount(t: number) {
  // t = 0: nothing removed, t = 1: full quadrant removed.
  const c = (1 - t) * 4;
  CUT_A.constant = c;
  CUT_B.constant = c;
}

export function isClipped(p: THREE.Vector3) {
  return CUT_A.distanceToPoint(p) < 0 && CUT_B.distanceToPoint(p) < 0;
}

export type Vec3 = [number, number, number];
const v = (p: THREE.Vector3): Vec3 => [p.x, p.y, p.z];

export const ANCHORS: Record<string, Vec3> = {
  cornea: [0.0, 0.25, CORNEA_APEX_Z - 0.04],
  iris: [0.32, -0.25, IRIS_Z + 0.02],
  angle: [0.42, -0.41, ANGLE_Z],
  ciliary: [0.45, -0.62, CILIARY_Z - 0.1],
  lens: [-0.1, -0.42, LENS_Z - 0.15],
  vitreous: [0.35, -0.3, 0.1],
  sclera: [0.85, -0.75, 0.2],
  choroid: [-0.55, 0.0, -1.0],
  retina: [-0.75, 0.0, -0.85],
  macula: v(fundusPoint(0, 0)),
  disc: v(fundusPoint(DISC_UV.u, DISC_UV.v)),
  vessels: v(fundusPoint(-0.05, 0.3)),
  nerve: v(DISC_DIR.clone().multiplyScalar(1.85).add(new THREE.Vector3(0.12, 0, -0.03))),
};
