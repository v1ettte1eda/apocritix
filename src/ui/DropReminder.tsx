import { useState } from "react";
import { PT, isoDay, reminderIcs, saveFile, setDrops, useDrops } from "../data/patientTools";
import type { Lang } from "../data/takehome";

/**
 * Shows the schedule the optometrist prescribed (read-only), offers a daily calendar
 * reminder at a time the patient picks, and a simple "done tonight" log.
 * It never suggests changing the treatment.
 */
export default function DropReminder({ lang }: { lang: Lang }) {
  const t = PT[lang].rem;
  const log = useDrops();
  const [msg, setMsg] = useState<string | null>(null);
  const today = isoDay(new Date());
  const doneToday = log.done.includes(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { iso: isoDay(d), day: t.days[d.getDay()] };
  });

  const toggleToday = () => {
    const set = new Set(log.done);
    if (doneToday) set.delete(today);
    else set.add(today);
    // keep the log short
    setDrops({ done: [...set].sort().slice(-60) });
  };
  const addCal = async () => {
    setMsg(null);
    const ok = await saveFile("eye-drop-reminder.ics", reminderIcs(t.event, log.time, `${t.dose}. ${t.safety}`), "text/calendar");
    if (ok) setDrops({ calendar: true });
    setMsg(ok ? t.added : t.failed);
  };

  return (
    <section className="rem" aria-labelledby="rem-h">
      <h2 id="rem-h" className="block__title">
        {t.head}
      </h2>
      <div className="rem__rx">
        <span className="rem__set">{t.set}</span>
        <p className="rem__dose">{t.dose}</p>
      </div>
      <div className="rem__row">
        <label htmlFor="rem-time" className="rem__label">
          {t.time}
        </label>
        <input id="rem-time" type="time" className="rem__time" value={log.time} onChange={(e) => setDrops({ time: e.target.value || "21:30" })} />
        <button id="rem-cal" type="button" className="btn btn--sm btn--ghost" onClick={addCal}>
          {t.add}
        </button>
      </div>
      {msg && (
        <p className="fine" role="status">
          {msg}
        </p>
      )}
      <div className="rem__row rem__row--log">
        <span className="rem__label">{t.tonight}</span>
        <button id="rem-done" type="button" className={`btn btn--sm${doneToday ? "" : " btn--ghost"}`} aria-pressed={doneToday} onClick={toggleToday}>
          {doneToday ? t.done : t.mark}
        </button>
      </div>
      <div className="rem__week" role="group" aria-label={t.week}>
        {week.map((d) => {
          const on = log.done.includes(d.iso);
          return (
            <span key={d.iso} className={`rem__day${on ? " rem__day--on" : ""}${d.iso === today ? " rem__day--today" : ""}`}>
              <i aria-hidden="true">{on ? "✓" : ""}</i>
              <span>{d.day}</span>
            </span>
          );
        })}
      </div>
      <p className="fine">{t.safety}</p>
    </section>
  );
}
