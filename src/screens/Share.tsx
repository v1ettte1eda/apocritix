import { useEffect, useState } from "react";
import { LANGS, TH, speechFor, type Lang } from "../data/takehome";
import QuickCheck from "../ui/QuickCheck";
import DropReminder from "../ui/DropReminder";
import { canSpeak, speak, stopSpeaking } from "../data/speech";
import { createShare } from "../data/sharing";
import { CURRENT_VISIT, useExam, useImages } from "../data/live";
import { Prov } from "../ui/Provenance";
import { DEMO_PATIENT } from "../data/patient";
import type { ScreenId } from "../ui/Screens";

import { SHARE_ITEMS, type ShareConfig } from "./shareConfig";

interface Props {
  config: ShareConfig;
  setConfig: (c: ShareConfig) => void;
  onPreview: () => void;
}

export default function Share({ config, setConfig, onPreview }: Props) {
  const [sent, setSent] = useState(false);
  const [link, setLink] = useState<{ url: string; personal: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const onClaude = !!(window as unknown as { claude?: unknown }).claude;
  const exam = useExam();
  const img = useImages().find((x) => x.visit === CURRENT_VISIT && x.eye === "OD");
  const send = async () => {
    setBusy(true);
    setCopied(false);
    const l = await createShare({ config, exam, image: img?.src, imageSource: img?.source });
    setLink(l);
    setSent(true);
    setBusy(false);
  };
  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      const el = document.getElementById("share-link") as HTMLInputElement | null;
      el?.select();
    }
  };
  const toggle = (id: string) => {
    setSent(false);
    setLink(null);
    setConfig({ ...config, items: config.items.includes(id) ? config.items.filter((x) => x !== id) : [...config.items, id] });
  };

  return (
    <div className="page">
      <header className="page__head">
        <p className="eyebrow">Share with patient · Clinician view</p>
        <h1 className="page__title">Send {DEMO_PATIENT.name.split(" ")[0]} her take-home</h1>
        <p className="page__lede">
          After the visit, the optometrist picks what to include and adds a personal note. The patient opens a simple page on
          her phone and can come back to it before her next visit.
        </p>
      </header>

      <div className="share">
        <section className="share__build" aria-labelledby="build-h">
          <h2 id="build-h" className="block__title">
            1. Choose what to include
          </h2>
          <ul className="share__items">
            {SHARE_ITEMS.map((it) => {
              const on = config.items.includes(it.id);
              return (
                <li key={it.id}>
                  <label className={`pick${on ? " pick--on" : ""}`} htmlFor={`share-${it.id}`}>
                    <input id={`share-${it.id}`} type="checkbox" checked={on} onChange={() => toggle(it.id)} />
                    <span className="pick__box" aria-hidden="true" />
                    <span>
                      <span className="pick__label">{it.label}</span>
                      <span className="pick__detail">{it.detail}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          <h2 className="block__title">2. Add a note</h2>
          <label htmlFor="share-note" className="sr-only">
            Note to the patient
          </label>
          <textarea
            id="share-note"
            className="share__note"
            maxLength={400}
            value={config.note}
            onChange={(e) => {
              setSent(false);
              setConfig({ ...config, note: e.target.value });
            }}
          />
          <p className="fine">{400 - config.note.length} characters left</p>

          <h2 className="block__title">3. Patient's language</h2>
          <div className="seg seg--wrap" role="group" aria-label="Patient's language">
            {LANGS.map(({ id: l, label }) => (
              <button
                key={l}
                id={`share-lang-${l}`}
                type="button"
                className={`seg__btn${config.lang === l ? " seg__btn--on" : ""}`}
                aria-pressed={config.lang === l}
                onClick={() => {
                  setSent(false);
                  setConfig({ ...config, lang: l });
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {config.lang !== "en" && <p className="fine">Demo translation. A qualified medical translator would review it before real use.</p>}

          <h2 className="block__title">4. Send</h2>
          <div className="share__send">
            <button id="share-preview" type="button" className="btn btn--ghost" onClick={onPreview} disabled={!config.items.length}>
              Preview as patient
            </button>
            <button id="share-send" type="button" className="btn" onClick={send} disabled={!config.items.length || busy}>
              {busy ? "Creating link…" : sent ? "Create a new link" : "Create share link"}
            </button>
          </div>
          {!config.items.length && <p className="fine">Pick at least one item to share.</p>}
          {sent && link && (
            <div className="share__sent" role="status">
              <p className="share__linkhead">
                {link.personal ? "Personal link created" : "Demo link ready"}
                <span className="tag tag--amber">Fictional data</span>
              </p>
              <div className="share__link">
                <label htmlFor="share-link" className="sr-only">
                  Share link
                </label>
                <input id="share-link" readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} />
                <button id="share-copy" type="button" className="btn btn--sm" onClick={copy}>
                  {copied ? "Copied" : "Copy"}
                </button>
                <a id="share-open" className="btn btn--ghost btn--sm" href={link.url} target="_blank" rel="noopener noreferrer">
                  Open
                </a>
              </div>
              <p className="fine">
                {link.personal
                  ? `Opens this take-home with these findings, note, image and language.${onClaude ? " On claude.ai, people need to be signed in to open personal links." : " Links last 90 days."}`
                  : "Personal links aren't set up on this copy of the site; this link opens the standard demo take-home."}{" "}
                Nothing was emailed or texted. A real version would deliver links through the practice's patient portal or secure
                text, with consent and HIPAA-compliant hosting.
              </p>
            </div>
          )}
        </section>

        <section className="share__preview" aria-label="Preview of what the patient receives">
          <div className="phone">
            <div className="phone__notch" aria-hidden="true" />
            <div className="phone__screen">
              <p className="phone__from">{DEMO_PATIENT.clinic}</p>
              <p className="phone__title">{TH[config.lang].title}</p>
              {config.note.trim() && <p className="phone__note">{config.note}</p>}
              <ul className="phone__list">
                {SHARE_ITEMS.filter((it) => config.items.includes(it.id)).map((it) => (
                  <li key={it.id}>
                    <span>{TH[config.lang].items[it.id]?.[0] ?? it.label}</span>
                    <span aria-hidden="true">›</span>
                  </li>
                ))}
              </ul>
              <p className="phone__next">
                {TH[config.lang].next} {TH[config.lang].nextDate}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

const PHOTO: Record<Lang, [string, string]> = {
  en: ["Retinal photo from your visit", "The photo from your visit, as your optometrist took it."],
  es: ["Foto de la retina de su visita", "La foto de su visita, tal como la tomó su optometrista."],
  vi: ["Ảnh võng mạc từ lần khám của bạn", "Ảnh từ lần khám của bạn, do bác sĩ mắt chụp."],
  zh: ["您就诊时拍摄的视网膜照片", "这是您就诊时由眼科医生拍摄的照片。"],
  tl: ["Larawan ng retina mula sa iyong pagbisita", "Ang larawan mula sa iyong pagbisita, gaya ng kinuha ng iyong optometrist."],
};

/** Full-screen patient take-home page, opened by "Preview as patient". */
export function PatientHome({ config, onOpen }: { config: ShareConfig; onOpen: (screen: ScreenId, structure?: "disc") => void }) {
  const [lang, setLang] = useState<Lang>(config.lang);
  const [speaking, setSpeaking] = useState(false);
  const photo = useImages().find((x) => x.visit === CURRENT_VISIT && x.eye === "OD");
  const t = TH[lang];
  useEffect(() => () => stopSpeaking(), []);
  const listen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(speechFor(lang, config.note.trim()), lang).finally(() => setSpeaking(false));
  };
  return (
    <div className="page page--patient" lang={LANGS.find((l) => l.id === lang)?.html ?? "en"}>
      <header className="ph">
        <div className="ph__bar">
          <p className="eyebrow">{DEMO_PATIENT.clinic}</p>
          <div className="ph__tools">
            {canSpeak() && (
              <button id="ph-listen" type="button" className={`btn btn--sm${speaking ? "" : " btn--ghost"} ph__listen`} aria-pressed={speaking} onClick={listen}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {speaking ? <path d="M7 6h3v12H7zM14 6h3v12h-3z" /> : <path d="M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" />}
                </svg>
                {speaking ? t.stop : t.listen}
              </button>
            )}
            <label className="ph__langpick">
              <span className="sr-only">Language</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
              </svg>
              <select
                id="ph-lang"
                value={lang}
                onChange={(e) => {
                  stopSpeaking();
                  setSpeaking(false);
                  setLang(e.target.value as Lang);
                }}
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <h1 className="page__title">{t.title}</h1>
        {t.draft && <p className="fine">{t.draft}</p>}
        {config.note.trim() && (
          <blockquote className="ph__note">
            <p>{config.note}</p>
            <footer>
              {t.from} · {DEMO_PATIENT.clinician}
            </footer>
          </blockquote>
        )}
      </header>
      <QuickCheck lang={lang} />
      <section className="ph__brief" aria-labelledby="ph-brief-h">
        <h2 id="ph-brief-h" className="block__title">
          {t.brief}
        </h2>
        <p>{t.plain}</p>
        <h3>{t.planH}</h3>
        <ol>
          {t.plan.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        <p className="ph__next">
          {t.next}: <strong>{t.nextDate}</strong>
        </p>
        {photo && (
          <figure className="ph__photo">
            <img src={photo.src} alt={PHOTO[lang][0]} />
            <figcaption>
              <Prov kind={photo.source === "sample" ? "sample" : "scan"} short />
              <span>{PHOTO[lang][1]}</span>
            </figcaption>
          </figure>
        )}
      </section>
      <DropReminder lang={lang} />
      <h2 className="block__title">{t.explore}</h2>
      <ul className="ph__cards">
        {SHARE_ITEMS.filter((it) => config.items.includes(it.id)).map((it) => (
          <li key={it.id}>
            <button id={`ph-${it.id}`} type="button" className="ph__card" onClick={() => onOpen(it.screen, it.structure)}>
              <span className="ph__label">{t.items[it.id]?.[0] ?? it.label}</span>
              <span className="ph__detail">{t.items[it.id]?.[1] ?? it.detail}</span>
              <span className="ph__go" aria-hidden="true">
                {t.open}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="fine fine--wide">{t.fine}</p>
    </div>
  );
}
