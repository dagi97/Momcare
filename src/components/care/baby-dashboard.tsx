"use client";

import { infantAge, formatDate } from "@/lib/momcare/dates";
import infantFeeding from "@/assets/infant-feeding.png";
import { Panel, Stat, EmptyState, PageHero, useUser, useSelectedInfant, BabySwitcher } from "./ui";

export default function BabyDashboard() {
  const { db, userId, journey } = useUser();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);
  if (!userId || !journey || journey.infants.length === 0 || !baby) {
    return <EmptyState title="No baby profile" body="Add your baby's profile to start tracking feeding, sleep, and growth." />;
  }
  const age = infantAge(baby.dateOfBirth);
  const feeding = db.feedingLogs.filter((f) => f.userId === userId && f.infantId === baby.id).sort((a, b) => b.dateTime.localeCompare(a.dateTime)).slice(0, 5);
  const sleep = db.sleepLogs.filter((s) => s.userId === userId && s.infantId === baby.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const diapers = db.diaperLogs.filter((d) => d.userId === userId && d.infantId === baby.id).sort((a, b) => b.dateTime.localeCompare(a.dateTime)).slice(0, 5);
  const growth = db.growthRecords.filter((g) => g.userId === userId && g.infantId === baby.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const vaccines = db.vaccinationRecords.filter((v) => v.userId === userId && v.infantId === baby.id).sort((a, b) => b.dateAdministered.localeCompare(a.dateAdministered));
  const milestones = db.milestoneRecords.filter((m) => m.userId === userId && m.infantId === baby.id).sort((a, b) => b.observedDate.localeCompare(a.observedDate)).slice(0, 5);

  return (
    <div className="mc-dashboard">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <PageHero
        image={infantFeeding}
        eyebrow="Baby care"
        title={baby.name}
        subtitle={`${age.label} · Born ${formatDate(baby.dateOfBirth)}`}
        badge={<>{age.months}<small>months</small></>}
      />

      <Panel>
        <div className="mc-stat-grid" data-guide="stats">
          <Stat label="Age" value={age.label} />
          <Stat label="Feedings today" value={`${feeding.filter((f) => f.dateTime.startsWith(new Date().toISOString().slice(0, 10))).length}`} />
          <Stat label="Diapers today" value={`${diapers.filter((d) => d.dateTime.startsWith(new Date().toISOString().slice(0, 10))).length}`} />
          <Stat label="Vaccinations" value={`${vaccines.length}`} />
        </div>
      </Panel>

      <div className="mc-grid-2">
        <Panel title="Recent feedings">
          {feeding.length === 0 ? <EmptyState title="No feedings" body="Log your first feeding." /> : (
            <ul className="mc-appointment-list">
              {feeding.map((f) => <li key={f.id}><div className="mc-appointment-main"><b>{f.type}</b><small>{formatDate(f.dateTime)}{f.durationMinutes ? ` · ${f.durationMinutes} min` : ""}{f.amountMl ? ` · ${f.amountMl} ml` : ""}</small></div></li>)}
            </ul>
          )}
        </Panel>

        <Panel title="Recent sleep">
          {sleep.length === 0 ? <EmptyState title="No sleep logs" body="Track your baby's sleep." /> : (
            <ul className="mc-appointment-list">
              {sleep.map((s) => <li key={s.id}><div className="mc-appointment-main"><b>{s.isNap ? "Nap" : "Night sleep"}</b><small>{formatDate(s.date)} · {s.startTime}{s.endTime ? ` – ${s.endTime}` : ""}</small></div></li>)}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mc-grid-2">
        <Panel title="Recent diapers">
          {diapers.length === 0 ? <EmptyState title="No diaper logs" body="Track diaper changes." /> : (
            <ul className="mc-appointment-list">
              {diapers.map((d) => <li key={d.id}><div className="mc-appointment-main"><b>{d.type}</b><small>{formatDate(d.dateTime)}</small></div></li>)}
            </ul>
          )}
        </Panel>

        <Panel title="Growth & milestones">
          {growth.length === 0 && milestones.length === 0 ? <EmptyState title="No records" body="Add growth measurements and milestones." /> : (
            <ul className="mc-appointment-list">
              {growth.map((g) => <li key={g.id}><div className="mc-appointment-main"><b>Growth: {g.weightKg ? `${g.weightKg} kg` : ""}{g.lengthCm ? ` · ${g.lengthCm} cm` : ""}</b><small>{formatDate(g.date)}</small></div></li>)}
              {milestones.map((m) => <li key={m.id}><div className="mc-appointment-main"><b>{m.title}</b><small>{formatDate(m.observedDate)} · {m.category}</small></div></li>)}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
