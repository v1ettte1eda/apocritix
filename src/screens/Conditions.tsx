import { useEffect, useRef, useState } from "react";
import { renderCondition, type CondKind } from "../sim/conditions";
import { SCENE_H, SCENE_W } from "../sim/vision";
import type { StructureId } from "../data/anatomy";
import { Prov } from "../ui/Provenance";

/**
 * Patient education for more conditions, reusing the 3D reference eye and the
 * vision-simulation scene. General education only: no diagnosis, no treatment advice.
 */

interface Condition {
  id: "glaucoma" | CondKind;
  name: string;
  short: string;
  who: string;
  what: string;
  why: string;
  structure: StructureId;
  structureLabel: string;
  exam: string;
  care: string;
  urgent?: string;
  ask: string[];
  simLabel?: string;
  simNote?: string;
}

const CONDITIONS: Condition[] = [
  {
    id: "glaucoma",
    name: "Glaucoma",
    short: "Damage to the optic nerve, often linked to eye pressure",
    who: "Adults, especially over 60, with a family history, or of African or Hispanic descent",
    what: "The optic nerve carries signals from the eye to the brain. In glaucoma its fibers are slowly lost, usually starting with side vision.",
    why: "Most people notice nothing until a lot of vision is gone, and lost vision does not come back. Found early, treatment can usually slow or stop it.",
    structure: "disc",
    structureLabel: "the optic disc",
    exam: "Eye pressure check, a look at the optic nerve, an OCT scan of the nerve fiber layer, and a visual field test.",
    care: "Treatment lowers eye pressure, most often with daily eye drops, sometimes laser or surgery. Your eye doctor decides what fits.",
    ask: ["What is my eye pressure, and what is my target?", "How do my scans compare with last time?", "When should I come back?"],
  },
  {
    id: "myopia",
    name: "Myopia in children",
    short: "Nearsightedness: far things look blurry",
    who: "Children and teens; more common when parents are nearsighted",
    what: "The eye grows a little too long, so light from far away focuses in front of the retina instead of on it. Close things stay clear; distant things blur.",
    why: "Myopia usually gets worse while a child grows. Higher myopia raises the risk of retinal detachment, glaucoma and myopic macular degeneration later in life.",
    structure: "retina",
    structureLabel: "the retina",
    exam: "A vision check and refraction, and in some practices a measurement of the eye's length to track growth over time.",
    care: "Glasses or contact lenses help a child see clearly. Many practices also offer myopia management options aimed at slowing it; your eye doctor decides what fits. Studies link more time outdoors with less myopia developing.",
    ask: ["How much has my child's prescription changed this year?", "Is my child a candidate for myopia management?", "How often should we come back?"],
    simLabel: "Nearsighted, without glasses",
    simNote: "Distance blur, illustrative",
  },
  {
    id: "diabetic",
    name: "Diabetic eye disease",
    short: "Changes in the retina's blood vessels from diabetes",
    who: "Anyone with type 1 or type 2 diabetes; risk grows the longer someone has had diabetes",
    what: "Over time, high blood sugar can damage the tiny blood vessels in the retina. They can leak or bleed, and fragile new vessels can grow.",
    why: "It often causes no symptoms at first. It is a leading cause of vision loss in working-age adults, and finding it early protects sight.",
    structure: "vessels",
    structureLabel: "the retinal blood vessels",
    exam: "A dilated eye exam or retinal photos, usually at least once a year for people with diabetes.",
    care: "Keeping blood sugar, blood pressure and cholesterol in the ranges your doctors set protects the eyes too. Treatments exist for later stages; your eye doctor decides when they're needed.",
    ask: ["Do my retinal photos show any changes from diabetes?", "How often should I have my eyes checked?", "Can my results be sent to my primary care doctor?"],
    simLabel: "Diabetic eye disease",
    simNote: "Spots and blur, illustrative",
  },
  {
    id: "amd",
    name: "Macular degeneration",
    short: "Wear on the macula, the center of sharp vision",
    who: "Mostly adults over 55; higher risk with smoking or a family history",
    what: "The macula is the small center of the retina used for reading and recognizing faces. In age-related macular degeneration (AMD) it slowly wears down. Dry AMD progresses slowly; wet AMD involves leaking vessels and can change vision quickly.",
    why: "It affects central vision while side vision usually stays. Wet AMD needs prompt care, so changes should be reported right away.",
    structure: "macula",
    structureLabel: "the macula",
    exam: "A dilated exam and an OCT scan of the macula. Some patients also use an Amsler grid at home to watch for wavy or missing lines.",
    care: "Not smoking and a healthy diet support eye health. For some people, your eye doctor may discuss specific eye vitamins or, for wet AMD, injections.",
    urgent: "New wavy lines, a dark spot in the center, or a sudden change in central vision: call your eye doctor the same day.",
    ask: ["Is my AMD dry or wet, and how early or advanced?", "Should I use an Amsler grid at home?", "What changes should make me call right away?"],
    simLabel: "Macular degeneration",
    simNote: "Central blur, illustrative",
  },
];

function Sim({ kind, amount, label, note }: { kind: CondKind | null; amount: number; label: string; note: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => ref.current && renderCondition(ref.current, kind, amount));
    return () => cancelAnimationFrame(id);
  }, [kind, amount]);
  return (
    <figure className="vision">
      <canvas ref={ref} width={SCENE_W} height={SCENE_H} className="vision__canvas" role="img" aria-label={`${label}. ${note}`} />
      <figcaption className="vision__cap">
        <span className={`vision__label${kind ? " vision__label--sim" : ""}`}>{label}</span>
        <span className="vision__sub">{note}</span>
      </figcaption>
    </figure>
  );
}

export default function Conditions({ onExplore, onGlaucoma }: { onExplore: (id: StructureId) => void; onGlaucoma: () => void }) {
  const [pick, setPick] = useState<Condition["id"]>("myopia");
  const [amount, setAmount] = useState(0.55);
  const c = CONDITIONS.find((x) => x.id === pick)!;

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">Conditions · Patient education</p>
        <h1 className="page__title">One platform for the conversations that matter</h1>
        <p className="page__lede">
          The same 3D eye and vision simulations explain other common conditions. General education to support the visit, not a
          diagnosis.
        </p>
      </header>

      <div className="cond__tabs" role="tablist" aria-label="Conditions">
        {CONDITIONS.map((x) => (
          <button
            key={x.id}
            id={`cond-${x.id}`}
            type="button"
            role="tab"
            aria-selected={pick === x.id}
            aria-controls="cond-panel"
            className={`cond__tab${pick === x.id ? " cond__tab--on" : ""}`}
            onClick={() => setPick(x.id)}
          >
            <span className="cond__tabname">{x.name}</span>
            <span className="cond__tabshort">{x.short}</span>
          </button>
        ))}
      </div>

      <section id="cond-panel" role="tabpanel" aria-labelledby={`cond-${c.id}`} className="cond">
        <div className="cond__body">
          <h2 className="cond__title">{c.name}</h2>
          <p className="cond__who">
            <span>Who it affects</span>
            {c.who}
          </p>
          <h3>What's happening</h3>
          <p>{c.what}</p>
          <h3>Why it matters</h3>
          <p>{c.why}</p>
          <h3>What the exam looks at</h3>
          <p>{c.exam}</p>
          <h3>How it's usually managed</h3>
          <p>{c.care}</p>
          {c.urgent && <p className="cond__urgent">{c.urgent}</p>}
          <h3>Questions to ask your eye doctor</h3>
          <ul className="cond__ask">
            {c.ask.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <div className="cond__actions">
            <button id="cond-3d" type="button" className="btn btn--sm" onClick={() => onExplore(c.structure)}>
              See {c.structureLabel} in 3D
            </button>
            {c.id === "glaucoma" && (
              <button id="cond-glaucoma" type="button" className="btn btn--sm btn--ghost" onClick={onGlaucoma}>
                Open the full glaucoma lesson
              </button>
            )}
          </div>
        </div>

        <div className="cond__sim">
          {c.id === "glaucoma" ? (
            <div className="cond__simnote">
              <p>The glaucoma lesson has the full side-by-side vision simulation, the 3D optic nerve and the pressure explainer.</p>
              <button id="cond-glaucoma-sim" type="button" className="btn btn--sm" onClick={onGlaucoma}>
                Open the glaucoma simulation
              </button>
            </div>
          ) : (
            <>
              <div className="cond__pair">
                <Sim kind={null} amount={0} label="Typical vision" note="Looking at the cross in the center" />
                <Sim kind={c.id as CondKind} amount={amount} label={c.simLabel ?? c.name} note={c.simNote ?? "Illustrative"} />
              </div>
              <label className="cond__slider" htmlFor="cond-amount">
                <span>Milder</span>
                <input id="cond-amount" type="range" min={0.15} max={1} step={0.05} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
                <span>More advanced</span>
              </label>
              <p className="fine">
                <Prov kind="illustration" short /> A general illustration of how this can look. Everyone's vision is different, and this
                is not a prediction for any person.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
