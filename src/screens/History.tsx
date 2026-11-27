import { useEffect, useMemo, useRef, useState } from "react";
import { addImage, historyFor, useExam, useImages, VF_OPTIONS, type ScanImage, type VfResult } from "../data/live";
import { resizeImage, syntheticFundus } from "../eye/fundusPhoto";
import { Prov } from "../ui/Provenance";

type Visit = ReturnType<typeof historyFor>[number];

const vfLabel = (v: VfResult) => VF_OPTIONS.find((o) => o.id === v)?.od ?? v;

/** A synthetic photo per visit (cached), used only when no image was uploaded for that visit. */
const cache = new Map<string, string>();
function sampleFor(v: Visit) {
  const key = `${v.date}|${v.cdr}`;
  if (!cache.has(key)) cache.set(key, syntheticFundus({ cdr: v.cdr, seed: 7, watermark: `SYNTHETIC SAMPLE · ${v.date.toUpperCase()} · NOT A REAL SCAN` }, 800, 600));
  return cache.get(key)!;
}

function imageFor(v: Visit, imgs: ScanImage[]) {
  const up = imgs.find((x) => x.visit === v.date && x.eye === "OD");
  return up ? { src: up.src, kind: up.source === "sample" ? ("sample" as const) : ("scan" as const), name: up.name } : { src: sampleFor(v), kind: "sample" as const, name: "" };
}

function Delta({ a, b, unit, digits = 0, worseUp }: { a: number; b: number; unit: string; digits?: number; worseUp: boolean }) {
  const d = b - a;
  const flat = Math.abs(d) < (digits ? 0.005 : 0.5);
  const worse = !flat && (worseUp ? d > 0 : d < 0);
  return (
    <span className={`delta${flat ? "" : worse ? " delta--worse" : " delta--better"}`}>
      {flat ? "No change" : `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(digits)} ${unit}`}
    </span>
  );
}

export default function History() {
  const exam = useExam();
  const imgs = useImages();
  const visits = historyFor(exam);
  const [ai, setAi] = useState(0);
  const [bi, setBi] = useState(visits.length - 1);
  const [wipe, setWipe] = useState(50);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const A = visits[ai];
  const B = visits[bi];
  const imgA = useMemo(() => imageFor(A, imgs), [A, imgs]);
  const imgB = useMemo(() => imageFor(B, imgs), [B, imgs]);

  // "Play" steps the later visit through every appointment
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setBi((i) => {
        if (i >= visits.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1300);
    return () => clearInterval(id);
  }, [playing, visits.length]);

  const pick = (i: number) => {
    setPlaying(false);
    if (i === ai || i === bi) return;
    // clicking a node moves the nearer comparison end to it
    if (Math.abs(i - ai) < Math.abs(i - bi)) setAi(Math.min(i, bi - 1));
    else setBi(Math.max(i, ai + 1));
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setErr("");
    try {
      addImage({ src: await resizeImage(f), source: "upload", name: f.name, visit: B.date, eye: "OD" });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      if (file.current) file.current.value = "";
    }
  };

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">Visit history · Right eye</p>
        <h1 className="page__title">Five exams, side by side</h1>
        <p className="page__lede">
          Pick any two visits to compare the optometrist's measurements and the retinal photos. Change over time is what eye-care
          professionals watch most closely.
        </p>
        <p className="provrow">
          <Prov kind="clinician" /> <Prov kind="scan" /> <Prov kind="sample" />
          <span className="tag tag--amber">Fictional history</span>
        </p>
      </header>

      <section className="tl" aria-label="Timeline of visits">
        <div className="tl__track" aria-hidden="true">
          <i style={{ left: `${(ai / (visits.length - 1)) * 100}%`, width: `${((bi - ai) / (visits.length - 1)) * 100}%` }} />
        </div>
        <ol className="tl__nodes">
          {visits.map((v, i) => {
            const role = i === ai ? "a" : i === bi ? "b" : "";
            const has = imgs.some((x) => x.visit === v.date);
            return (
              <li key={v.date}>
                <button
                  id={`tl-${i}`}
                  type="button"
                  className={`tl__node${role ? ` tl__node--${role}` : ""}${i > ai && i < bi ? " tl__node--between" : ""}`}
                  aria-pressed={!!role}
                  onClick={() => pick(i)}
                >
                  <span className="tl__dot" />
                  <span className="tl__date">{v.date}</span>
                  <span className="tl__vals">
                    {v.iop} mmHg · C/D {v.cdr.toFixed(2)}
                  </span>
                  {role && <span className="tl__role">{role === "a" ? "Earlier" : "Later"}</span>}
                  {has && <span className="tl__img">Photo uploaded</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="tl__controls">
          <button
            id="tl-play"
            type="button"
            className="btn btn--sm"
            onClick={() => {
              if (playing) return setPlaying(false);
              if (bi >= visits.length - 1) setBi(ai + 1);
              setPlaying(true);
            }}
          >
            {playing ? "Pause" : "Play through visits"}
          </button>
          <button
            id="tl-reset"
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setPlaying(false);
              setAi(0);
              setBi(visits.length - 1);
            }}
          >
            First vs. latest
          </button>
        </div>
      </section>

      <section className="cmp" aria-label={`Comparing ${A.date} and ${B.date}`}>
        <div className="cmp__view">
          <div className="wipe" style={{ ["--w" as string]: `${wipe}%` }}>
            <img className="wipe__b" src={imgB.src} alt={`Retinal photo, ${B.date}`} />
            <img className="wipe__a" src={imgA.src} alt={`Retinal photo, ${A.date}`} />
            <span className="wipe__line" aria-hidden="true" />
            <span className="wipe__tag wipe__tag--a">{A.date}</span>
            <span className="wipe__tag wipe__tag--b">{B.date}</span>
          </div>
          <label className="field" htmlFor="wipe">
            <span className="field__row">
              <span>Slide to compare photos</span>
              <span className="field__val">
                {A.date} ← → {B.date}
              </span>
            </span>
            <input id="wipe" type="range" min={0} max={100} value={wipe} style={{ ["--pct" as string]: `${wipe}%` }} onChange={(e) => setWipe(+e.target.value)} />
          </label>
          <p className="cmp__src">
            <Prov kind={imgA.kind} short /> {A.date} · <Prov kind={imgB.kind} short /> {B.date}. Synthetic samples are drawn by the app
            from the recorded cup ratio to stand in for photos in this demo.
          </p>
          <div className="drop__actions">
            <input ref={file} id="tl-file" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0])} />
            <label htmlFor="tl-file" className="btn btn--ghost btn--sm" role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && file.current?.click()}>
              Upload a photo for {B.date}
            </label>
            {err && (
              <span className="drop__err" role="alert">
                {err}
              </span>
            )}
          </div>
        </div>

        <div className="cmp__data">
          <table className="cmpt">
            <caption className="sr-only">Measurements compared between visits</caption>
            <thead>
              <tr>
                <th scope="col">Right eye</th>
                <th scope="col">{A.date}</th>
                <th scope="col">{B.date}</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Eye pressure</th>
                <td>{A.iop} mmHg</td>
                <td>{B.iop} mmHg</td>
                <td>
                  <Delta a={A.iop} b={B.iop} unit="mmHg" worseUp />
                </td>
              </tr>
              <tr>
                <th scope="row">Cup-to-disc</th>
                <td>{A.cdr.toFixed(2)}</td>
                <td>{B.cdr.toFixed(2)}</td>
                <td>
                  <Delta a={A.cdr} b={B.cdr} unit="" digits={2} worseUp />
                </td>
              </tr>
              <tr>
                <th scope="row">Nerve fiber layer</th>
                <td>{A.rnfl} µm</td>
                <td>{B.rnfl} µm</td>
                <td>
                  <Delta a={A.rnfl} b={B.rnfl} unit="µm" worseUp={false} />
                </td>
              </tr>
              <tr>
                <th scope="row">Visual field</th>
                <td>{vfLabel(A.vf)}</td>
                <td>{vfLabel(B.vf)}</td>
                <td>{A.vf === B.vf ? <span className="delta">No change</span> : <span className="delta delta--note">Changed</span>}</td>
              </tr>
            </tbody>
          </table>
          <div className="cmp__notes">
            <p>
              <strong>{A.date}:</strong> {A.note}
            </p>
            <p>
              <strong>{B.date}:</strong> {B.note}
            </p>
          </div>
          <p className="fine">
            Colors show the direction of change only. Single readings vary from visit to visit, so your optometrist looks at the whole
            trend, not one number.
          </p>
        </div>
      </section>
    </div>
  );
}
