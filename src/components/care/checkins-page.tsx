"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { useUser, Panel, Button, EmptyState, Field, useDraft, FormModal } from "./ui";

export default function CheckInsPage() {
  const { db, userId } = useUser();
  const [showPrompt, setShowPrompt] = useState(false);
  const { draft, onChange , submit, errors } = useDraft({ reflection: "" }, careSchemas.reflection);

  if (!userId) return null;

  const checkIn = db.checkIns.find((c) => c.userId === userId);
  const recentEntries = db.journalEntries.filter((j) => j.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  function saveCheckIn() {
    if (!checkIn) return;
    updateDb((d) => {
      const c = d.checkIns.find((x) => x.userId === userId);
      if (c) c.lastCompletedAt = new Date().toISOString();
      d.journalEntries.push({ id: uid(), userId: userId!, date: new Date().toISOString().slice(0, 10), content: `[Check-in] ${draft.reflection}`, emotionTags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    });
    setShowPrompt(false);
  }

  function toggleCheckIns() {
    updateDb((d) => {
      const existing = d.checkIns.find((c) => c.userId === userId);
      if (existing) existing.enabled = !existing.enabled;
      else d.checkIns.push({ id: uid(), userId: userId!, enabled: true, frequency: "weekly", createdAt: new Date().toISOString() });
    });
  }

  function setFrequency(freq: "daily" | "every_few_days" | "weekly") {
    updateDb((d) => {
      const c = d.checkIns.find((x) => x.userId === userId);
      if (c) c.frequency = freq;
    });
  }

  return (
    <div className="mc-page">
      <Panel title="Wellbeing check-ins">
        <p className="mc-page-intro">Optional self-reflection prompts. These are not scored or assessed — they're just gentle reminders to check in with yourself.</p>

        <div className="mc-checkin-controls">
          <label className="mc-toggle" data-guide="enable-checkins">
            <input type="checkbox" checked={checkIn?.enabled ?? false} onChange={toggleCheckIns} />
            <span>{checkIn?.enabled ? "Check-ins enabled" : "Enable check-ins"}</span>
          </label>
          {checkIn?.enabled && (
            <div className="mc-frequency">
              <span>Frequency:</span>
              {(["daily", "every_few_days", "weekly"] as const).map((f) => (
                <button key={f} className={checkIn.frequency === f ? "is-active" : ""} onClick={() => setFrequency(f)}>
                  {f === "daily" ? "Daily" : f === "every_few_days" ? "Every few days" : "Weekly"}
                </button>
              ))}
            </div>
          )}
        </div>

        {checkIn?.enabled && (
          <div className="mc-checkin-prompt">
            <p>How are you feeling today? Take a moment to reflect.</p>
            <Button guide="start-reflection" onClick={() => setShowPrompt(true)}>Start reflection</Button>
            {showPrompt && (
              <FormModal title="Wellbeing reflection" onClose={() => setShowPrompt(false)}>
                <form className="mc-form" onSubmit={submit(saveCheckIn)}>
                  <Field label="Your reflection" name="reflection" value={draft.reflection} onChange={onChange} placeholder="What's on your mind?" />
                <FormErrors errors={errors} />
                <div className="mc-appt-modal-actions">
                  <Button type="submit">Save reflection</Button>
                  <Button variant="ghost" onClick={() => setShowPrompt(false)}>Cancel</Button>
                </div>
                </form>
              </FormModal>
            )}
          </div>
        )}

        {recentEntries.length > 0 && (
          <div className="mc-recent-entries">
            <h3>Recent reflections</h3>
            <ul className="mc-appointment-list">
              {recentEntries.map((j) => (
                <li key={j.id}><div className="mc-appointment-main"><b>{j.date}</b><small>{j.content.slice(0, 80)}{j.content.length > 80 ? "…" : ""}</small></div></li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
