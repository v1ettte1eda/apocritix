import { ASSESSMENT, DEMO_PATIENT, HISTORY, type Status } from "../data/patient";
import { CURRENT_VISIT, findingsFor, historyFor, useExam, useImages } from "../data/live";
import ExamEntry from "./ExamEntry";
import { Prov, ProvLegend } from "../ui/Provenance";
import type { StructureId } from "../data/anatomy";
import { NORMAL_IOP } from "../data/glaucoma";
import { DiscCanvas } from "../ui/Controls";
import { stageForCdr } from "../data/glaucoma";

interface Props {
  onExplore: (id: StructureId, useRecorded: boolean) => void;
  onGlaucoma: (stage: number) => void;
  onWhatIf: () => void;
}

const STATUS_LABEL: Record<Status, string> = { normal: "Typical", watch: "Monitor", attention: "Discuss" };

function Trend({
  title,
  unit,
  values,
  min,
  max,
  band,
  format,
}: {
  title: string;
  unit: string;
  values: number[];
  min: number;
  max: number;
  band?: { low: number; high: number; label: string };
  format: (v: number) => string;
}) {
  const W = 360;
  const H = 150;
  const L = 34;
  const R = 14;
  const T = 14;
  const B = 26;
  const x = (i: number) => L + (i / (values.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = values[values.length - 1];
  return (
    <figure className="trend">
      <figcaption className="trend__head">
        <span>{title}</span>
        <span className="trend__now">
          {format(last)} <small>{unit}</small>
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} over five yearly exams, latest ${format(last)} ${unit}`}>
        {band && (
          <>
            <rect x={L} y={y(band.high)} width={W - L - R} height={y(band.low) - y(band.high)} className="trend__band" />
            <text x={W - R - 4} y={y(band.high) + 13} textAnchor="end" className="trend__bandlab">
              {band.label}
            </text>
          </>
        )}
        {[min, (min + max) / 2, max].map((v) => (
          <text key={v} x={L - 6} y={y(v) + 4} textAnchor="end" className="trend__ylab">
            {format(v)}
          </text>
        ))}
        <path d={d} className="trend__line" />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 5 : 3.2} className={i === values.length - 1 ? "trend__dot trend__dot--now" : "trend__dot"} />
        ))}
        {HISTORY.map((h, i) => (
          <text key={h.date} x={x(i)} y={H - 6} textAnchor="middle" className="trend__xlab">
            {h.date.slice(-4)}
          </text>
        ))}
      </svg>
    </figure>
  );
}

export default function Overview({ onExplore, onGlaucoma, onWhatIf }: Props) {
  const exam = useExam();
  const FINDINGS = findingsFor(exam);
  const hist = historyFor(exam);
  const img = useImages().find((x) => x.visit === CURRENT_VISIT && x.eye === "OD");
  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div className="pcard">
          <span className="pcard__avatar" aria-hidden="true">
            {DEMO_PATIENT.initials}
          </span>
          <div>
            <p className="eyebrow">Patient overview · Right eye focus</p>
            <h1 className="page__title page__title--sm">{DEMO_PATIENT.name}</h1>
            <p className="pcard__meta">
              Age {DEMO_PATIENT.age} · Exam {DEMO_PATIENT.examDate} · {DEMO_PATIENT.clinic}
            </p>
          </div>
        </div>
        <div className="sample">
          <span className="tag tag--amber">Fictional patient · sample data</span>
          <ProvLegend kinds={["clinician", "scan", "illustration", "hypothetical"]} />
        </div>
      </header>

      <ExamEntry />

      <section className="assess">
        <div className="assess__main">
          <p className="eyebrow">Your optometrist's assessment</p>
          <h2 className="assess__title">{ASSESSMENT.summary}</h2>
          <p className="assess__plain">{ASSESSMENT.plain}</p>
          <div className="assess__actions">
            <button id="ov-disc3d" type="button" className="btn" onClick={() => onExplore("disc", true)}>
              See my optic disc in 3D
            </button>
            <button id="ov-learn" type="button" className="btn btn--ghost" onClick={() => onGlaucoma(0.3)}>
              Learn about glaucoma
            </button>
            <button id="ov-whatif" type="button" className="btn btn--ghost" onClick={onWhatIf}>
              Why treatment matters
            </button>
          </div>
        </div>
        <div className="assess__plan">
          <h3 className="ask__title">Plan from your visit</h3>
          <ol>
            {ASSESSMENT.plan.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <p className="assess__next">
            Next visit <strong>{ASSESSMENT.nextVisit}</strong>
          </p>
        </div>
        <figure className="assess__disc">
          <DiscCanvas stage={stageForCdr(exam.cdr)} label={`Illustration of an optic disc drawn with the recorded cup-to-disc ratio of ${exam.cdr.toFixed(2)}`} />
          <figcaption>
            <Prov kind="illustration" short />
            <br />
            Illustration using the recorded cup-to-disc ratio ({exam.cdr.toFixed(2)}). <em>Not a photo of the patient's eye.</em>
          </figcaption>
        </figure>
      </section>

      <section className="block">
        <div className="block__head">
          <div>
            <p className="eyebrow">Exam results</p>
            <h2 className="block__title">What was measured</h2>
          </div>
          <Prov kind="clinician" />
          <p className="legend">
            <span className="status status--normal">Typical</span>
            <span className="status status--watch">Monitor</span>
            <span className="status status--attention">Discuss</span>
          </p>
        </div>
        <div className="findings" role="table" aria-label="Exam findings">
          <div className="findings__row findings__row--head" role="row">
            <span role="columnheader">Test</span>
            <span role="columnheader">Right eye (OD)</span>
            <span role="columnheader">Left eye (OS)</span>
            <span role="columnheader">Typical</span>
            <span role="columnheader">What it means</span>
            <span role="columnheader" className="sr-only">
              Action
            </span>
          </div>
          {FINDINGS.map((f) => (
            <div key={f.id} className="findings__row" role="row">
              <span role="cell" className="findings__test">
                <span key={f.status} className={`status status--${f.status} status--pop`}>{STATUS_LABEL[f.status]}</span>
                {f.label}
              </span>
              <span role="cell" className="findings__val" data-k="Right eye">
                <span key={f.od} className="flashval">
                  {f.od}
                </span>
              </span>
              <span role="cell" className="findings__val" data-k="Left eye">
                {f.os}
              </span>
              <span role="cell" className="findings__typ" data-k="Typical">
                {f.typical}
              </span>
              <span role="cell" className="findings__plain">
                {f.plain}
              </span>
              <span role="cell">
                {f.toGlaucoma ? (
                  <button id={`f-${f.id}`} type="button" className="link-btn" onClick={() => onGlaucoma(0.3)}>
                    See how it looks →
                  </button>
                ) : f.structure ? (
                  <button id={`f-${f.id}`} type="button" className="link-btn" onClick={() => onExplore(f.structure!, f.id === "cdr")}>
                    View in 3D →
                  </button>
                ) : null}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="block" aria-labelledby="img-h">
        <div className="block__head">
          <div>
            <p className="eyebrow">Images from this visit · Right eye</p>
            <h2 id="img-h" className="block__title">
              Your photo next to the teaching model
            </h2>
          </div>
        </div>
        <div className="imgpair">
          <figure className="imgpair__fig">
            {img ? (
              <img src={img.src} alt={img.source === "sample" ? "Synthetic sample retinal photo" : "Retinal photo uploaded by the optometrist"} />
            ) : (
              <div className="imgpair__empty">
                <p>No retinal image added for this visit yet.</p>
                <button id="ov-addimg" type="button" className="btn btn--sm" onClick={() => document.getElementById("entry-h")?.scrollIntoView({ behavior: "smooth", block: "center" })}>
                  Add one above
                </button>
              </div>
            )}
            <figcaption>
              <Prov kind={img?.source === "sample" ? "sample" : "scan"} />
              <span>{img ? "Shown as provided. Your optometrist will point out what matters in it." : "The photo your optometrist took will appear here."}</span>
            </figcaption>
          </figure>
          <figure className="imgpair__fig">
            <DiscCanvas stage={stageForCdr(exam.cdr)} label={`Teaching illustration of an optic disc with a cup-to-disc ratio of ${exam.cdr.toFixed(2)}`} />
            <figcaption>
              <Prov kind="illustration" />
              <span>
                A drawn optic disc using the recorded cup-to-disc ratio ({exam.cdr.toFixed(2)}), to show what the number means. It is
                not made from the photo.
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="block">
        <div className="block__head">
          <div>
            <p className="eyebrow">Over time · Right eye</p>
            <h2 className="block__title">Changes across five exams</h2>
          </div>
          <span className="tag tag--amber">Synthetic history</span>
        </div>
        <div className="trends">
          <Trend
            title="Eye pressure"
            unit="mmHg"
            values={hist.map((h) => h.iop)}
            min={10}
            max={40}
            band={{ ...NORMAL_IOP, label: "Typical range" }}
            format={(v) => v.toFixed(0)}
          />
          <Trend title="Cup-to-disc ratio" unit="" values={hist.map((h) => h.cdr)} min={0.2} max={0.9} format={(v) => v.toFixed(2)} />
        </div>
        <p className="fine fine--wide">
          A slow rise in pressure and cup size across visits is the kind of change optometrists watch for. Single readings vary,
          which is why trends over several exams matter.
        </p>
      </section>
    </div>
  );
}
