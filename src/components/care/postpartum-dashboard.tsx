"use client";

import { postpartumInfo, formatDate } from "@/lib/momcare/dates";
import motherAtHome from "@/assets/mother-at-home.png";
import { Panel, Stat, EmptyState, PageHero, useUser } from "./ui";

export default function PostpartumDashboard() {
  const { db, userId, journey } = useUser();
  if (!userId || !journey?.postpartumDeliveryDate) {
    return <EmptyState title="No postpartum record" body="Postpartum tracking begins after delivery." />;
  }
  const deliveryDate = journey.postpartumDeliveryDate;
  const pp = postpartumInfo(deliveryDate);
  const outcome = journey.activeOutcome;
  const isLoss = outcome && outcome.type !== "live_birth";
  const name = db.motherProfiles.find((m) => m.userId === userId)?.displayName || "there";

  const upcoming = db.appointments.filter((a) => a.userId === userId && a.status === "upcoming" && a.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const recentJournal = db.journalEntries.filter((j) => j.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const selfCare = db.selfCareItems.filter((s) => s.userId === userId);
  const today = new Date().toISOString().slice(0, 10);
  const doneToday = selfCare.filter((s) => s.doneDates.includes(today)).length;
  const articles = db.articles.filter((a) => a.stages.includes("postpartum")).slice(0, 3);

  return (
    <div className="mc-dashboard">
      <PageHero
        image={motherAtHome}
        eyebrow={isLoss ? "Recovery" : "Postpartum"}
        title={`Hello, ${name}`}
        subtitle={isLoss ? "Your recovery space — take all the time you need" : `It's been ${pp.weeks} week${pp.weeks === 1 ? "" : "s"} since your delivery`}
        badge={<>{pp.days}<small>days</small></>}
      />

      <Panel>
        <div className="mc-stat-grid">
          <Stat label="Days since delivery" value={`${pp.days}`} hint={pp.days === 0 ? "Delivery day" : undefined} />
          <Stat label="Weeks" value={`${pp.weeks}w ${pp.daysRemainder}d`} />
          <Stat label="Self-care today" value={`${doneToday}/${selfCare.length || "—"}`} hint="items completed" />
        </div>
      </Panel>

      <div className="mc-grid-2">
        <Panel title="Upcoming appointments">
          {upcoming.length === 0 ? <EmptyState title="No appointments" body="Add a postnatal check-up." /> : (
            <ul className="mc-appointment-list">
              {upcoming.map((a) => <li key={a.id}><div className="mc-appointment-main"><b>{a.title}</b><small>{formatDate(a.date)}{a.facility ? ` · ${a.facility}` : ""}</small></div></li>)}
            </ul>
          )}
        </Panel>

        <Panel title="Recent journal entries">
          {recentJournal.length === 0 ? <EmptyState title="No entries yet" body="Your private journal is here when you're ready." /> : (
            <ul className="mc-appointment-list">
              {recentJournal.map((j) => <li key={j.id}><div className="mc-appointment-main"><b>{j.emotionTags[0] || "Reflection"}</b><small>{formatDate(j.date)} · {j.content.slice(0, 60)}{j.content.length > 60 ? "…" : ""}</small></div></li>)}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Self-care checklist">
        {selfCare.length === 0 ? <EmptyState title="No items yet" body="Add self-care activities to track." /> : (
          <ul className="mc-checklist">
            {selfCare.map((s) => {
              const done = s.doneDates.includes(today);
              return (
                <li key={s.id} className={done ? "is-done" : ""}>
                  <span className="mc-check" />
                  <span>{s.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="Postpartum education">
        <div className="mc-article-grid">
          {articles.map((a) => (
            <div key={a.id} className="mc-article-mini">
              <span>{a.category}</span>
              <b>{a.title}</b>
              <p>{a.description}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
