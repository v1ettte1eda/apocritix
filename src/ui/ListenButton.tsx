import { canSpeak, play, readableText, stopAll, useNowPlaying } from "../data/speech";

/**
 * A clearly visible "Listen" button. Reads `text`, or the readable words inside the
 * element with id `target`. Only one reading plays at a time across the site.
 */
export default function ListenButton({
  id,
  text,
  target,
  label = "Listen",
  className = "",
  onEnd,
}: {
  id: string;
  text?: string | (() => string);
  target?: string;
  label?: string;
  className?: string;
  onEnd?: () => void;
}) {
  const now = useNowPlaying();
  if (!canSpeak()) return null;
  const on = now === id;
  const click = async () => {
    if (on) return stopAll();
    const t = typeof text === "function" ? text() : text ?? readableText(target ? document.getElementById(target) : null);
    if (!t) return;
    await play(id, t);
    onEnd?.();
  };
  return (
    <button id={`listen-${id}`} type="button" className={`listen${on ? " listen--on" : ""} ${className}`} aria-pressed={on} onClick={click}>
      <span className="listen__icon" aria-hidden="true">
        {on ? (
          <svg viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
            <path className="wave" d="M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11" />
          </svg>
        )}
      </span>
      <span className="listen__text">{on ? "Stop" : label}</span>
      {on && (
        <span className="listen__bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
    </button>
  );
}
