"use client";

import { gestationalInfo, formatDate } from "@/lib/momcare/dates";
import pregnancyRest from "@/assets/pregnancy-rest.png";
import { Panel, Stat, EmptyState, PageHero, useUser } from "./ui";

export default function PregnancyDashboard() {
  const { db, userId, user, journey } = useUser();
  if (!userId || !journey?.activePregnancy) {
    return <EmptyState title="No active pregnancy" body="You don't have an active pregnancy record. Start a new pregnancy from your profile." />;
  }
  const p = journey.activePregnancy;
  const lmp = p.lmpDate ?? p.dueDate;
  const g = gestationalInfo(lmp, p.dueDate);
  const name = db.motherProfiles.find((m) => m.userId === userId)?.displayName || user?.fullName || "there";
  const upcoming = db.appointments.filter((a) => a.userId === userId && a.status === "upcoming" && a.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const recentLogs = db.symptomLogs.filter((l) => l.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const recentWeights = db.weightLogs.filter((l) => l.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  return (
    <div className="mc-dashboard">
      <PageHero
        image={pregnancyRest}
        eyebrow="Pregnancy"
        title={`Hello, ${name}`}
        subtitle={`Week ${g.weeks + 1} of your pregnancy · due ${formatDate(p.dueDate)}`}
        badge={<>{g.weeks + 1}<small>weeks</small></>}
      />

      <Panel>
        <div className="mc-stat-grid">
          <Stat label="Gestational age" value={`${g.weeks}w ${g.days}d`} hint={`Trimester ${g.trimester}`} />
          <Stat label="Due date" value={formatDate(p.dueDate)} hint={`${g.daysRemaining} days remaining`} />
          <Stat label="Progress" value={`${g.progressPct}%`} hint="of ~40 weeks" />
        </div>
        <div className="mc-progress-bar"><div style={{ width: `${g.progressPct}%` }} /></div>
      </Panel>

      <div className="mc-grid-2">
        <Panel title="Upcoming appointments">
          {upcoming.length === 0 ? <EmptyState title="No appointments" body="Add your next antenatal check-up." /> : (
            <ul className="mc-appointment-list">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <div className="mc-appointment-main"><b>{a.title}</b><small>{formatDate(a.date)}{a.time ? ` · ${a.time}` : ""}{a.facility ? ` · ${a.facility}` : ""}</small></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent health logs">
          {recentLogs.length === 0 && recentWeights.length === 0 ? <EmptyState title="No logs yet" body="Record symptoms or weight to build your history." /> : (
            <ul className="mc-appointment-list">
              {recentLogs.map((l) => <li key={l.id}><div className="mc-appointment-main"><b>{l.symptoms.join(", ") || "Symptoms"}</b><small>{formatDate(l.date)}{l.notes ? ` · ${l.notes}` : ""}</small></div></li>)}
              {recentWeights.map((w) => <li key={w.id}><div className="mc-appointment-main"><b>Weight: {w.weightKg} kg</b><small>{formatDate(w.date)}</small></div></li>)}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
