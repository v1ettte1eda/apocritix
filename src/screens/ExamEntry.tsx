import { useRef, useState } from "react";
import {
  addImage,
  CURRENT_VISIT,
  isMaya,
  MAYA_EXAM,
  removeImage,
  resetExam,
  setExam,
  useExam,
  useImages,
  VF_OPTIONS,
  type Exam,
  type VfResult,
} from "../data/live";
import { resizeImage, syntheticFundus } from "../eye/fundusPhoto";
import { Prov } from "../ui/Provenance";

type NumKey = "iop" | "cdr" | "rnfl";
const FIELDS: { key: NumKey; label: string; unit: string; min: number; max: number; step: number; fmt: (v: number) => string }[] = [
  { key: "iop", label: "Eye pressure", unit: "mmHg", min: 10, max: 40, step: 1, fmt: (v) => v.toFixed(0) },
  { key: "cdr", label: "Cup-to-disc ratio", unit: "", min: 0.2, max: 0.9, step: 0.01, fmt: (v) => v.toFixed(2) },
  { key: "rnfl", label: "Nerve fiber layer (OCT avg)", unit: "µm", min: 50, max: 110, step: 1, fmt: (v) => v.toFixed(0) },
];

/** The optometrist's workspace: add a retinal image and enter findings. */
export default function ExamEntry() {
  const exam = useExam();
  const imgs = useImages();
  const img = imgs.find((x) => x.visit === CURRENT_VISIT && x.eye === "OD");
  const maya = isMaya(exam);
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  const take = async (f: File | undefined) => {
    if (!f) return;
    setErr("");
    setBusy(true);
    try {
      const src = await resizeImage(f);
      addImage({ src, source: "upload", name: f.name, visit: CURRENT_VISIT, eye: "OD" });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };

  const sample = () => {
    setErr("");
    addImage({
      src: syntheticFundus({ cdr: MAYA_EXAM.cdr, seed: 7 }),
      source: "sample",
      name: "synthetic-sample-OD.jpg",
      visit: CURRENT_VISIT,
      eye: "OD",
    });
  };

  return (
    <section className="entry" aria-labelledby="entry-h">
      <div className="entry__intro">
        <p className="eyebrow">Optometrist workspace · Demo</p>
        <h2 id="entry-h" className="entry__title">
          Add this visit's image and findings
        </h2>
        <p className="entry__text">
          Images are shown to the patient exactly as provided and are never analyzed or turned into a 3D model. Findings are what
          the optometrist types; status colors use simplified demo rules, not clinical criteria. The written assessment always
          stays the optometrist's own.
        </p>
      </div>

      <div className="entry__grid">
        <div
          className={`drop${drag ? " drop--over" : ""}${img ? " drop--has" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            take(e.dataTransfer.files?.[0]);
          }}
        >
          <p className="drop__step">1 · Retinal image, right eye</p>
          {img ? (
            <figure className="drop__fig">
              <img src={img.src} alt={img.source === "sample" ? "Synthetic sample retinal photo" : `Uploaded retinal image ${img.name}`} />
              <figcaption>
                <Prov kind={img.source === "sample" ? "sample" : "scan"} />
                <span className="drop__name">{img.name}</span>
              </figcaption>
            </figure>
          ) : (
            <div className="drop__empty">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 16V4m0 0-4 4m4-4 4 4M4 15v4h16v-4" />
              </svg>
              <p>Drop a fundus photo here, or</p>
            </div>
          )}
          <div className="drop__actions">
            <input
              ref={file}
              id="entry-file"
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => take(e.target.files?.[0])}
            />
            <label htmlFor="entry-file" className="btn btn--sm" role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && file.current?.click()}>
              {busy ? "Reading…" : img ? "Replace image" : "Choose image"}
            </label>
            <button id="entry-sample" type="button" className="btn btn--ghost btn--sm" onClick={sample}>
              Use synthetic sample
            </button>
            {img && (
              <button id="entry-remove" type="button" className="link-btn" onClick={() => removeImage(img.id)}>
                Remove
              </button>
            )}
          </div>
          {err && (
            <p className="drop__err" role="alert">
              {err}
            </p>
          )}
          <p className="drop__fine">Demo: images stay in this browser tab. Use fictional or de-identified images only.</p>
        </div>

        <div className="entry__fields">
          <p className="drop__step">
            2 · Findings, right eye <Prov kind="clinician" short />
          </p>
          {FIELDS.map((f) => (
            <label key={f.key} className="field" htmlFor={`entry-${f.key}`}>
              <span className="field__row">
                <span>{f.label}</span>
                <span className="field__val">
                  {f.fmt(exam[f.key])} {f.unit}
                </span>
              </span>
              <input
                id={`entry-${f.key}`}
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={exam[f.key]}
                style={{ ["--pct" as string]: `${((exam[f.key] - f.min) / (f.max - f.min)) * 100}%` }}
                onChange={(e) => setExam({ [f.key]: f.key === "cdr" ? Math.round(+e.target.value * 100) / 100 : +e.target.value } as Partial<Exam>)}
              />
            </label>
          ))}
          <label className="field" htmlFor="entry-vf">
            <span className="field__row">
              <span>Visual field</span>
            </span>
            <select id="entry-vf" className="select" value={exam.vf} onChange={(e) => setExam({ vf: e.target.value as VfResult })}>
              {VF_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button id="entry-reset" type="button" className="btn btn--ghost btn--sm" onClick={resetExam} disabled={maya}>
            {maya ? "Showing Maya's exam" : "Reset to Maya's exam"}
          </button>
        </div>
      </div>
    </section>
  );
}
