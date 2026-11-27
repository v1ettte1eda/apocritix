/**
 * Illustrative glaucoma stage model (education only).
 *
 * `stage` runs from 0 (healthy reference) to 1 (advanced). It is a
 * teaching scale, not a clinical staging system, and it is never computed
 * from a patient's data. Every number derived from it is labeled
 * "illustrative" in the UI.
 */

export const REFERENCE_CDR = 0.3;

/** Vertical cup-to-disc ratio shown for a stage (0.30 → 0.90). */
export const cdrForStage = (s: number) => REFERENCE_CDR + 0.6 * clamp01(s);
export const stageForCdr = (cdr: number) => clamp01((cdr - REFERENCE_CDR) / 0.6);

/** Relative nerve fiber layer thickness vs. a healthy reference (100% → ~50%). OCT floors near 50%. */
export const rnflForStage = (s: number) => Math.round(100 - 50 * smooth(0.05, 1, s));

export function clamp01(x: number) {
  return Math.min(1, Math.max(0, x));
}

export function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export interface StageInfo {
  label: string;
  disc: string;
  field: string;
  experience: string;
}

export function stageInfo(s: number): StageInfo {
  if (s < 0.15)
    return {
      label: "Healthy reference",
      disc: "Small central cup with a thick, even rim of nerve tissue.",
      field: "Full field of vision.",
      experience: "No changes.",
    };
  if (s < 0.42)
    return {
      label: "Early (illustrative)",
      disc: "The cup starts to stretch vertically as the rim thins, often at the bottom and top first.",
      field: "Small areas of reduced sensitivity, often above or below center on the nose side.",
      experience: "Usually not noticed. The other eye and the brain fill in the gaps, which is why regular exams matter.",
    };
  if (s < 0.72)
    return {
      label: "Moderate (illustrative)",
      disc: "A larger, deeper cup. Blood vessels bend sharply as they cross the thinner rim.",
      field: "Arc-shaped areas of lost sensitivity curving around the center of vision.",
      experience: "Some people notice missed objects to the side, trouble with stairs, or bumping into things.",
    };
  return {
    label: "Advanced (illustrative)",
    disc: "Very little rim remains. The cup is deep and pale, and pores of the lamina cribrosa may show at its floor.",
    field: "Large areas of loss. A central island and a small outer area can remain.",
    experience: "Daily tasks such as driving, reading and getting around become difficult.",
  };
}

/**
 * Simplified Goldmann equation: IOP = F / C + Pv
 * F: aqueous production (µL/min), C: outflow facility (µL/min/mmHg),
 * Pv: episcleral venous pressure (mmHg). Typical F ≈ 2.5, C ≈ 0.28, Pv ≈ 9.
 */
export function goldmannIop(F: number, C: number, Pv = 9) {
  return F / C + Pv;
}

export const NORMAL_IOP = { low: 10, high: 21 };

export const GLAUCOMA_SOURCES = [
  {
    title: "National Eye Institute — 10 things you should know about glaucoma",
    url: "https://www.nei.nih.gov/about/news-and-events/news/10-things-you-should-know-about-glaucoma",
  },
  {
    title: "Ophthalmology Management — Early Manifest Glaucoma Trial results (45% vs 62% progression; ~10% lower risk per 1 mmHg)",
    url: "https://ophthalmologymanagement.com/issues/2004/april/controlling-glaucoma-with-early-potent-therapies/",
  },
  { title: "Glaucoma Research Foundation — Eye anatomy", url: "https://glaucoma.org/eye-anatomy/" },
];
