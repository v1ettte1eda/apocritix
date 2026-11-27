import { useMemo, useState } from "react";
import { isoDay, saveFile, useDrops, useQuiz } from "../data/patientTools";
import { DEMO_PATIENT } from "../data/patient";
import { LANGS, type Lang } from "../data/takehome";

/**
 * Practice dashboard. Every patient is FICTIONAL demo data, except that Maya's row
 * reads the quick check and drop log from this device, so the demo can show the loop:
 * the patient answers on her phone and the practice sees it.
 */

interface Row {
  id: string;
  name: string;
  condition: string;
  sent: string;
  daysAgo: number;
  lang: Lang;
  opened: boolean;
  before: number | null;
  after: number | null;
  reminder: boolean;
  drops: number | null; // nights logged in the last 7
  next: string;
  live?: boolean;
}

const DEMO_ROWS: Row[] = [
  { id: "p2", name: "James Whitfield", condition: "Glaucoma", sent: "Oct 28", daysAgo: 27, lang: "en", opened: true, before: 1, after: 3, reminder: true, drops: 7, next: "Dec 9" },
  { id: "p3", name: "Lucía Herrera", condition: "Glaucoma suspect", sent: "Oct 30", daysAgo: 25, lang: "es", opened: true, before: 0, after: 2, reminder: true, drops: 6, next: "Jan 15" },
  { id: "p4", name: "Thanh Nguyen", condition: "Glaucoma", sent: "Nov 4", daysAgo: 20, lang: "vi", opened: true, before: 1, after: 3, reminder: true, drops: 5, next: "Dec 16" },
  { id: "p5", name: "Robert Kim", condition: "Diabetic eye exam", sent: "Nov 6", daysAgo: 18, lang: "en", opened: true, before: 2, after: 3, reminder: false, drops: null, next: "May 2027" },
  { id: "p6", name: "Evelyn Brooks", condition: "Macular degeneration (dry)", sent: "Nov 10", daysAgo: 14, lang: "en", opened: true, before: 1, after: 1, reminder: false, drops: null, next: "Feb 2027" },
  { id: "p7", name: "Mei Chen", condition: "Childhood myopia (parent)", sent: "Nov 12", daysAgo: 12, lang: "zh", opened: true, before: 1, after: 3, reminder: false, drops: null, next: "May 2027" },
  { id: "p8", name: "Daniel Reyes", condition: "Glaucoma", sent: "Nov 18", daysAgo: 6, lang: "tl", opened: true, before: 2, after: 3, reminder: true, drops: 2, next: "Jan 6" },
  { id: "p9", name: "Patricia Moore", condition: "Glaucoma suspect", sent: "Nov 20", daysAgo: 4, lang: "en", opened: false, before: null, after: null, reminder: false, drops: null, next: "Mar 2027" },
];

const langLabel = (l: Lang) => LANGS.find((x) => x.id === l)?.label ?? l;

function followUp(r: Row): string | null {
  if (!r.opened && r.daysAgo >= 3) return `Hasn't opened the take-home (sent ${r.daysAgo} days ago). Resend or call.`;
  if (r.after !== null && r.after <= 1) return `Understanding still low after exploring (${r.after} of 3). Review at the next call or visit.`;
  if (!r.live && r.drops !== null && r.drops <= 3) return `${r.drops} of the last 7 nights logged. Check in about the drop routine.`;
  return null;
}

export default function Practice({ onPatient }: { onPatient: () => void }) {
  const quiz = useQuiz();
  const drops = useDrops();
  const [filter, setFilter] = useState<"all" | "follow">("all");
  const [saved, setSaved] = useState<string | null>(null);

  const maya: Row = useMemo(() => {
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return isoDay(d);
    });
    const logged = week.filter((d) => drops.done.includes(d)).length;
    const opened = quiz.before !== null || quiz.after !== null || drops.done.length > 0 || drops.calendar;
    return {
      id: "p1",
      name: DEMO_PATIENT.name,
      condition: "Glaucoma (early)",
      sent: "Nov 2",
      daysAgo: 22,
      lang: "en",
      opened,
      before: quiz.before,
      after: quiz.after,
      reminder: drops.calendar,
      drops: opened ? logged : null,
      next: "Jan 4",
      live: true,
    };
  }, [quiz, drops]);

  const rows = [maya, ...DEMO_ROWS];
  const shown = filter === "all" ? rows : rows.filter((r) => followUp(r));
  const opened = rows.filter((r) => r.opened).length;
  const both = rows.filter((r) => r.before !== null && r.after !== null);
  const avg = (k: "before" | "after") => (both.length ? both.reduce((s, r) => s + (r[k] as number), 0) / both.length : 0);
  const pct = (x: number) => `${Math.round((x / 3) * 100)}%`;
  const reminders = rows.filter((r) => r.reminder).length;
  const flagged = rows.filter((r) => followUp(r)).length;

  const exportCsv = async () => {
    const head = ["Patient (fictional)", "Condition", "Sent", "Language", "Opened", "Quick check before", "Quick check after", "Reminder set", "Nights logged (last 7)", "Next visit", "Follow-up"];
    const esc = (v: string | number | boolean | null) => {
      const s = v === null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [head, ...rows.map((r) => [r.name, r.condition, r.sent, langLabel(r.lang), r.opened ? "yes" : "no", r.before, r.after, r.reminder ? "yes" : "no", r.drops, r.next, followUp(r) ?? ""])].map((l) =>
      l.map(esc).join(","),
    );
    const ok = await saveFile("apocritix-demo-practice.csv", "Fictional demo data\n" + lines.join("\n") + "\n", "text/csv");
    setSaved(ok ? "CSV ready." : "Couldn't save the file here.");
  };

  return (
    <div className="page page--wide">
      <header className="page__head">
        <p className="eyebrow">Practice dashboard · Clinician view</p>
        <h1 className="page__title">How your patients are doing between visits</h1>
        <p className="page__lede">
          See who opened their take-home, how much clearer things got after exploring, and who may need a call before their next
          visit. <span className="tag tag--amber">Fictional patients</span>
        </p>
      </header>

      <div className="kpis">
        <div className="kpi">
          <p className="kpi__label">Take-homes opened</p>
          <p className="kpi__value">
            {opened}
            <small> of {rows.length}</small>
          </p>
          <p className="kpi__sub">{Math.round((opened / rows.length) * 100)}% opened</p>
        </div>
        <div className="kpi kpi--hero">
          <p className="kpi__label">Quick check, before → after</p>
          <p className="kpi__value">
            {pct(avg("before"))} <span aria-hidden="true">→</span> <span className="kpi__grad">{pct(avg("after"))}</span>
          </p>
          <p className="kpi__sub">Average correct, {both.length} patients who did both</p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Drop reminders on</p>
          <p className="kpi__value">{reminders}</p>
          <p className="kpi__sub">Patients tracking their prescribed drops</p>
        </div>
        <div className="kpi">
          <p className="kpi__label">May need a call</p>
          <p className="kpi__value kpi__value--amber">{flagged}</p>
          <p className="kpi__sub">Flagged below</p>
        </div>
      </div>

      <section className="dash__chart" aria-labelledby="chart-h">
        <h2 id="chart-h" className="block__title">
          Understanding before and after exploring
        </h2>
        <div className="dumb" role="list">
          {both.map((r) => (
            <div key={r.id} className="dumb__row" role="listitem" aria-label={`${r.name}: ${r.before} of 3 before, ${r.after} of 3 after`}>
              <span className="dumb__name">
                {r.name}
                {r.live && <em> · live</em>}
              </span>
              <span className="dumb__track" aria-hidden="true">
                <span className="dumb__line" style={{ left: `${((r.before as number) / 3) * 100}%`, width: `${(((r.after as number) - (r.before as number)) / 3) * 100}%` }} />
                <span className="dumb__dot dumb__dot--b" style={{ left: `${((r.before as number) / 3) * 100}%` }} />
                <span className="dumb__dot dumb__dot--a" style={{ left: `${((r.after as number) / 3) * 100}%` }} />
              </span>
            </div>
          ))}
          <div className="dumb__axis" aria-hidden="true">
            <span />
            <span className="dumb__ticks">
              {[0, 1, 2, 3].map((n) => (
                <i key={n} style={{ left: `${(n / 3) * 100}%` }}>
                  {n}/3
                </i>
              ))}
            </span>
          </div>
        </div>
        <p className="fine">
          <span className="dumb__key dumb__key--b" /> Before <span className="dumb__key dumb__key--a" /> After. Three-question check the
          patient answers in their take-home.
        </p>
      </section>

      {maya.before === null && (
        <div className="dash__try">
          <p>
            <strong>Try the loop:</strong> open Maya's take-home as the patient, answer the quick check, and her row here updates.
          </p>
          <button id="dash-patient" type="button" className="btn btn--sm" onClick={onPatient}>
            Open Maya's take-home
          </button>
        </div>
      )}

      <section aria-labelledby="pts-h">
        <div className="dash__bar">
          <h2 id="pts-h" className="block__title">
            Patients
          </h2>
          <div className="seg seg--sm" role="group" aria-label="Filter patients">
            <button id="dash-all" type="button" className={`seg__btn${filter === "all" ? " seg__btn--on" : ""}`} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              All ({rows.length})
            </button>
            <button id="dash-follow" type="button" className={`seg__btn${filter === "follow" ? " seg__btn--on" : ""}`} aria-pressed={filter === "follow"} onClick={() => setFilter("follow")}>
              May need a call ({flagged})
            </button>
          </div>
          <button id="dash-csv" type="button" className="btn btn--sm btn--ghost" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
        {saved && (
          <p className="fine" role="status">
            {saved}
          </p>
        )}
        <div className="dash__tablewrap">
          <table className="dash__table">
            <thead>
              <tr>
                <th scope="col">Patient</th>
                <th scope="col">Condition</th>
                <th scope="col">Sent</th>
                <th scope="col">Language</th>
                <th scope="col">Opened</th>
                <th scope="col">Quick check</th>
                <th scope="col">Drops (7 nights)</th>
                <th scope="col">Next visit</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const f = followUp(r);
                return (
                  <tr key={r.id} className={f ? "is-flag" : ""}>
                    <th scope="row">
                      {r.name}
                      {r.live && <span className="tag tag--live">Live on this device</span>}
                      {f && <span className="dash__flag">{f}</span>}
                    </th>
                    <td>{r.condition}</td>
                    <td>{r.sent}</td>
                    <td>{langLabel(r.lang)}</td>
                    <td>{r.opened ? "Yes" : <span className="muted">Not yet</span>}</td>
                    <td className="mono">
                      {r.before === null ? "—" : `${r.before}/3`}
                      {r.after !== null && <> → <strong>{r.after}/3</strong></>}
                    </td>
                    <td className="mono">{r.drops === null ? "—" : `${r.drops}/7`}</td>
                    <td>{r.next}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="fine fine--wide">
        Demo data: these patients are fictional. In a real deployment this view would only show the practice's own patients,
        behind a login, on HIPAA-compliant hosting, with patient consent. Apocritix doesn't diagnose or change treatment; it shows
        the care team where a conversation could help.
      </p>
    </div>
  );
}
