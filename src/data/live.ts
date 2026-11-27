import { useSyncExternalStore } from "react";
import { FINDINGS, HISTORY, type Finding, type Status } from "./patient";

/**
 * Live exam values for the demo's "optometrist entry" panel.
 * The optometrist (or a judge trying the demo) types right-eye values and every
 * screen updates. Statuses use SIMPLIFIED demo rules, not clinical criteria,
 * and the written assessment never changes automatically.
 */
export type VfResult = "normal" | "borderline" | "early" | "moderate" | "advanced";

export interface Exam {
  iop: number; // mmHg, right eye
  cdr: number; // cup-to-disc ratio, right eye
  rnfl: number; // µm, OCT average, right eye
  vf: VfResult; // visual field, right eye, as the clinician summarized it
}

export const MAYA_EXAM: Exam = { iop: 24, cdr: 0.55, rnfl: 79, vf: "early" };

export const VF_OPTIONS: { id: VfResult; label: string; od: string; status: Status; plain: string }[] = [
  { id: "normal", label: "Within normal limits", od: "Within normal limits", status: "normal", plain: "No areas of reduced side vision were found in your right eye." },
  { id: "borderline", label: "Borderline", od: "Borderline", status: "watch", plain: "A borderline result. Your optometrist may repeat the test, since results vary from day to day." },
  { id: "early", label: "Early defect (e.g. nasal step)", od: "Early nasal step, upper field", status: "watch", plain: "A small area of reduced side vision in your right eye, toward your nose. You probably haven't noticed it." },
  { id: "moderate", label: "Moderate defect (e.g. arcuate)", od: "Arcuate defect", status: "attention", plain: "An arc-shaped area of reduced side vision in your right eye. Some people notice this; many don't." },
  { id: "advanced", label: "Advanced loss", od: "Advanced field loss", status: "attention", plain: "Large areas of reduced side vision in your right eye. Your optometrist will talk with you about daily activities." },
];
const LEFT = { cdr: 0.45, rnfl: 92 };

let exam: Exam = { ...MAYA_EXAM };
const subs = new Set<() => void>();

export function getExam() {
  return exam;
}

export function setExam(patch: Partial<Exam>) {
  exam = { ...exam, ...patch };
  subs.forEach((f) => f());
}

export function resetExam() {
  setExam(MAYA_EXAM);
}

export function isMaya(e: Exam) {
  return e.iop === MAYA_EXAM.iop && e.cdr === MAYA_EXAM.cdr && e.rnfl === MAYA_EXAM.rnfl && e.vf === MAYA_EXAM.vf;
}

export function useExam(): Exam {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    getExam,
    getExam,
  );
}

function iopStatus(v: number): [Status, string] {
  if (v <= 21) return ["normal", "Pressure in your right eye is within the typical range."];
  if (v <= 27) return ["attention", "Pressure in your right eye is above the typical range."];
  return ["attention", "Pressure in your right eye is well above the typical range."];
}

function cdrStatus(v: number): [Status, string] {
  const vsLeft = v > LEFT.cdr + 0.02 ? "larger than in your left" : v < LEFT.cdr - 0.02 ? "smaller than in your left" : "similar to your left";
  if (v < 0.4) return ["normal", `The cup in your right optic disc is in a common range and ${vsLeft}.`];
  if (v < 0.5) return ["watch", `The cup in your right optic disc is a little large and ${vsLeft}.`];
  return ["attention", `The cup in your right optic disc is ${vsLeft} and larger than in past exams.`];
}

function rnflStatus(v: number): [Status, string] {
  if (v >= 80) return ["normal", "Nerve fiber thickness in your right eye is in a typical range."];
  if (v >= 70) return ["watch", "Thinner in your right eye, mostly in the lower part."];
  return ["attention", "Clearly thinner in your right eye than in your left."];
}

/** Findings table with the right-eye values from the live exam. */
export function findingsFor(e: Exam): Finding[] {
  return FINDINGS.map((f) => {
    if (f.id === "iop") {
      const [status, plain] = iopStatus(e.iop);
      return { ...f, od: `${e.iop} mmHg`, status, plain };
    }
    if (f.id === "cdr") {
      const [status, plain] = cdrStatus(e.cdr);
      return { ...f, od: e.cdr.toFixed(2), status, plain };
    }
    if (f.id === "rnfl") {
      const [status, plain] = rnflStatus(e.rnfl);
      return { ...f, od: `${e.rnfl} µm`, status, plain };
    }
    if (f.id === "vf") {
      const o = VF_OPTIONS.find((x) => x.id === e.vf)!;
      return { ...f, od: o.od, status: o.status, plain: o.plain };
    }
    return f;
  });
}

/** Synthetic history whose latest visit is the live exam. */
export function historyFor(e: Exam) {
  return HISTORY.map((h, i) => (i === HISTORY.length - 1 ? { ...h, iop: e.iop, cdr: e.cdr, rnfl: e.rnfl, vf: e.vf } : h));
}

/* ------------------------------------------------------------------ */
/* Retinal images                                                       */
/* ------------------------------------------------------------------ */

/**
 * "upload": a file the optometrist chose. Shown exactly as provided and never analyzed.
 * "sample": a synthetic image generated by the app for the demo, watermarked as such.
 */
export interface ScanImage {
  id: string;
  src: string; // data URL
  source: "upload" | "sample";
  name: string;
  visit: string; // visit date label, e.g. "Nov 2026"
  eye: "OD" | "OS";
}

let images: ScanImage[] = [];
const imgSubs = new Set<() => void>();

export function addImage(img: Omit<ScanImage, "id">) {
  images = [...images.filter((x) => !(x.visit === img.visit && x.eye === img.eye)), { ...img, id: Math.random().toString(36).slice(2, 10) }];
  imgSubs.forEach((f) => f());
}

export function removeImage(id: string) {
  images = images.filter((x) => x.id !== id);
  imgSubs.forEach((f) => f());
}

export function getImages() {
  return images;
}

export function useImages(): ScanImage[] {
  return useSyncExternalStore(
    (f) => {
      imgSubs.add(f);
      return () => imgSubs.delete(f);
    },
    getImages,
    getImages,
  );
}

export const CURRENT_VISIT = "Nov 2026";

/** Swap Maya's sample numbers in assistant text for the live exam values. */
export function personalize(text: string, e: Exam) {
  let t = text
    .replace(/0\.55/g, e.cdr.toFixed(2))
    .replace(/24 mmHg/g, `${e.iop} mmHg`)
    .replace(/79 µm/g, `${e.rnfl} µm`);
  if (e.cdr <= LEFT.cdr + 0.02) t = t.replace("larger than your left (0.45) and larger than in past exams", "not larger than your left (0.45)");
  if (e.iop <= 21) t = t.replace("; the typical range is about 10 to 21", ", within the typical range of about 10 to 21");
  if (e.rnfl >= 80)
    t = t.replace(
      "with the right thinner mostly in the lower part. Thinning in that pattern fits early glaucoma; repeat scans show whether it's stable.",
      "both in a typical range. Repeat scans show whether that stays stable.",
    );
  return t;
}
