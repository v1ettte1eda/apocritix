import { Prov } from "../ui/Provenance";
import { useMemo, useState } from "react";
import OpticNerveHead from "../glaucoma/OpticNerveHead";
import PressureFlow from "../glaucoma/PressureFlow";
import VisionSim from "../sim/VisionSim";
import { Illustrative, Scrubber, STAGE_TICKS, usePlayer } from "../ui/Controls";
import { cdrForStage, GLAUCOMA_SOURCES, rnflForStage, stageInfo } from "../data/glaucoma";
import { discHeight } from "../eye/fundus";

interface Props {
  stage: number;
  setStage: (s: number) => void;
  onWhatIf: () => void;
}

/** Depth profile through the disc, top (superior) to bottom (inferior). */
function Profile({ stage }: { stage: number }) {
  const W = 320;
  const H = 120;
  const path = (s: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const y = -2 + (i / 80) * 4;
      const h = discHeight(0, -y, s);
      const px = (i / 80) * W;
      const py = 38 - h * 95;
      pts.push(`${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return pts.join(" ");
  };
  const cur = path(stage);
  return (
    <figure className="profile">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cross-section depth of the optic disc, healthy reference compared with the current stage">
        <path d={`${cur} L${W},${H} L0,${H} Z`} className="profile__fill" />
        <path d={path(0)} className="profile__ref" />
        <path d={cur} className="profile__cur" />
        <text x="4" y={H - 6} className="profile__txt">
          Superior
        </text>
        <text x={W - 4} y={H - 6} textAnchor="end" className="profile__txt">
          Inferior
        </text>
      </svg>
      <figcaption>
        <span className="key key--ref" /> Healthy reference <span className="key key--cur" /> Current stage. Depth exaggerated for visibility.
      </figcaption>
    </figure>
  );
}

export default function Glaucoma({ stage, setStage, onWhatIf }: Props) {
  const [section, setSection] = useState(false);
  const [orbit, setOrbit] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const player = usePlayer(stage, setStage, 0, 1, 9000);
  const info = useMemo(() => stageInfo(stage), [stage]);
  // Rounded so the 3D surface rebuilds at most ~200 times across the slider
  const stage3d = Math.round(stage * 200) / 200;

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">Glaucoma · Education</p>
        <h1 className="page__title">What glaucoma does to the optic nerve</h1>
        <p className="page__lede">
          Glaucoma is a group of eye diseases that damage the optic nerve, usually without pain or early symptoms. Move the
          slider to see how the optic disc and side vision typically change as damage builds.
        </p>
        <Illustrative>
          The stages shown here are a teaching model of a typical course, not a picture or prediction of any person's eye,
          including the demo patient's. How glaucoma looks and progresses varies a lot from person to person.
        </Illustrative>
      </header>

      <section className="onh" aria-label="Optic nerve head model">
        <div className="onh__view">
          <OpticNerveHead stage={stage3d} section={section} playing={orbit} />
          <div className="onh__chips">
            <span className="tag tag--line">Optic nerve head · Right eye · ~4 mm across</span>
            <Prov kind="illustration" short />
          </div>
          <div className="toolbar toolbar--onh" role="toolbar" aria-label="Optic nerve view controls">
            <button id="onh-section" type="button" className={`tool${section ? " tool--on" : ""}`} aria-pressed={section} onClick={() => setSection((v) => !v)}>
              Cross-section
            </button>
            <button id="onh-orbit" type="button" className={`tool${orbit ? " tool--on" : ""}`} aria-pressed={orbit} onClick={() => setOrbit((v) => !v)}>
              Auto-orbit
            </button>
          </div>
        </div>

        <div className="onh__panel">
          <Scrubber
            id="stage"
            label="Illustrative stage"
            value={stage}
            min={0}
            max={1}
            step={0.005}
            onChange={setStage}
            onUserInput={player.stop}
            display={info.label}
            ticks={STAGE_TICKS}
            playing={player.playing}
            onTogglePlay={player.toggle}
          />

          <dl className="readouts">
            <div>
              <dt>Cup-to-disc (vertical)</dt>
              <dd>{cdrForStage(stage).toFixed(2)}</dd>
            </div>
            <div>
              <dt>Nerve fiber layer</dt>
              <dd>{rnflForStage(stage)}%</dd>
            </div>
            <div>
              <dt>Neuroretinal rim</dt>
              <dd>{stage < 0.15 ? "Full" : stage < 0.42 ? "Thinning" : stage < 0.72 ? "Thin" : "Very thin"}</dd>
            </div>
          </dl>
          <p className="fine">Values are illustrative. Nerve fiber layer is shown relative to a healthy reference.</p>

          <Profile stage={stage} />

          <dl className="stage-notes">
            <div>
              <dt>Optic disc</dt>
              <dd>{info.disc}</dd>
            </div>
            <div>
              <dt>Visual field</dt>
              <dd>{info.field}</dd>
            </div>
            <div>
              <dt>What people notice</dt>
              <dd>{info.experience}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="block" aria-labelledby="vision-h">
        <div className="block__head">
          <div>
            <p className="eyebrow">Side-by-side vision</p>
            <h2 id="vision-h" className="block__title">
              How side vision can change
            </h2>
          </div>
          <Prov kind="illustration" short />
          <button id="vision-overlay" type="button" className={`tool tool--boxed${overlay ? " tool--on" : ""}`} aria-pressed={overlay} onClick={() => setOverlay((v) => !v)}>
            Highlight affected areas
          </button>
        </div>
        <div className="pair">
          <VisionSim stage={0} label="Typical vision" sublabel="Looking at the cross in the center" tone="neutral" />
          <VisionSim stage={stage} overlay={overlay} label={`${info.label}`} sublabel="Right eye only, illustrative" />
        </div>
        <p className="fine fine--wide">
          People with glaucoma rarely see black patches. Missing areas tend to look blurred, faded or simply absent, and the
          brain and the other eye fill in the gaps, so early loss goes unnoticed. This view shows one eye with the other
          covered, as in a visual field test. It is an approximation; it cannot show what any individual sees.
        </p>
        <div className="why">
          <h3>Why loss usually starts at the edges</h3>
          <p>
            Nerve fibers from the outer retina sweep around the center in arcs and enter the top and bottom of the optic disc. Those
            parts of the rim tend to thin first, so early losses appear as arc-shaped or step-shaped gaps above or below the center,
            often on the nose side. Central reading vision is usually kept until late, which is why glaucoma goes unnoticed.
          </p>
        </div>
      </section>

      <section className="block" aria-labelledby="pressure-h">
        <div className="block__head">
          <div>
            <p className="eyebrow">Eye pressure</p>
            <h2 id="pressure-h" className="block__title">
              Where eye pressure comes from
            </h2>
          </div>
        </div>
        <p className="block__lede">
          The front of the eye is filled with a clear fluid that is made and drained all day. When it drains more slowly than it
          is made, pressure rises. High pressure is the main risk factor for glaucoma that treatment can change.
        </p>
        <PressureFlow />
      </section>

      <section className="block" aria-labelledby="treat-h">
        <div className="block__head">
          <div>
            <p className="eyebrow">Treatment</p>
            <h2 id="treat-h" className="block__title">
              How glaucoma is usually managed
            </h2>
          </div>
        </div>
        <div className="cards3">
          <article className="card">
            <h3>Eye drops</h3>
            <p>The most common first step. Different drops either reduce how much fluid the eye makes or help it drain.</p>
          </article>
          <article className="card">
            <h3>Laser treatment</h3>
            <p>
              A short in-office laser procedure (such as selective laser trabeculoplasty) can improve drainage. Some people now start
              with laser instead of drops.
            </p>
          </article>
          <article className="card">
            <h3>Surgery</h3>
            <p>When drops and laser aren't enough, surgery can create or improve a drainage path.</p>
          </article>
        </div>
        <div className="cta">
          <p>
            Lost nerve fibers do not grow back, but lowering pressure can slow or stop further loss. Your eye-care professional
            decides which treatment fits you; this page doesn't recommend any.
          </p>
          <button id="to-whatif" type="button" className="btn" onClick={onWhatIf}>
            Compare what-if scenarios
          </button>
        </div>
      </section>

      <section className="refs refs--page">
        <h3 className="list__heading">Sources</h3>
        <ul>
          {GLAUCOMA_SOURCES.map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                {r.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
