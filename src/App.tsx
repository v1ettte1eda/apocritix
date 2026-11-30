import { flushSync } from "react-dom";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExplorerContext, type ExplorerState } from "./state";
import { STRUCTURE_BY_ID, type StructureId } from "./data/anatomy";
import { DEMO_PATIENT } from "./data/patient";
import { addImage, CURRENT_VISIT, getExam, getImages, MAYA_EXAM, removeImage, setExam, useExam, type Exam } from "./data/live";
import { loadShare, parseShareHash } from "./data/sharing";
import { REFERENCE_CDR } from "./data/glaucoma";
import StructurePanel from "./ui/StructurePanel";
import { SCREENS, type ScreenId } from "./ui/Screens";
import { DEFAULT_SHARE, type ShareConfig } from "./screens/shareConfig";
import Tour, { type TourStep } from "./ui/Tour";
import AnimatedLogo from "./ui/AnimatedLogo";
import JumpMenu from "./ui/JumpMenu";
import Intro from "./ui/Intro";

const Viewer = lazy(() => import("./eye/Viewer"));
const Overview = lazy(() => import("./screens/Overview"));
const Glaucoma = lazy(() => import("./screens/Glaucoma"));
const WhatIf = lazy(() => import("./screens/WhatIf"));
const Ask = lazy(() => import("./screens/Ask"));
const Share = lazy(() => import("./screens/Share"));
const Home = lazy(() => import("./screens/Home"));
const History = lazy(() => import("./screens/History"));
const Body = lazy(() => import("./screens/Body"));
const Conditions = lazy(() => import("./screens/Conditions"));
const Practice = lazy(() => import("./screens/Practice"));
const PatientHome = lazy(() => import("./screens/Share").then((m) => ({ default: m.PatientHome })));

// The company name is not final. Change it here in one place.
const APP_NAME = "Apocritix";

function readScreen(): ScreenId {
  if (parseShareHash(location.hash)) return "share";
  const h = location.hash.replace("#", "");
  return (SCREENS.find((s) => s.id === h)?.id ?? "home") as ScreenId;
}

const ICON_PATHS: Record<ScreenId, string> = {
  home: "M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6",
  overview: "M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5",
  explore: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  glaucoma: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 3v5 M12 16v5",
  whatif: "M4 19l5-7 4 4 7-10 M15 6h5v5",
  conditions: "M4 5h7v7H4z M13 5h7v7h-7z M4 14h7v6H4z M13 14h7v6h-7z",
  practice: "M4 20V10 M10 20V4 M16 20v-7 M3 20h18",
  history: "M12 7v5l3 2 M3 12a9 9 0 1 0 3-6.7 M3 4v4h4",
  body: "M12 4a2 2 0 1 0 0 .01 M8 9h8 M12 9v6 M9 21l3-6 3 6 M7 12l5-3 5 3",
  ask: "M4 5h16v11H9l-5 4z M9 10h6",
  share: "M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6",
};

function RailIcon({ id }: { id: ScreenId }) {
  return (
    <svg className="rail__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICON_PATHS[id]} />
    </svg>
  );
}

function Loading() {
  return <div className="loading">Loading module…</div>;
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(readScreen);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const [selected, setSelected] = useState<StructureId | null>(null);
  const [hovered, setHovered] = useState<StructureId | null>(null);
  const [cutaway, setCutaway] = useState(false);
  const [labels, setLabels] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [cdr, setCdr] = useState(REFERENCE_CDR);
  const [stage, setStage] = useState(0.3);
  const [share, setShare] = useState<ShareConfig>(DEFAULT_SHARE);
  const [patientMode, setPatientMode] = useState(() => !!parseShareHash(location.hash));
  // Opened from a shared link: "loading" → "ok" (personal record applied) or "demo" (standard demo take-home)
  const [shared, setShared] = useState<null | "loading" | "ok" | "demo">(() => (parseShareHash(location.hash) ? "loading" : null));
  const openShared = useCallback(() => {
    const link = parseShareHash(location.hash);
    if (!link) return;
    setPatientMode(true);
    if (link.kind === "demo") return setShared("demo");
    setShared("loading");
    loadShare(link.id).then((rec) => {
      if (!rec) return setShared("demo");
      setShare({ ...DEFAULT_SHARE, ...rec.config });
      if (rec.exam) setExam(rec.exam);
      if (rec.image) addImage({ src: rec.image, source: rec.imageSource ?? "upload", name: "shared-image.jpg", visit: CURRENT_VISIT, eye: "OD" });
      setShared("ok");
    });
  }, []);
  useEffect(() => openShared(), [openShared]);
  const [tour, setTour] = useState<number | null>(null);
  const tourRef = useRef<number | null>(null);
  const exam = useExam();
  // Opening intro with a Begin button: once per browser tab, only when arriving on the
  // website itself (never on a patient's shared link or a link straight into the app).
  const [boot, setBoot] = useState(() => {
    try {
      if (parseShareHash(location.hash)) return false;
      if (readScreen() !== "home") return false;
      return !sessionStorage.getItem("apx-intro") && !sessionStorage.getItem("ee-booted");
    } catch {
      return true;
    }
  });
  const [revealing, setRevealing] = useState(false);
  const [leavingIntro, setLeavingIntro] = useState(false);
  const endIntro = useCallback(() => {
    try {
      sessionStorage.setItem("apx-intro", "1");
    } catch {
      /* storage blocked: intro shows again next time */
    }
    setRevealing(true);
    setBoot(false);
    setTimeout(() => setRevealing(false), 1200);
  }, []);
  const [tourAuto, setTourAuto] = useState(true);

  const select = useCallback((id: StructureId | null) => {
    setSelected(id);
    if (id) {
      setAutoRotate(false);
      if (STRUCTURE_BY_ID[id].inside) setCutaway(true);
    }
  }, []);

  const state: ExplorerState = useMemo(
    () => ({ selected, hovered, cutaway, labels, autoRotate, resetToken, cdr, select, hover: setHovered, setAutoRotate }),
    [selected, hovered, cutaway, labels, autoRotate, resetToken, cdr, select],
  );

  const go = useCallback((id: ScreenId) => {
    const swap = () => {
      setScreen(id);
      setHovered(null);
      document.querySelector(".main")?.scrollTo?.({ top: 0 });
      window.scrollTo?.({ top: 0 });
    };
    // A soft cross-fade between screens where the browser supports it (Chrome, Edge,
    // Android, Safari 18+); everywhere else the switch is instant as before.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (doc.startViewTransition && !reduce && id !== screenRef.current) {
      try {
        doc.startViewTransition(() => flushSync(swap));
      } catch {
        swap();
      }
    } else swap();
    try {
      history.replaceState(null, "", `#${id}`);
    } catch {
      /* hash routing is a convenience only */
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      setScreen(readScreen());
      openShared();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const reset = () => {
    setSelected(null);
    setCutaway(false);
    setResetToken((n) => n + 1);
  };

  const exploreStructure = (id: StructureId, useRecorded: boolean) => {
    if (useRecorded) setCdr(getExam().cdr);
    go("explore");
    // let the explorer mount before flying the camera
    setTimeout(() => select(id), 80);
  };

  const recorded = cdr !== REFERENCE_CDR;
  // the website is never shown inside the patient preview
  useEffect(() => {
    if (screen === "home") setPatientMode(false);
  }, [screen]);
  // ---------- Navigation helpers ----------
  const [jumpOpen, setJumpOpen] = useState(false);
  const [activeSec, setActiveSec] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  // any reading stops when you move to another screen

  // new screens glide in
  const [switching, setSwitching] = useState(false);
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    setSwitching(true);
    const t = setTimeout(() => setSwitching(false), 600);
    return () => clearTimeout(t);
  }, [screen]);

  // a soft light follows the mouse on the website (desktop only)
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // moved with transform, so the GPU slides it without repainting the page
        const g = document.querySelector<HTMLElement>(".cursorglow");
        if (g) g.style.transform = `translate3d(${e.clientX - 420}px, ${e.clientY - 420}px, 0)`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Ctrl/⌘ + K or "/" opens the jump menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.("input,textarea,select,[contenteditable=true]");
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setJumpOpen((o) => !o);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setJumpOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // load every screen quietly in the background so switching is instant
  useEffect(() => {
    const warm = () => {
      for (const load of [
        () => import("./eye/Viewer"),
        () => import("./screens/Overview"),
        () => import("./screens/Glaucoma"),
        () => import("./screens/WhatIf"),
        () => import("./screens/Ask"),
        () => import("./screens/Share"),
        () => import("./screens/History"),
        () => import("./screens/Body"),
        () => import("./screens/Conditions"),
        () => import("./screens/Practice"),
      ])
        load().catch(() => {});
    };
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(warm, { timeout: 6000 }) : window.setTimeout(warm, 4000);
    return () => {
      if (!w.requestIdleCallback) clearTimeout(id);
    };
  }, []);

  // highlight the website section you're reading in the top menu, and show "back to top"
  useEffect(() => {
    if (screen !== "home") return;
    let io: IntersectionObserver | null = null;
    const t = window.setTimeout(() => {
      const ids = ["sec-problem", "sec-how", "sec-product", "sec-value", "sec-model", "sec-team"];
      const els = ids.map((i) => document.getElementById(i)).filter(Boolean) as HTMLElement[];
      if (typeof IntersectionObserver === "undefined") return;
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) setActiveSec(e.target.id.replace("sec-", ""));
        },
        { rootMargin: "-45% 0px -50% 0px" },
      );
      els.forEach((e) => io!.observe(e));
    }, 400);
    // runs at most once per frame; touches only the progress line (setting a variable on
    // <html> would restyle the whole page on every scroll event, which lags on Android)
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };
    const update = () => {
      frame = 0;
      const site = document.querySelector<HTMLElement>(".site");
      const y = Math.max(window.scrollY, site?.scrollTop ?? 0);
      // hidden over the 3D journey, where its corner holds the chapter controls
      const j = document.getElementById("sec-journey")?.getBoundingClientRect();
      const overJourney = !!j && j.top < window.innerHeight && j.bottom > window.innerHeight - 90;
      setShowTop(y > window.innerHeight * 1.2 && !overJourney);
      const max = Math.max(1, (site && site.scrollHeight > site.clientHeight + 5 ? site.scrollHeight - site.clientHeight : document.documentElement.scrollHeight - window.innerHeight));
      const line = document.querySelector<HTMLElement>(".scrollline");
      if (line) line.style.transform = `scaleX(${Math.min(1, y / max)})`;
      if (y < window.innerHeight * 0.5) setActiveSec(null);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(frame);
      io?.disconnect();
      document.removeEventListener("scroll", onScroll, { capture: true } as EventListenerOptions);
      setShowTop(false);
    };
  }, [screen]);

  const toSection = useCallback(
    (id: string) => {
      const scroll = () => {
        if (id === "top") {
          document.querySelector(".site")?.scrollTo({ top: 0, behavior: "smooth" });
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      if (screen !== "home") {
        go("home");
        // wait until the website has rendered the section, then scroll (and settle once more)
        let tries = 0;
        const wait = () => {
          if (id === "top" || document.getElementById(id) || tries++ > 40) {
            scroll();
            setTimeout(scroll, 900);
          } else setTimeout(wait, 100);
        };
        setTimeout(wait, 100);
      } else scroll();
    },
    [screen, go],
  );

  // keep the 3D disc in step with the optometrist-entry panel
  useEffect(() => {
    setCdr((c) => (c === REFERENCE_CDR ? c : exam.cdr));
  }, [exam.cdr]);

  // ---------- Guided demo ----------
  // Timers started by a demo step; cleared whenever the step changes so nothing fires late.
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, delay: number) => {
    timers.current.push(window.setTimeout(fn, delay));
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const click = (id: string, delay = 700) => later(() => (document.getElementById(id) as HTMLButtonElement | null)?.click(), delay);
  const scrollTo = (id: string, delay = 600, block: ScrollLogicalPosition = "start") =>
    later(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block }), delay);
  /** Animates the findings as if the optometrist were entering them. */
  const typeFindings = (to: Exam, ms = 2600, delay = 700) =>
    later(() => {
      const from = getExam();
      const t0 = performance.now();
      const step = (now: number) => {
        if (tourRef.current === null) return;
        const k = Math.min(1, (now - t0) / ms);
        const e = 1 - (1 - k) ** 3;
        setExam({
          iop: Math.round(from.iop + (to.iop - from.iop) * e),
          cdr: Math.round((from.cdr + (to.cdr - from.cdr) * e) * 100) / 100,
          rnfl: Math.round(from.rnfl + (to.rnfl - from.rnfl) * e),
          ...(k > 0.7 ? { vf: to.vf } : {}),
        });
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);

  const TOUR: (TourStep & { run: () => void })[] = [
    {
      title: "The optometrist's workspace",
      text: "Maya, 58, is a fictional patient who just had her eye exam. Her optometrist opens Apocritix, which uses the findings and photos the practice already records. No new equipment.",
      hold: 10,
      run: () => {
        setPatientMode(false);
        go("overview");
        scrollTo("entry-h", 900, "center");
      },
    },
    {
      title: "1. Add the retinal photo",
      text: "The optometrist adds this visit's retinal photo. In this demo it's a synthetic sample, clearly watermarked. Real photos are shown as provided; the app never analyzes them or turns them into a 3D model.",
      hold: 12,
      run: () => {
        go("overview");
        scrollTo("entry-h", 300, "center");
        click("entry-sample", 1800);
      },
    },
    {
      title: "2. Enter the findings",
      text: "Next come the measurements: eye pressure, cup-to-disc ratio, nerve fiber thickness and the visual field. Everything in Maya's results updates live, explained in plain language.",
      hold: 13,
      run: () => {
        go("overview");
        scrollTo("entry-h", 300, "center");
        typeFindings(MAYA_EXAM, 2800, 900);
        scrollTo("img-h", 5200);
      },
    },
    {
      title: "3. Her personalized 3D eye",
      text: "Maya sees her own cup-to-disc ratio drawn on an interactive 3D eye, with her photo beside it. The model is a teaching tool, clearly labeled; the photo is never mapped onto it.",
      hold: 14,
      run: () => exploreStructure("disc", true),
    },
    {
      title: "4. Change over time",
      text: "Five fictional visits, side by side. Pressure and cup size crept up for years before vision was affected, which is exactly why glaucoma needs regular exams.",
      hold: 12,
      run: () => {
        go("history");
        click("tl-play", 1400);
      },
    },
    {
      title: "5. A what-if scenario",
      text: "An illustrative comparison: pressure lowered and drops used, versus no treatment. It's based on the average effect seen in a major trial and is clearly labeled as hypothetical, not a prediction for Maya.",
      hold: 14,
      run: () => {
        go("whatif");
        click("pair-custom", 900);
        click("years-play", 2000);
      },
    },
    {
      title: "6. Ask the assistant",
      text: "Maya asks about her result. The assistant explains using reviewed content and what her optometrist entered. Treatment changes, diagnosis and emergencies always go back to her care team.",
      hold: 12,
      run: () => {
        go("ask");
        click("ask-cup", 1000);
      },
    },
    {
      title: "7. Share with Maya",
      text: "Finally, the optometrist adds a note and creates a take-home link. Maya opens it on her phone, in English or Spanish, in plain language.",
      hold: 14,
      run: () => {
        setPatientMode(false);
        go("share");
        click("share-send", 1200);
        later(() => setPatientMode(true), 5200);
      },
    },
    {
      title: "That's Apocritix",
      text: "From exam results to real understanding, and a reason to keep using the drops. Every screen is live; explore it yourself or start the demo again.",
      hold: 8,
      run: () => {
        setPatientMode(false);
        go("home");
      },
    },
  ];

  const startTour = () => {
    clearTimers();
    // start from an empty entry, as at the beginning of a visit
    setExam({ iop: 16, cdr: 0.35, rnfl: 96, vf: "normal" });
    getImages()
      .filter((x) => x.visit === CURRENT_VISIT)
      .forEach((x) => removeImage(x.id));
    setTourAuto(true);
    setTour(0);
    tourRef.current = 0;
    TOUR[0].run();
  };
  const toStep = (i: number) => {
    clearTimers();
    setTour(i);
    tourRef.current = i;
    TOUR[i].run();
  };
  const exitTour = () => {
    clearTimers();
    setTour(null);
    tourRef.current = null;
    setPatientMode(false);
  };


  return (
    <ExplorerContext.Provider value={state}>
      <div className={`app${patientMode ? " app--patient" : ""}${screen === "home" ? " app--home" : ""}${tour !== null ? " app--touring" : ""}${boot ? " app--intro" : ""}${revealing ? " app--reveal" : ""}`}>
        {boot && <Intro onDone={endIntro} onLeave={() => setLeavingIntro(true)} />}
        <a className="skip" href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById("main-content")?.focus(); }}>
          Skip to content
        </a>
        <header className="topbar">
          <button id="top-home" type="button" className="brand" onClick={() => go("home")} aria-label={`${APP_NAME} home`}>
            <AnimatedLogo className="alogo--brand" variant="wordmark" tilt={false} label={APP_NAME} />
          </button>

          <div className="topbar__right">
            {screen === "home" && (
              <nav className="sitenav" aria-label="Website sections">
                {[
                  ["problem", "Problem"],
                  ["how", "How it works"],
                  ["product", "Product"],
                  ["value", "For practices"],
                  ["model", "Business"],
                  ["team", "Team"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    id={`sitenav-${id}`}
                    type="button"
                    className={activeSec === id ? "is-on" : undefined}
                    aria-current={activeSec === id ? "true" : undefined}
                    onClick={() => toSection(`sec-${id}`)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            )}
            <button id="top-jump" type="button" className="jumpbtn" onClick={() => setJumpOpen(true)} aria-label="Jump to a section or screen" title="Jump to… (Ctrl/⌘ + K)">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="jumpbtn__text">Jump to</span>
              <kbd className="jumpbtn__kbd">⌘K</kbd>
            </button>
            <button id="top-tour" type="button" className="btn btn--sm tour-btn" onClick={startTour}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 2.5v11a.6.6 0 0 0 .9.5l9-5.5a.6.6 0 0 0 0-1l-9-5.5a.6.6 0 0 0-.9.5z" />
              </svg>
              Guided demo
            </button>

          {screen === "home" ? (
            <button id="top-app" type="button" className="btn btn--ghost btn--sm" onClick={() => go("overview")}>
              Open the app
            </button>
          ) : (
          <button id="top-patient" type="button" className="patient" title="Open the fictional patient's overview" onClick={() => go("overview")}>
            <span className="patient__avatar" aria-hidden="true">
              {DEMO_PATIENT.initials}
            </span>
            <span className="patient__text">
              <span className="patient__name">{DEMO_PATIENT.name}</span>
              <span className="patient__meta">
                {DEMO_PATIENT.age} · Exam {DEMO_PATIENT.examDate}
              </span>
            </span>
            <span className="tag tag--amber">Fictional patient</span>
          </button>
          )}
          </div>
        </header>

        <nav className="rail" aria-label="Screens">
          <button id="nav-home" type="button" className={`rail__item${screen === "home" ? " rail__item--on" : ""}`} onClick={() => go("home")} aria-current={screen === "home" ? "page" : undefined}>
            <RailIcon id="home" />
            <span className="rail__label">Home</span>
          </button>
          {SCREENS.map((s) => (
            <button
              key={s.id}
              id={`nav-${s.id}`}
              type="button"
              className={`rail__item${screen === s.id ? " rail__item--on" : ""}`}
              onClick={() => go(s.id)}
              aria-current={screen === s.id ? "page" : undefined}
            >
              <RailIcon id={s.id} />
              <span className="rail__label">{s.label}</span>
              <span className={`rail__status${s.ready ? " rail__status--ready" : ""}`}>{s.ready ? "Live" : s.phase}</span>
            </button>
          ))}
        </nav>

        <JumpMenu
          open={jumpOpen}
          onClose={() => setJumpOpen(false)}
          onGo={(id) => {
            setPatientMode(false);
            go(id);
          }}
          onSection={toSection}
          onTour={startTour}
          onPatient={() => {
            setPatientMode(true);
            go("share");
          }}
        />
        {screen === "home" && showTop && (
          <button id="to-top" type="button" className="totop" onClick={() => toSection("top")} aria-label="Back to top">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5 M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
        {screen === "home" && (
          <>
            <div className="scrollline" aria-hidden="true" />
            <div className="cursorglow" aria-hidden="true" />
          </>
        )}
        <main className={`main${switching ? " main--switch" : ""}`} id="main-content" tabIndex={-1}>
          {patientMode && (
            <div className="pbar" role="region" aria-label="Patient preview">
              <span className="pbar__tag">{shared ? "Shared take-home" : "Patient preview"}</span>
              <span className="pbar__text">
                {shared === "loading"
                  ? "Opening your take-home…"
                  : shared === "ok"
                    ? "Shared by Demo Eye Clinic. Fictional demo data."
                    : shared === "demo"
                      ? "Standard demo take-home. Fictional data. (This personal link has expired or couldn't be opened here.)"
                      : `This is what ${DEMO_PATIENT.name.split(" ")[0]} sees on her phone.`}
              </span>
              <span className="pbar__actions">
                {screen !== "share" && (
                  <button id="pbar-home" type="button" className="btn btn--sm btn--ghost" onClick={() => go("share")}>
                    Back to take-home
                  </button>
                )}
                <button
                  id="pbar-exit"
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    setPatientMode(false);
                    if (shared) {
                      setShared(null);
                      go("home");
                    } else go("share");
                  }}
                >
                  {shared ? "About this app" : "Exit preview"}
                </button>
              </span>
            </div>
          )}
          {screen === "explore" && (
            <div className="explore">
              <section className="stage" aria-label="Interactive 3D eye">
                <div className="stage__head">
                  <div>
                    <p className="eyebrow">Reference model · Right eye (OD)</p>
                    <h1 className="stage__title">Explore the eye</h1>
                  </div>
                  <span className="tag tag--line">Reference anatomy, not a patient scan</span>
                </div>

                <Suspense fallback={<div className="stage__loading">Initializing 3D model…</div>}>
                  <Viewer />
                </Suspense>

                <p className="stage__hint">Drag to rotate · Scroll or pinch to zoom · Click a structure</p>

                <div className="toolbar" role="toolbar" aria-label="View controls">
                  <button id="tool-cutaway" type="button" className={`tool${cutaway ? " tool--on" : ""}`} aria-pressed={cutaway} onClick={() => setCutaway((v) => !v)}>
                    Cutaway
                  </button>
                  <button id="tool-labels" type="button" className={`tool${labels ? " tool--on" : ""}`} aria-pressed={labels} onClick={() => setLabels((v) => !v)}>
                    Labels
                  </button>
                  <button id="tool-rotate" type="button" className={`tool${autoRotate ? " tool--on" : ""}`} aria-pressed={autoRotate} onClick={() => setAutoRotate(!autoRotate)}>
                    Auto-rotate
                  </button>
                  <span className="toolbar__sep" />
                  <button id="tool-reset" type="button" className="tool" onClick={reset}>
                    Reset view
                  </button>
                </div>

                <div className="discmode">
                  <p className="discmode__label">Optic disc cup shown</p>
                  <div className="seg" role="group" aria-label="Optic disc cup shown">
                    <button id="cdr-ref" type="button" className={`seg__btn${!recorded ? " seg__btn--on" : ""}`} aria-pressed={!recorded} onClick={() => setCdr(REFERENCE_CDR)}>
                      Reference 0.30
                    </button>
                    <button
                      id="cdr-rec"
                      type="button"
                      className={`seg__btn${recorded ? " seg__btn--on" : ""}`}
                      aria-pressed={recorded}
                      onClick={() => {
                        setCdr(exam.cdr);
                        select("disc");
                      }}
                    >
                      Maya's exam {exam.cdr.toFixed(2)}
                    </button>
                  </div>
                  {recorded && <p className="discmode__note">Sample value applied to the reference model</p>}
                </div>
              </section>

              <StructurePanel />
            </div>
          )}

          <Suspense fallback={<Loading />}>
            {screen === "home" && <Home onTour={startTour} onGo={go} behindIntro={boot && !leavingIntro} />}
            {screen === "overview" && (
              <Overview
                onExplore={exploreStructure}
                onGlaucoma={(s) => {
                  setStage(s);
                  go("glaucoma");
                }}
                onWhatIf={() => go("whatif")}
              />
            )}
            {screen === "glaucoma" && <Glaucoma stage={stage} setStage={setStage} onWhatIf={() => go("whatif")} />}
            {screen === "whatif" && <WhatIf />}
            {screen === "conditions" && <Conditions onExplore={(id) => exploreStructure(id, false)} onGlaucoma={() => go("glaucoma")} />}
            {screen === "practice" && (
              <Practice
                onPatient={() => {
                  setPatientMode(true);
                  go("share");
                }}
              />
            )}
            {screen === "history" && <History />}
            {screen === "body" && <Body />}
            {screen === "ask" && <Ask onExplore={exploreStructure} onGo={go} />}
            {screen === "share" && !patientMode && <Share config={share} setConfig={setShare} onPreview={() => setPatientMode(true)} />}
            {screen === "share" && patientMode && (
              <PatientHome config={share} onOpen={(s, structure) => (structure ? exploreStructure(structure, true) : go(s))} />
            )}
          </Suspense>

          {tour !== null && (
            <Tour
              steps={TOUR}
              index={tour}
              autoplay={tourAuto}
              setAutoplay={setTourAuto}
              onBack={() => toStep(Math.max(0, tour - 1))}
              onNext={() => toStep(Math.min(TOUR.length - 1, tour + 1))}
              onExit={exitTour}
            />
          )}

          <footer className="disclaimer">
            <strong>Educational demonstration.</strong> The patient shown is fictional. The 3D eye is a general reference model, not a
            reconstruction of anyone's eye, and some details are enlarged for visibility. Scenarios and simulations are
            illustrative, not predictions. This tool does not diagnose or replace advice from an eye-care professional.
          </footer>
        </main>
      </div>
    </ExplorerContext.Provider>
  );
}
