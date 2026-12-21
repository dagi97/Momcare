"use client";

// Unified multi-journey overview — shown on the Today dashboard.
// Summarizes every active pregnancy and every baby without clutter:
// one compact card per journey, expandable detail only when needed.

import Link from "next/link";
import { gestationalInfo, infantAge, formatDate, estimatedLmp } from "@/lib/momcare/dates";
import { useUser, Panel } from "./ui";

const PREG_LABEL: Record<string, string> = {
  singleton: "Singleton", twins: "Twins", triplets: "Triplets",
  quadruplets: "Quadruplets", quintuplets: "Quintuplets", higher_order: "Multiples", unknown: "",
};

export default function JourneyOverviewPanel() {
  const { db, userId, journey } = useUser();
  if (!userId || !journey) return null;

  const pregnancies = journey.activePregnancies;
  const infants = journey.infants;
  const hasMultiple = pregnancies.length > 1 || infants.length > 1;
  if (!hasMultiple) return null; // single-journey mothers keep the existing hero only

  return (
    <Panel title="Your journeys" className="mc-journey-panel">
      <div className="mc-journey-cards">
        {pregnancies.map((p, i) => {
          const g = gestationalInfo(p.lmpDate ?? estimatedLmp(p.dueDate), p.dueDate);
          const typeLabel = PREG_LABEL[p.pregnancyType ?? ""] ?? "";
          const babies = db.infants.filter((inf) => inf.pregnancyId === p.id);
          return (
            <div key={p.id} className="mc-journey-card">
              <div className="mc-journey-badges">
                <span className="mc-pill mc-pill-neutral">Pregnancy {i + 1}</span>
                {typeLabel && <span className="mc-pill mc-pill-neutral">{typeLabel}</span>}
              </div>
              <h3>Week {g.weeks + 1}{g.days ? ` · ${g.days} days` : ""}</h3>
              <p>Due {formatDate(p.dueDate)} · Trimester {g.trimester}</p>
              {babies.length > 0 && <p>Expecting: {babies.map((b) => b.name).join(", ")}</p>}
            </div>
          );
        })}
        {infants.map((inf) => {
          const age = infantAge(inf.dateOfBirth);
          const siblings = infants.filter((x) => x.pregnancyId === inf.pregnancyId && x.id !== inf.id);
          return (
            <div key={inf.id} className="mc-journey-card">
              <div className="mc-journey-badges">
                <span className="mc-pill mc-pill-neutral">Baby</span>
                {inf.tempLabel && <span className="mc-pill mc-pill-neutral">{inf.tempLabel}</span>}
              </div>
              <h3>{inf.name} · {age.label}</h3>
              <p>Born {formatDate(inf.dateOfBirth)}{inf.gender ? ` · ${inf.gender}` : ""}</p>
              {siblings.length > 0 && <p>With {siblings.map((s) => s.name).join(", ")}</p>}
            </div>
          );
        })}
      </div>
      <p className="mc-page-intro" style={{ marginTop: 14 }}>
        <Link href="/care/pregnancy/journeys" className="mc-pill mc-pill-neutral">Manage all journeys</Link>
      </p>
    </Panel>
  );
}
