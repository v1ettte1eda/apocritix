import { useEffect, useRef, useState } from "react";
import { drawFundusPhoto, type FundusSigns } from "../eye/fundusPhoto";
import { smooth } from "../data/glaucoma";
import { Prov } from "../ui/Provenance";
import { Illustrative } from "../ui/Controls";

type CondId = "diabetes" | "hypertension" | "papilledema" | "neuritis";

interface Cond {
  id: CondId;
  label: string;
  organ: "pancreas" | "heart" | "brain";
  title: string;
  link: string;
  signs: { name: string; text: string }[];
  can: string;
  cannot: string;
  urgent?: string;
  severe: string;
  draw: (s: number) => FundusSigns;
  source: { title: string; url: string };
}

const CONDS: Cond[] = [
  {
    id: "diabetes",
    label: "Diabetes",
    organ: "pancreas",
    title: "Diabetes and the retina",
    link: "Over time, high blood sugar can damage the tiny blood vessels of the retina. This is called diabetic retinopathy, and it often has no symptoms early on.",
    signs: [
      { name: "Microaneurysms", text: "Tiny bulges in weakened capillary walls, seen as small red dots." },
      { name: "Hemorrhages", text: "Small bleeds from leaky vessels." },
      { name: "Hard exudates", text: "Yellow deposits of fat and protein that leak out, often near the center." },
      { name: "Cotton-wool spots", text: "Fluffy white patches where small areas of retina lack blood flow." },
    ],
    can: "A dilated eye exam or retinal photo can show these changes in the retina, often before vision is affected. That's why people with diabetes are advised to have an eye exam at least once a year.",
    cannot: "It cannot diagnose diabetes. That takes blood tests such as an A1C. A normal-looking retina also doesn't rule diabetes out.",
    severe: "More signs, spreading around the center (illustrative)",
    draw: (s) => ({ microaneurysms: smooth(0, 0.5, s), hemorrhages: smooth(0.25, 0.85, s), exudates: smooth(0.4, 1, s), cottonWool: smooth(0.6, 1, s) }),
    source: { title: "NIDDK: Diabetic eye disease", url: "https://www.niddk.nih.gov/health-information/diabetes/overview/preventing-problems/diabetic-eye-disease" },
  },
  {
    id: "hypertension",
    label: "High blood pressure",
    organ: "heart",
    title: "Blood pressure and the retina",
    link: "The retina is the only place a doctor can look directly at small arteries without surgery. Long-term high blood pressure can narrow and stiffen them. This is called hypertensive retinopathy.",
    signs: [
      { name: "Narrowed arteries", text: "Arteries look thinner compared with the veins beside them." },
      { name: "Crossing changes (AV nicking)", text: "A vein looks pinched where a stiffened artery crosses it." },
      { name: "Hemorrhages and cotton-wool spots", text: "Bleeds and fluffy white patches can appear when pressure is higher." },
      { name: "Optic disc swelling", text: "In a sudden, severe rise in blood pressure the disc can swell. This is a medical emergency." },
    ],
    can: "An eye exam can show vessel changes linked to long-standing high blood pressure, which can prompt a check with a primary care doctor.",
    cannot: "It cannot measure blood pressure; a cuff does that. Mild vessel changes are common and don't diagnose hypertension on their own.",
    urgent: "Severe headache, vision changes and very high blood pressure together need emergency care.",
    severe: "Narrower vessels, then bleeds and disc swelling (illustrative)",
    draw: (s) => ({ narrowing: smooth(0, 0.6, s), nicking: smooth(0.2, 0.7, s), hemorrhages: 0.6 * smooth(0.5, 0.9, s), cottonWool: 0.7 * smooth(0.55, 0.95, s), swelling: smooth(0.85, 1, s) }),
    source: { title: "EyeWiki (American Academy of Ophthalmology): Hypertensive retinopathy", url: "https://eyewiki.aao.org/Hypertensive_Retinopathy" },
  },
  {
    id: "papilledema",
    label: "Brain: raised pressure",
    organ: "brain",
    title: "When pressure around the brain rises",
    link: "The optic nerve is wrapped in the same fluid that surrounds the brain. If pressure inside the skull rises, the optic disc can swell. This is called papilledema.",
    signs: [
      { name: "Blurred disc margins", text: "The edge of the optic disc becomes hard to see." },
      { name: "Raised, swollen disc", text: "The disc looks elevated and congested, and vessels may be hidden at its edge." },
    ],
    can: "A careful look at the optic disc can show swelling that needs urgent follow-up.",
    cannot: "Disc swelling has several possible causes. Finding the reason takes a medical evaluation and often brain imaging; an eye photo alone can't tell.",
    urgent: "New disc swelling, especially with headache, nausea or vision changes, needs same-day medical care.",
    severe: "Mild blurring to marked swelling (illustrative)",
    draw: (s) => ({ swelling: smooth(0.05, 1, s) }),
    source: { title: "EyeNet (American Academy of Ophthalmology): Case studies of optic disc edema", url: "https://www.aao.org/eyenet/article/case-studies-of-optic-disc-edema" },
  },
  {
    id: "neuritis",
    label: "Nerves: optic neuritis",
    organ: "brain",
    title: "Optic nerve inflammation",
    link: "Optic neuritis is inflammation of the optic nerve. It often causes pain on moving the eye and blurred vision in one eye, and it is sometimes the first sign of multiple sclerosis.",
    signs: [
      { name: "Often a normal-looking disc at first", text: "In many cases the inflammation is behind the eye, so the disc looks normal early on." },
      { name: "Pale disc later", text: "Weeks to months later, the disc can look paler as nerve fibers are lost." },
    ],
    can: "An eye exam, vision tests and OCT can help describe what's happening to the optic nerve and guide referral.",
    cannot: "It cannot diagnose multiple sclerosis. That takes a neurologist, an MRI and other tests. Research on retinal changes in conditions like Alzheimer's is ongoing and not used for diagnosis.",
    severe: "Normal-looking disc to pale disc months later (illustrative)",
    draw: (s) => ({ pallor: smooth(0.2, 1, s) }),
    source: { title: "EyeWiki (American Academy of Ophthalmology): Multiple sclerosis", url: "https://eyewiki.aao.org/Multiple_Sclerosis" },
  },
];

const NODES: Record<Cond["organ"], { x: number; y: number; label: string }> = {
  brain: { x: 100, y: 46, label: "Brain" },
  heart: { x: 110, y: 150, label: "Heart & vessels" },
  pancreas: { x: 92, y: 196, label: "Blood sugar" },
};
const EYE = { x: 116, y: 60 };

function BodyMap({ cond, onPick }: { cond: Cond; onPick: (id: CondId) => void }) {
  return (
    <svg className="bodymap" viewBox="0 0 200 330" role="group" aria-label="Body map: pick a connection">
      <defs>
        <linearGradient id="bodyg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="rgba(95,216,255,0.22)" />
          <stop offset="1" stopColor="rgba(155,140,255,0.06)" />
        </linearGradient>
      </defs>
      {/* simple silhouette */}
      <path
        className="bodymap__body"
        d="M100 16c17 0 28 13 28 30s-11 31-28 31-28-14-28-31 11-30 28-30z M100 82c-30 0-52 14-56 42l-8 74c-1 8 10 10 12 2l10-62 4 72-6 104c0 10 14 11 15 1l12-92h14l12 92c1 10 15 9 15-1l-6-104 4-72 10 62c2 8 13 6 12-2l-8-74c-4-28-26-42-56-42z"
        fill="url(#bodyg)"
      />
      <circle cx={EYE.x} cy={EYE.y} r="5" className="bodymap__eye" />
      {(Object.keys(NODES) as Cond["organ"][]).map((k) => {
        const n = NODES[k];
        const on = cond.organ === k;
        const first = CONDS.find((c) => c.organ === k)!;
        return (
          <g key={k}>
            {on && <path className="bodymap__link" d={`M${n.x} ${n.y} Q ${n.x + 50} ${(n.y + EYE.y) / 2} ${EYE.x} ${EYE.y}`} />}
            <g
              className={`bodymap__node${on ? " is-on" : ""}`}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={n.label}
              onClick={() => onPick(on ? cond.id : first.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(on ? cond.id : first.id))}
            >
              <rect x={n.x - 96} y={n.y - 15} width={112} height={30} rx={8} className="bodymap__hit" />
              <circle cx={n.x} cy={n.y} r="12" className="bodymap__halo" />
              <circle cx={n.x} cy={n.y} r="5.5" className="bodymap__dot" />
              <text x={n.x - 18} y={n.y + 4} textAnchor="end" className="bodymap__lab">
                {n.label}
              </text>
            </g>
          </g>
        );
      })}
      <text x={EYE.x + 10} y={EYE.y - 8} className="bodymap__lab bodymap__lab--eye">
        Eye
      </text>
    </svg>
  );
}

function Fundus({ signs }: { signs: FundusSigns }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawFundusPhoto(ref.current, { cdr: 0.32, signs, seed: 21, watermark: "EDUCATIONAL ILLUSTRATION · NOT A REAL SCAN" });
  }, [signs]);
  return <canvas ref={ref} width={800} height={600} className="body__fundus" role="img" aria-label="Illustrated retina showing the signs described" />;
}

export default function Body() {
  const [id, setId] = useState<CondId>("diabetes");
  const [sev, setSev] = useState(0.55);
  const cond = CONDS.find((c) => c.id === id)!;
  const signs = cond.draw(sev);

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">Eye & body</p>
        <h1 className="page__title">What your eyes can show about the rest of you</h1>
        <p className="page__lede">
          The retina is the one place where blood vessels and nerve tissue can be seen directly. That's why some conditions
          elsewhere in the body can leave signs in the eye.
        </p>
        <p className="provrow">
          <Prov kind="illustration" />
        </p>
        <Illustrative>
          These are textbook illustrations for learning. An eye exam can show signs that may be linked to these conditions, but it
          cannot diagnose them, and a single photo can't rule anything in or out. Nothing here is about the demo patient.
        </Illustrative>
      </header>

      <div className="chips" role="tablist" aria-label="Choose a condition">
        {CONDS.map((c) => (
          <button
            key={c.id}
            id={`body-${c.id}`}
            type="button"
            role="tab"
            aria-selected={c.id === id}
            className={`chip chip--lg${c.id === id ? " chip--on" : ""}`}
            onClick={() => setId(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <section className="body" aria-live="polite">
        <div className="body__map">
          <BodyMap cond={cond} onPick={setId} />
        </div>
        <div className="body__view">
          <Fundus signs={signs} />
          <label className="field" htmlFor="body-sev">
            <span className="field__row">
              <span>Illustrative severity</span>
              <span className="field__val">{sev < 0.05 ? "Healthy reference" : cond.severe.split(" (")[0]}</span>
            </span>
            <input id="body-sev" type="range" min={0} max={1} step={0.01} value={sev} style={{ ["--pct" as string]: `${sev * 100}%` }} onChange={(e) => setSev(+e.target.value)} />
          </label>
        </div>
        <article className="body__text">
          <h2 className="block__title">{cond.title}</h2>
          <p>{cond.link}</p>
          <h3>Signs an eye-care professional looks for</h3>
          <ul className="body__signs">
            {cond.signs.map((s) => (
              <li key={s.name}>
                <strong>{s.name}.</strong> {s.text}
              </li>
            ))}
          </ul>
          <div className="body__cc">
            <div>
              <h3>What an eye exam can do</h3>
              <p>{cond.can}</p>
            </div>
            <div>
              <h3>What it can't do</h3>
              <p>{cond.cannot}</p>
            </div>
          </div>
          {cond.urgent && (
            <p className="body__urgent" role="note">
              <strong>Get care now:</strong> {cond.urgent}
            </p>
          )}
          <p className="fine">
            Source:{" "}
            <a href={cond.source.url} target="_blank" rel="noopener noreferrer">
              {cond.source.title}
            </a>
          </p>
        </article>
      </section>
    </div>
  );
}
