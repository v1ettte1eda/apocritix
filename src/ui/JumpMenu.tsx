import { useEffect, useMemo, useRef, useState } from "react";
import { SCREENS, type ScreenId } from "./Screens";

export interface JumpItem {
  id: string;
  label: string;
  group: string;
  keywords?: string;
  run: () => void;
}

/**
 * "Jump to…" search: every website section, app screen and quick action in one list.
 * Opens with the topbar button, Ctrl/⌘ + K, or "/". Arrow keys + Enter to choose.
 */
export default function JumpMenu({
  open,
  onClose,
  onGo,
  onSection,
  onTour,
  onPatient,
}: {
  open: boolean;
  onClose: () => void;
  onGo: (id: ScreenId) => void;
  onSection: (id: string) => void;
  onTour: () => void;
  onPatient: () => void;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const items: JumpItem[] = useMemo(
    () => [
      { id: "a-tour", label: "Play the guided demo", group: "Quick actions", keywords: "tour video walkthrough", run: onTour },
      { id: "a-patient", label: "Open Maya's take-home (patient view)", group: "Quick actions", keywords: "share patient phone quiz reminder", run: onPatient },
      { id: "s-top", label: "Top of the website", group: "Website", keywords: "home hero start", run: () => onSection("top") },
      { id: "s-journey", label: "Journey into the eye", group: "Website", keywords: "3d chapters cornea retina optic disc", run: () => onSection("sec-journey") },
      { id: "s-problem", label: "The problem", group: "Website", keywords: "stats why", run: () => onSection("sec-problem") },
      { id: "s-how", label: "How it works", group: "Website", keywords: "steps", run: () => onSection("sec-how") },
      { id: "s-product", label: "Inside the product", group: "Website", keywords: "features tools", run: () => onSection("sec-product") },
      { id: "s-goals", label: "Access, experience and efficiency", group: "Website", keywords: "why goals impact vsp languages", run: () => onSection("sec-goals") },
      { id: "s-practices", label: "For practices", group: "Website", keywords: "optometrist safety", run: () => onSection("sec-practices") },
      { id: "s-value", label: "Practice value calculator", group: "Website", keywords: "money roi", run: () => onSection("sec-value") },
      { id: "s-model", label: "Business model and market", group: "Website", keywords: "pricing subscription revenue market size", run: () => onSection("sec-model") },
      { id: "s-road", label: "Where we are (roadmap)", group: "Website", keywords: "timeline milestones pilot next", run: () => onSection("sec-road") },
      { id: "s-team", label: "Team and contact", group: "Website", keywords: "founders email instagram linkedin", run: () => onSection("sec-team") },
      ...SCREENS.map((s) => ({ id: `p-${s.id}`, label: s.label, group: "App screens", keywords: s.id, run: () => onGo(s.id) })),
    ],
    [onGo, onSection, onTour, onPatient],
  );

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((i) => `${i.label} ${i.group} ${i.keywords ?? ""}`.toLowerCase().includes(t));
  }, [q, items]);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);
  useEffect(() => setSel(0), [q]);

  if (!open) return null;
  const choose = (i: JumpItem | undefined) => {
    if (!i) return;
    onClose();
    i.run();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(shown.length - 1, s + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(shown[sel]);
    }
  };

  let lastGroup = "";
  return (
    <div className="jump" role="dialog" aria-modal="true" aria-label="Jump to" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="jump__box" onKeyDown={onKey}>
        <div className="jump__search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref={input}
            id="jump-input"
            type="search"
            placeholder="Jump to a section or screen…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-controls="jump-list"
            aria-activedescendant={shown[sel] ? `jump-${shown[sel].id}` : undefined}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="jump-list" className="jump__list" role="listbox">
          {shown.length === 0 && <li className="jump__empty">No matches</li>}
          {shown.map((i, k) => {
            const head = i.group !== lastGroup ? i.group : null;
            lastGroup = i.group;
            return (
              <li key={i.id} role="presentation">
                {head && <p className="jump__group">{head}</p>}
                <button
                  id={`jump-${i.id}`}
                  type="button"
                  role="option"
                  aria-selected={k === sel}
                  className={`jump__item${k === sel ? " jump__item--on" : ""}`}
                  onMouseEnter={() => setSel(k)}
                  onClick={() => choose(i)}
                >
                  {i.label}
                  <span aria-hidden="true">↵</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="jump__hint">
          <kbd>↑</kbd> <kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> anytime
        </p>
      </div>
    </div>
  );
}
