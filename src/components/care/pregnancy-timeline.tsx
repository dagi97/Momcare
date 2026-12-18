"use client";

import { gestationalInfo, formatDate } from "@/lib/momcare/dates";
import week28Baby from "@/assets/week-28-baby.png";
import { Panel, EmptyState, PageHero, useUser } from "./ui";

const TRIMESTER_INFO = [
  { name: "First trimester", weeks: "1–13", note: "Major organs begin to form. Many mothers experience fatigue and nausea." },
  { name: "Second trimester", weeks: "14–27", note: "Energy often returns. The baby grows rapidly and movements may be felt." },
  { name: "Third trimester", weeks: "28–40", note: "The baby gains weight and prepares for birth. Regular check-ups are important." },
];

const WEEK_MILESTONES: Record<number, string> = {
  4: "The embryo implants in the uterus.",
  8: "Tiny fingers and toes begin to form.",
  12: "Reflexes develop; the baby can make small movements.",
  16: "You may feel the baby move for the first time (quickening).",
  20: "Anatomy scan may be scheduled around now.",
  24: "The baby responds to sound and light.",
  28: "The third trimester begins; lung development continues.",
  32: "The baby practices breathing movements.",
  36: "The baby settles into position for birth.",
  40: "The due date — the baby may arrive any time now.",
};

export default function PregnancyTimeline() {
  const { journey } = useUser();
  if (!journey?.activePregnancy) return <EmptyState title="No active pregnancy" body="Start a pregnancy record to see your timeline." />;
  const p = journey.activePregnancy;
  const lmp = p.lmpDate ?? p.dueDate;
  const g = gestationalInfo(lmp, p.dueDate);
  const currentWeek = g.weeks + 1;

  return (
    <div className="mc-page">
      <PageHero
        image={week28Baby}
        eyebrow="Pregnancy timeline"
        title={`Week ${currentWeek}`}
        subtitle={`Due ${formatDate(p.dueDate)} · Trimester ${g.trimester}`}
        badge={<>{g.progressPct}<small>%</small></>}
      />
      <Panel>
        <div className="mc-timeline-header">
          <div>
            <h2>Your pregnancy, week by week</h2>
            <p>Track development milestones and what to expect</p>
          </div>
          <div className="mc-progress-ring" style={{ ["--pct" as string]: g.progressPct }}>
            <span>{g.progressPct}%</span>
          </div>
        </div>
      </Panel>

      <div className="mc-grid-2">
        <Panel title="Trimester guide">
          <ul className="mc-trimester-list">
            {TRIMESTER_INFO.map((t, i) => (
              <li key={t.name} className={g.trimester === i + 1 ? "is-current" : ""}>
                <b>{t.name}</b>
                <span>{t.weeks}</span>
                <p>{t.note}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Development milestones">
          <ul className="mc-milestone-list">
            {Object.entries(WEEK_MILESTONES).map(([week, note]) => {
              const w = parseInt(week);
              return (
                <li key={week} className={currentWeek >= w ? "is-past" : ""}>
                  <b>Week {week}</b>
                  <p>{note}</p>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Week-by-week progress">
        <div className="mc-week-grid">
          {Array.from({ length: 40 }, (_, i) => i + 1).map((w) => (
            <div key={w} className={`mc-week-cell ${w === currentWeek ? "is-current" : ""} ${w < currentWeek ? "is-past" : ""}`}>
              {w}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
