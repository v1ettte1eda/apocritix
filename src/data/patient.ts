import type { StructureId } from "./anatomy";

/**
 * FICTIONAL demo patient. Not a real person; no real medical data.
 * Findings below are sample clinician entries written to demonstrate how a
 * practice's exam results could connect to the education experience.
 * None of them is derived from an image, and the app never infers them.
 */
export const DEMO_PATIENT = {
  id: "demo-001",
  name: "Maya Ortiz",
  initials: "MO",
  age: 58,
  examDate: "Nov 2, 2026",
  clinic: "Demo Eye Clinic",
  clinician: "Demo Optometrist, OD",
  fictional: true,
};

export type Status = "normal" | "watch" | "attention";

export interface Finding {
  id: string;
  label: string;
  od: string; // right eye
  os: string; // left eye
  typical: string;
  status: Status;
  plain: string;
  structure?: StructureId;
  /** Opens the glaucoma screen instead of the 3D eye. */
  toGlaucoma?: boolean;
}

export const FINDINGS: Finding[] = [
  {
    id: "iop",
    label: "Eye pressure (IOP)",
    od: "24 mmHg",
    os: "21 mmHg",
    typical: "10–21 mmHg",
    status: "attention",
    plain: "Pressure in your right eye is above the typical range.",
    structure: "angle",
  },
  {
    id: "cdr",
    label: "Cup-to-disc ratio",
    od: "0.55",
    os: "0.45",
    typical: "often about 0.3; varies widely",
    status: "attention",
    plain: "The cup in your right optic disc is larger than in your left and larger than last year.",
    structure: "disc",
  },
  {
    id: "rnfl",
    label: "Nerve fiber layer (OCT, average)",
    od: "79 µm",
    os: "92 µm",
    typical: "about 80–110 µm",
    status: "watch",
    plain: "Thinner in your right eye, mostly in the lower part.",
    structure: "retina",
  },
  {
    id: "vf",
    label: "Visual field test",
    od: "Early nasal step, upper field",
    os: "Within normal limits",
    typical: "No areas of reduced sensitivity",
    status: "watch",
    plain: "A small area of reduced side vision in your right eye, toward your nose. You probably haven't noticed it.",
    toGlaucoma: true,
  },
  {
    id: "cct",
    label: "Corneal thickness",
    od: "545 µm",
    os: "548 µm",
    typical: "about 520–560 µm",
    status: "normal",
    plain: "Average thickness, so your pressure readings are likely accurate.",
    structure: "cornea",
  },
  {
    id: "angle",
    label: "Drainage angle (gonioscopy)",
    od: "Open",
    os: "Open",
    typical: "Open",
    status: "normal",
    plain: "Fluid has a clear path to the drain, which points to open-angle glaucoma rather than angle closure.",
    structure: "angle",
  },
];

export const ASSESSMENT = {
  summary: "Early primary open-angle glaucoma, right eye. Left eye: glaucoma suspect, to be monitored.",
  plain:
    "Your optometrist found early signs that the optic nerve in your right eye is being damaged, most likely related to pressure. Caught at this stage, treatment can usually slow or prevent further vision loss.",
  plan: [
    "Start one pressure-lowering eye drop at bedtime in the right eye.",
    "Pressure check in 6–8 weeks to see how well the drop is working.",
    "Repeat OCT scan and visual field test in 4–6 months.",
  ],
  nextVisit: "Jan 4, 2027",
};

/** Synthetic history to show how a practice could chart change over time. */
export const HISTORY: { date: string; iop: number; cdr: number; rnfl: number; vf: "normal" | "borderline" | "early" | "moderate" | "advanced"; note: string }[] = [
  { date: "Nov 2022", iop: 19, cdr: 0.4, rnfl: 94, vf: "normal", note: "Routine exam. Larger cup noted; baseline photos and OCT taken." },
  { date: "Nov 2023", iop: 20, cdr: 0.42, rnfl: 92, vf: "normal", note: "Stable. Watch and repeat in one year." },
  { date: "Nov 2024", iop: 22, cdr: 0.45, rnfl: 88, vf: "normal", note: "Pressure above the typical range. Glaucoma suspect." },
  { date: "Nov 2025", iop: 23, cdr: 0.5, rnfl: 84, vf: "borderline", note: "Cup and nerve fiber change. Visual field borderline." },
  { date: "Nov 2026", iop: 24, cdr: 0.55, rnfl: 79, vf: "early", note: "Early glaucoma, right eye. Treatment started." },
];

export const RECORDED_CDR_OD = 0.55;
