import { useEffect } from "react";

export interface TourStep {
  title: string;
  text: string;
  /** Seconds before autoplay moves on. */
  hold: number;
}

interface Props {
  steps: TourStep[];
  index: number;
  autoplay: boolean;
  setAutoplay: (on: boolean) => void;
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
}

/** Floating narration card for the guided demo. */
export default function Tour({ steps, index, autoplay, setAutoplay, onBack, onNext, onExit }: Props) {
  const step = steps[index];
  const last = index === steps.length - 1;

  useEffect(() => {
    if (!autoplay || last) return;
    const id = setTimeout(onNext, step.hold * 1000);
    return () => clearTimeout(id);
  }, [autoplay, index, last, onNext, step.hold]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      if (e.key === "ArrowRight" && !last) onNext();
      if (e.key === "ArrowLeft" && index > 0) onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, last, onBack, onNext, onExit]);

  return (
    <aside className="tour" role="dialog" aria-label="Guided demo" aria-live="polite">
      <div className="tour__progress" aria-hidden="true">
        {steps.map((s, i) => (
          <span key={s.title} className={i < index ? "done" : i === index ? "now" : ""}>
            {i === index && autoplay && !last && <i key={`${index}-fill`} style={{ animationDuration: `${step.hold}s` }} />}
          </span>
        ))}
      </div>
      <div className="tour__head">
        <span className="tour__count">
          Guided demo · {index + 1} of {steps.length}
        </span>
        <button id="tour-exit" type="button" className="icon-btn" aria-label="Exit guided demo" onClick={onExit}>
          ×
        </button>
      </div>
      <h2 className="tour__title">{step.title}</h2>
      <p className="tour__text">{step.text}</p>
      <div className="tour__actions">
        <button id="tour-auto" type="button" className={`tool tool--boxed${autoplay ? " tool--on" : ""}`} aria-pressed={autoplay} onClick={() => setAutoplay(!autoplay)}>
          {autoplay ? "Autoplay on" : "Autoplay off"}
        </button>
        <span className="tour__nav">
          <button id="tour-back" type="button" className="btn btn--ghost btn--sm" onClick={onBack} disabled={index === 0}>
            Back
          </button>
          <button id="tour-next" type="button" className="btn btn--sm" onClick={last ? onExit : onNext}>
            {last ? "Finish" : "Next"}
          </button>
        </span>
      </div>
    </aside>
  );
}
