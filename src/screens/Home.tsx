import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { findingsFor, useExam } from "../data/live";
import ValueCalc from "./ValueCalc";
import AnimatedLogo from "../ui/AnimatedLogo";
import Journey from "./Journey";
import ListenButton from "../ui/ListenButton";
import type { ScreenId } from "../ui/Screens";

const HeroEye = lazy(() => import("../eye/HeroEye"));

// Product name is not final. Change it here and in App.tsx.
const NAME = "Apocritix";

interface Props {
  onTour: () => void;
  onGo: (s: ScreenId) => void;
}

const STATS = [
  {
    value: "40–80%",
    label: "of medical information patients are told is forgotten almost immediately",
    source: "Kessels, Journal of the Royal Society of Medicine, 2003",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC539473",
  },
  {
    value: "50%",
    label: "of people with glaucoma don't know they have it",
    source: "U.S. Centers for Disease Control and Prevention",
    url: "https://www.cdc.gov/vision-health/about-eye-disorders/glaucoma.html",
  },
  {
    value: "1 in 3",
    label: "glaucoma patients report not using their eye drops as prescribed",
    source: "Journal of Ocular Pharmacology and Therapeutics, 2019",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6533777",
  },
];

const STEPS = [
  { title: "The exam", text: "The optometrist adds the visit's retinal photo and findings: eye pressure, cup-to-disc ratio, OCT and visual field." },
  { title: "See it in 3D", text: "In the exam room, the patient sees those results on an interactive 3D eye instead of a printout." },
  { title: "Understand it", text: "Animated optic nerve changes, side-by-side vision and what-if scenarios show why treatment matters." },
  { title: "Take it home", text: "The practice sends a personal take-home page the patient can revisit and share with family." },
];

const FEATURES: { id: ScreenId; title: string; text: string; icon: string }[] = [
  { id: "overview", title: "Optometrist workspace", text: "Add the visit's retinal photo and findings; results appear in plain language.", icon: "M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5" },
  { id: "history", title: "Visit history", text: "Compare exams and photos across appointments with a before/after slider.", icon: "M12 7v5l3 2 M3 12a9 9 0 1 0 3-6.7 M3 4v4h4" },
  { id: "explore", title: "Interactive 3D eye", text: "Thirteen structures, cutaway views, and the patient's own cup ratio.", icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" },
  { id: "glaucoma", title: "Glaucoma in motion", text: "A 3D optic nerve that changes stage by stage, with matching vision.", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
  { id: "whatif", title: "What-if scenarios", text: "Treatment followed vs. missed, side by side over ten years.", icon: "M4 19l5-7 4 4 7-10 M15 6h5v5" },
  { id: "body", title: "Eye & body", text: "How diabetes, blood pressure and the brain can show up in the eye.", icon: "M12 4a2 2 0 1 0 0 .01 M8 9h8 M12 9v6 M9 21l3-6 3 6 M7 12l5-3 5 3" },
  { id: "ask", title: "Ask about your eye", text: "Answers from reviewed content and the patient's record. No guessing.", icon: "M4 5h16v11H9l-5 4z M9 10h6" },
  { id: "share", title: "Take-home in 5 languages", text: "A personal page after the visit, with a quick understanding check and a drop reminder.", icon: "M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6" },
  { id: "conditions", title: "More conditions", text: "Childhood myopia, diabetic eye disease and macular degeneration, with vision simulations.", icon: "M4 5h7v7H4z M13 5h7v7h-7z M4 14h7v6H4z M13 14h7v6h-7z" },
  { id: "practice", title: "Practice dashboard", text: "Who opened their take-home, understanding before and after, and who may need a call.", icon: "M4 20V10 M10 20V4 M16 20v-7 M3 20h18" },
];

const PRINCIPLES = [
  { title: "Clinician-entered, never inferred", text: "Patient results come only from what the optometrist records. Nothing is read from images." },
  { title: "Illustrative means illustrative", text: "Every simulation and scenario is labeled as education, not a prediction for any person." },
  { title: "No diagnosis, no dosing", text: "The assistant answers from reviewed content and sends treatment questions back to the doctor." },
  { title: "Safety first", text: "Emergency symptoms trigger a clear \"get care now\" message, every time." },
];


/** Reveal [data-reveal] elements as they scroll into view. */
function useReveal(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia?.("(hover: none) and (pointer: coarse)").matches;
    if (reduce || touch || typeof IntersectionObserver === "undefined") {
      items.forEach((i) => i.classList.add("in"));
      return;
    }
    el.classList.add("site--anim");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px 15% 0px" },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

/** Counts the numbers inside a stat ("40–80%") up from zero once visible. */
function CountUp({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / 1400);
        const ease = 1 - Math.pow(1 - k, 3);
        setShown(text.replace(/\d+/g, (n) => String(Math.round(Number(n) * ease))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text]);
  return (
    <p ref={ref} className="statcard__value" aria-label={text}>
      {shown}
    </p>
  );
}

/** Cursor-following glow on cards. */
function spot(e: RPointerEvent<HTMLDivElement>) {
  const card = (e.target as Element).closest<HTMLElement>(".spot");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--my", `${e.clientY - r.top}px`);
}


const TEAM_EMAIL = "v1ett.te1eda@gmail.com";
const BRAND_IG = { handle: "@apocritix", url: "https://www.instagram.com/apocritix/" };

/** An email shown as selectable text, with a copy button (mail links don't open for every viewer). */
function Email({ address, id }: { address: string; id: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const r = document.createRange();
      const el = document.getElementById(id);
      if (el) {
        r.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
      }
    }
  };
  return (
    <span className="email">
      <a id={id} className="email__addr" href={`mailto:${address}`}>
        {address}
      </a>
      <button id={`${id}-copy`} type="button" className="email__copy" onClick={copy} aria-label={`Copy ${address}`}>
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

const ICONS = {
  in: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.79-1.7-2.79-1.7 0-1.96 1.33-1.96 2.7V21h-4z",
  ig: "M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2zM17.3 5.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM12 2.6c-2.6 0-2.9 0-3.9.06-3.5.16-5.4 2.1-5.5 5.5C2.6 9.1 2.6 9.4 2.6 12s0 2.9.06 3.9c.16 3.5 2.1 5.4 5.5 5.5 1 .05 1.3.06 3.9.06s2.9 0 3.9-.06c3.5-.16 5.4-2.1 5.5-5.5.05-1 .06-1.3.06-3.9s0-2.9-.06-3.9c-.16-3.4-2.1-5.4-5.5-5.5-1-.05-1.3-.06-3.9-.06zm0 1.7c2.5 0 2.8 0 3.8.06 2.5.11 3.7 1.3 3.8 3.8.05 1 .06 1.3.06 3.8s0 2.8-.06 3.8c-.11 2.5-1.3 3.7-3.8 3.8-1 .05-1.3.06-3.8.06s-2.8 0-3.8-.06c-2.5-.11-3.7-1.3-3.8-3.8-.05-1-.06-1.3-.06-3.8s0-2.8.06-3.8c.11-2.5 1.3-3.7 3.8-3.8 1-.05 1.3-.06 3.8-.06z",
};

function Social({ kind, href, label, id }: { kind: keyof typeof ICONS; href: string; label: string; id: string }) {
  return (
    <a id={id} className="social" href={href} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[kind]} />
      </svg>
      {label}
    </a>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Home({ onTour, onGo }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);
  const heroRef = useRef<HTMLElement>(null);
  const [heroOn, setHeroOn] = useState(true);
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setHeroOn(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const findings = findingsFor(useExam());
  const find = (id: string) => findings.find((f) => f.id === id);
  const iop = find("iop");
  const cdr = find("cdr");
  const rnfl = find("rnfl");
  return (
    <div className="site" ref={root} onPointerMove={spot}>
      {/* Hero */}
      <section className="hero" ref={heroRef}>
        <div className="hero__visual" aria-hidden="true">
          <Suspense fallback={<div className="hero__loading" />}>
            <HeroEye active={heroOn} />
          </Suspense>
          <div className="hero__grid" />
        </div>
        <div className="hero__hud" aria-label="Sample findings for the fictional demo patient">
          <span className="hud-chip hud-chip--a">
            <b>Optic nerve</b>
            <em>Cup-to-disc {cdr?.od}</em>
            <i>Right eye</i>
          </span>
          <span className="hud-chip hud-chip--b">
            <b>Eye pressure</b>
            <em>{iop?.od}</em>
            <i>Typical {iop?.typical}</i>
          </span>
          <span className="hud-chip hud-chip--c">
            <b>Nerve fiber layer</b>
            <em>{rnfl?.od}</em>
            <i>OCT average</i>
          </span>
          <span className="hud-note">Fictional patient · sample data</span>
        </div>
        <div className="hero__copy">
          <AnimatedLogo className="alogo--hero" />
          <p className="eyebrow">Patient education for eye care</p>
          <h1 className="hero__title">
            <span className="hero__line">See your diagnosis.</span>
            <span className="hero__line hero__line--grad">Understand your eyes.</span>
          </h1>
          <p className="hero__lede">
            {NAME} turns a patient's exam results into an interactive 3D experience they explore in the exam room and at home, so
            people with glaucoma understand what's happening and why treatment matters.
          </p>
          <div className="hero__cta">
            <button id="home-tour" type="button" className="btn btn--lg" onClick={onTour}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 2.5v11a.6.6 0 0 0 .9.5l9-5.5a.6.6 0 0 0 0-1l-9-5.5a.6.6 0 0 0-.9.5z" />
              </svg>
              Watch the guided demo
            </button>
            <button id="home-app" type="button" className="btn btn--ghost btn--lg" onClick={() => onGo("overview")}>
              Explore the app
            </button>
            <ListenButton
              id="hero"
              label="Listen"
              text={`${NAME}. See your diagnosis. Understand your eyes. ${NAME} turns a patient's exam results into an interactive 3D experience they explore in the exam room and at home, so people with glaucoma understand what's happening and why treatment matters.`}
            />
          </div>
          <ul className="hero__trust">
            <li>Educational, not diagnostic</li>
            <li>Built on clinician-entered findings</li>
            <li>Runs in any browser</li>
          </ul>
        </div>
      </section>

      <Journey onTour={onTour} onExplore={() => onGo("explore")} />

      {/* Problem */}
      <section id="sec-problem" className="sec" aria-labelledby="prob-h" data-reveal>
        <div className="sec__top">
          <p className="eyebrow">The problem</p>
          <ListenButton id="sec-problem" target="sec-problem" />
        </div>
        <h2 id="prob-h" className="sec__title">
          Patients leave the exam room with a diagnosis they don't understand.
        </h2>
        <div className="stats3">
          {STATS.map((s) => (
            <figure key={s.value} className="statcard spot" data-reveal>
              <CountUp text={s.value} />
              <p className="statcard__label">{s.label}</p>
              <figcaption>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.source}
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="sec__lede">
          Glaucoma is painless and silent until vision is lost, and lost vision doesn't come back. When patients can't picture what's
          happening to the optic nerve, a nightly eye drop is easy to skip.
        </p>
      </section>

      {/* Today vs. with the product */}
      <section id="sec-vs" className="sec" aria-labelledby="vs-h">
        <div className="sec__top" data-reveal>
          <p className="eyebrow">The difference</p>
          <ListenButton id="sec-vs" target="sec-vs" />
        </div>
        <h2 id="vs-h" className="sec__title" data-reveal>
          Same exam. A completely different conversation.
        </h2>
        <div className="vs">
          <article className="vs__card vs__card--paper" data-reveal>
            <p className="vs__label">Today</p>
            <div className="paper">
              <p className="paper__head">VISIT SUMMARY · RIGHT EYE</p>
              <p>IOP ........... {iop?.od}</p>
              <p>C/D ratio ..... {cdr?.od}</p>
              <p>RNFL avg ...... {rnfl?.od}</p>
              <p>Visual field .. nasal step</p>
              <p className="paper__dx">Assessment: early POAG</p>
              <p className="paper__rx">Plan: drops nightly. Return 8 wks.</p>
            </div>
            <ul className="vs__list">
              <li>Numbers and abbreviations on a printout</li>
              <li>A quick verbal explanation, mostly forgotten</li>
              <li>Nothing to show family at home</li>
              <li>No pain, so the drops feel optional</li>
            </ul>
          </article>
          <article className="vs__card vs__card--glow spot" data-reveal>
            <p className="vs__label vs__label--on">With {NAME}</p>
            <div className="glowpanel">
              <div className="glowpanel__row">
                <span>Optic nerve</span>
                <span className="meter">
                  <i style={{ width: "55%" }} />
                </span>
                <b>{cdr?.od}</b>
              </div>
              <div className="glowpanel__row">
                <span>Eye pressure</span>
                <span className="meter meter--warn">
                  <i style={{ width: "60%" }} />
                </span>
                <b>{iop?.od}</b>
              </div>
              <div className="glowpanel__row">
                <span>Nerve fibers</span>
                <span className="meter">
                  <i style={{ width: "66%" }} />
                </span>
                <b>{rnfl?.od}</b>
              </div>
              <p className="glowpanel__plain">"The cup in your right optic nerve is larger than last year. Here's what that means."</p>
            </div>
            <ul className="vs__list vs__list--on">
              <li>Her own results, explained on a 3D eye</li>
              <li>Watch what glaucoma does, stage by stage</li>
              <li>A take-home page to revisit and share</li>
              <li>A clear picture of why the drops matter</li>
            </ul>
          </article>
        </div>
      </section>

      {/* How it works */}
      <section id="sec-how" className="sec" aria-labelledby="how-h">
        <div className="sec__top">
          <p className="eyebrow">How it works</p>
          <ListenButton id="sec-how" target="sec-how" />
        </div>
        <h2 id="how-h" className="sec__title" data-reveal>
          From exam to understanding, in four steps.
        </h2>
        <ol className="steps4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="stepcard spot" data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="stepcard__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section id="sec-product" className="sec" aria-labelledby="feat-h">
        <div className="sec__top">
          <p className="eyebrow">Inside the product</p>
          <ListenButton id="sec-product" target="sec-product" />
        </div>
        <h2 id="feat-h" className="sec__title" data-reveal>
          Ten tools, one patient story.
        </h2>
        <div className="feat6">
          {FEATURES.map((f, i) => (
            <button key={f.id} id={`home-feat-${f.id}`} type="button" className="featcard spot" data-reveal style={{ transitionDelay: `${(i % 3) * 90}ms` }} onClick={() => onGo(f.id)}>
              <span className="featcard__icon">
                <Icon d={f.icon} />
              </span>
              <span className="featcard__title">{f.title}</span>
              <span className="featcard__text">{f.text}</span>
              <span className="featcard__go">Open →</span>
            </button>
          ))}
        </div>
      </section>

      {/* Practices + safety */}
      <section id="sec-practices" className="sec sec--split" aria-labelledby="prac-h">
        <div>
          <div className="sec__top">
            <p className="eyebrow">For practices</p>
            <ListenButton id="sec-practices" target="sec-practices" />
          </div>
          <h2 id="prac-h" className="sec__title" data-reveal>
            Built around the optometrist's visit.
          </h2>
          <ul className="ticks">
            <li>Uses the findings optometrists already record. No new equipment.</li>
            <li>Designed to make the glaucoma conversation shorter and clearer.</li>
            <li>A take-home page keeps patients engaged between visits.</li>
            <li>Browser-based: works on the exam-room screen, a tablet or a phone.</li>
            <li>Practice subscription model, with pricing being validated with optometrists now.</li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Our safety principles</p>
          <div className="principles">
            {PRINCIPLES.map((p) => (
              <article key={p.title} className="principle spot" data-reveal>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Practice value */}
      <section id="sec-value" className="sec" aria-labelledby="val-h">
        <p className="eyebrow" data-reveal>
          For practices
        </p>
        <h2 id="val-h" className="sec__title" data-reveal>
          What it could be worth to your practice.
        </h2>
        <p className="sec__lede" data-reveal>
          Plug in your own numbers. Patients who understand their glaucoma are more likely to come back for follow-up, and a
          clear visual explanation can take less chair time than a verbal one.
        </p>
        <div data-reveal>
          <ValueCalc />
        </div>
      </section>

      {/* Team */}
      <section id="sec-team" className="sec" aria-labelledby="team-h">
        <div className="sec__top">
          <p className="eyebrow">Team</p>
          <ListenButton id="sec-team" target="sec-team" />
        </div>
        <h2 id="team-h" className="sec__title" data-reveal>
          Two founders, two disciplines.
        </h2>
        <div className="team">
          <article className="person spot" data-reveal>
            <span className="person__avatar" aria-hidden="true">
              A
            </span>
            <div>
              <h3>Annette</h3>
              <p className="person__role">Co-founder · UNLV Honors College, psychology</p>
              <p>Human behavior and UX: how patients take in, remember and act on what their doctor tells them.</p>
              <div className="person__contact">
                <Email id="email-annette" address="aannette.alexander@gmail.com" />
                <span className="person__social">
                  <Social id="li-annette" kind="in" href="https://www.linkedin.com/in/annette-alexander-1" label="LinkedIn" />
                  <Social id="ig-annette" kind="ig" href="https://www.instagram.com/v1ett/" label="@v1ett" />
                </span>
              </div>
            </div>
          </article>
          <article className="person spot" data-reveal>
            <span className="person__avatar" aria-hidden="true">
              B
            </span>
            <div>
              <h3>Bradlee</h3>
              <p className="person__role">Co-founder · Vanderbilt University, physics</p>
              <p>Computational modeling and 3D visualization: turning clinical measurements into something people can see.</p>
              <div className="person__contact">
                <Email id="email-bradlee" address="bradlee.tejeda@gmail.com" />
                <span className="person__social">
                  <Social id="li-bradlee" kind="in" href="https://www.linkedin.com/in/bradlee-tejeda-759317313/" label="LinkedIn" />
                  <Social id="ig-bradlee" kind="ig" href="https://www.instagram.com/te1eda/" label="@te1eda" />
                </span>
              </div>
            </div>
          </article>
          <article className="person person--open spot" data-reveal>
            <span className="person__avatar" aria-hidden="true">
              +
            </span>
            <div>
              <h3>Clinical advisors</h3>
              <p className="person__role">Joining now</p>
              <p>We're working with Las Vegas optometrists to review content and test the product with patients.</p>
            </div>
          </article>
        </div>
      </section>

      {/* CTA */}
      <section className="ctaband" aria-labelledby="cta-h" data-reveal>
        <h2 id="cta-h" className="sec__title">
          See it the way a patient would.
        </h2>
        <p>Take the two-minute guided demo, or try every screen yourself with a fictional patient.</p>
        <div className="hero__cta">
          <button id="cta-tour" type="button" className="btn btn--lg" onClick={onTour}>
            Watch the guided demo
          </button>
          <button id="cta-app" type="button" className="btn btn--ghost btn--lg" onClick={() => onGo("explore")}>
            Open the 3D eye
          </button>
        </div>
        <p className="ctaband__contact">
          Optometrists interested in a pilot, or anyone with questions: <Email id="email-team" address={TEAM_EMAIL} />
        </p>
        <p className="ctaband__follow">
          Follow the journey <Social id="ig-brand" kind="ig" href={BRAND_IG.url} label={BRAND_IG.handle} />
        </p>
      </section>

      <footer className="sitefoot">
        <p>
          <strong>{NAME}</strong> · Educational prototype. The patient and her results are fictional. Not a medical
          device and not a substitute for an eye exam. Preparing for the 2027 VSP Vision Innovation Challenge.
        </p>
        <p>
          Contact: <a href={`mailto:${TEAM_EMAIL}`}>{TEAM_EMAIL}</a> · Instagram:{" "}
          <a href={BRAND_IG.url} target="_blank" rel="noopener noreferrer">
            {BRAND_IG.handle}
          </a>
        </p>
      </footer>
    </div>
  );
}
