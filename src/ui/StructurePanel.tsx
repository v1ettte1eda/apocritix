import { REFERENCES, REGION_LABEL, STRUCTURES, STRUCTURE_BY_ID, type Region } from "../data/anatomy";
import { useExplorer } from "../state";
import { REFERENCE_CDR } from "../data/glaucoma";
import { CURRENT_VISIT, useImages } from "../data/live";
import { Prov } from "./Provenance";

const REGIONS: Region[] = ["front", "middle", "back"];

function Detail() {
  const { selected, select, cdr } = useExplorer();
  const photo = useImages().find((x) => x.visit === CURRENT_VISIT && x.eye === "OD");
  if (!selected) {
    return (
      <div className="detail detail--intro">
        <p className="eyebrow">Start here</p>
        <h2 className="detail__title">Thirteen structures, one eye</h2>
        <p className="detail__body">
          Pick a structure below or click it on the model. Parts inside the eye open with a cutaway, so you can see the lens,
          retina and optic disc where they sit.
        </p>
        <button type="button" className="btn" onClick={() => select("disc")}>
          Show me the optic disc
        </button>
      </div>
    );
  }

  const s = STRUCTURE_BY_ID[selected];
  const i = STRUCTURES.findIndex((x) => x.id === selected);
  const prev = STRUCTURES[(i - 1 + STRUCTURES.length) % STRUCTURES.length];
  const next = STRUCTURES[(i + 1) % STRUCTURES.length];

  return (
    <article className="detail" aria-live="polite">
      <div className="detail__top">
        <p className="eyebrow">{REGION_LABEL[s.region]}</p>
        <button type="button" className="icon-btn" aria-label="Close details" onClick={() => select(null)}>
          ×
        </button>
      </div>
      <h2 className="detail__title">{s.name}</h2>
      <p className="detail__body">{s.body}</p>

      <dl className="facts">
        {s.facts.map((f) => (
          <div key={f.label} className="facts__row">
            <dt>{f.label}</dt>
            <dd>{f.label === "Cup ratio in this model" && cdr !== REFERENCE_CDR ? `${cdr.toFixed(2)} (Maya's sample exam)` : f.value}</dd>
          </div>
        ))}
      </dl>

      {selected === "disc" && photo && (
        <figure className="detail__photo">
          <img src={photo.src} alt={photo.source === "sample" ? "Synthetic sample retinal photo" : "Retinal photo from this visit"} />
          <figcaption>
            <Prov kind={photo.source === "sample" ? "sample" : "scan"} short />
            <span>The photo from this visit. The 3D eye is a teaching model; the photo is not mapped onto it.</span>
          </figcaption>
        </figure>
      )}

      {s.glaucoma && (
        <section className="callout">
          <h3 className="callout__title">Connection to glaucoma</h3>
          <p>{s.glaucoma}</p>
        </section>
      )}

      {s.ask && (
        <section className="ask">
          <h3 className="ask__title">Question for your optometrist</h3>
          {s.ask.map((q) => (
            <p key={q} className="ask__q">
              “{q}”
            </p>
          ))}
        </section>
      )}

      <div className="detail__nav">
        <button type="button" className="btn btn--ghost" onClick={() => select(prev.id)}>
          ← {prev.name}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => select(next.id)}>
          {next.name} →
        </button>
      </div>
    </article>
  );
}

export default function StructurePanel() {
  const { selected, hovered, select, hover } = useExplorer();
  return (
    <aside className="panel" aria-label="Eye structures">
      <Detail />

      <div className="list">
        {REGIONS.map((r) => (
          <section key={r} className="list__group">
            <h3 className="list__heading">{REGION_LABEL[r]}</h3>
            <ul>
              {STRUCTURES.filter((s) => s.region === r).map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`row${selected === s.id ? " row--on" : ""}${hovered === s.id ? " row--hover" : ""}`}
                    onClick={() => select(s.id)}
                    onMouseEnter={() => hover(s.id)}
                    onMouseLeave={() => hover(null)}
                    aria-pressed={selected === s.id}
                  >
                    <span className="row__name">{s.name}</span>
                    <span className="row__short">{s.short}</span>
                    {s.glaucoma && (
                      <span className="row__flag" title="Related to glaucoma">
                        G
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="list__legend">
          <span className="row__flag">G</span> related to glaucoma
        </p>
      </div>

      <section className="refs">
        <h3 className="list__heading">General references</h3>
        <ul>
          {REFERENCES.map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                {r.title}
              </a>
            </li>
          ))}
        </ul>
        <p className="refs__note">Content pending review by a licensed optometrist.</p>
      </section>
    </aside>
  );
}
