"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import motherAndChildOutdoors from "@/assets/mother-and-child-outdoors.png";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDate, useUser, Panel, Button, EmptyState, Field, PageHero, EditPill, useDraft, FormModal } from "./ui";

export default function LossSupportPage() {
  const { db, userId, journey } = useUser();
  const [showNewPregnancy, setShowNewPregnancy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ dueDate: "", lmpDate: "" }, careSchemas.pregnancyDates);

  if (!userId) return null;

  const outcomes = db.outcomes.filter((o) => o.userId === userId);
  const pregnancies = db.pregnancies.filter((p) => p.userId === userId);
  const articles = db.articles.filter((a) => a.category === "wellbeing" || a.id === "art-pregnancy-loss-support");
  const journalEntries = db.journalEntries.filter((j) => j.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  function closeForm() {
    setShowNewPregnancy(false);
    setEditingId(null);
    reset();
  }

  function startEdit(p: typeof pregnancies[0]) {
    setEditingId(p.id);
    setDraft({ dueDate: p.dueDate, lmpDate: p.lmpDate ?? "" });
    setShowNewPregnancy(true);
  }

  function savePregnancy(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const p = d.pregnancies.find((x) => x.id === editingId);
        if (p) {
          p.dueDate = draft.dueDate;
          if (draft.lmpDate) p.lmpDate = draft.lmpDate;
        }
      });
    } else {
      const lmp = draft.lmpDate || (() => { const d = new Date(`${draft.dueDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 280); return d.toISOString().slice(0, 10); })();
      updateDb((d) => {
        d.pregnancies.push({ id: uid(), userId: userId!, lmpDate: lmp, dueDate: draft.dueDate, status: "active", createdAt: new Date().toISOString() });
      });
    }
    closeForm();
  }

  return (
    <div className="mc-page mc-loss-page">
      <PageHero
        image={motherAndChildOutdoors}
        eyebrow="Support space"
        title="Pregnancy Loss & Support"
        subtitle="We're sorry for your loss. This space offers gentle information and support — no pressure, no timelines."
      />

      <div className="mc-grid-2">
        <Panel title="Your journey" action={<Button onClick={() => setShowNewPregnancy(true)}>Start a new pregnancy record</Button>}>
          {pregnancies.length === 0 ? <EmptyState title="No records" body="Your pregnancy history will appear here." /> : (
            <ul className="mc-appointment-list">
              {pregnancies.map((p) => {
                const outcome = outcomes.find((o) => o.pregnancyId === p.id);
                return (
                  <li key={p.id}>
                    <div className="mc-appointment-main">
                      <b>{p.status === "active" ? "Current pregnancy" : outcome ? outcome.type.replace("_", " ") : "Ended"}</b>
                      <small>Due {formatDate(p.dueDate)}{outcome?.deliveryDate ? ` · Delivered ${formatDate(outcome.deliveryDate)}` : ""}{outcome?.lossDate ? ` · ${formatDate(outcome.lossDate)}` : ""}</small>
                    </div>
                    <div className="mc-appointment-actions">
                      <EditPill onClick={() => startEdit(p)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {showNewPregnancy && (
            <FormModal title={editingId ? "Edit pregnancy" : "Start a new pregnancy"} onClose={closeForm}>
              <form className="mc-form" onSubmit={submit(savePregnancy)}>
        <FormErrors errors={errors} />
                <Field label="Due date" name="dueDate" type="date" value={draft.dueDate} onChange={onChange} required />
                <Field label="LMP (optional)" name="lmpDate" type="date" value={draft.lmpDate} onChange={onChange} />
              </form>
              <div className="mc-appt-modal-actions">
                <Button onClick={() => void submit(savePregnancy)()}>{editingId ? "Save changes" : "Start new pregnancy"}</Button>
                <Button variant="ghost" onClick={closeForm}>Cancel</Button>
              </div>
            </FormModal>
          )}
        </Panel>

        <Panel title="Gentle support resources">
          <div className="mc-support-list">
            <div className="mc-support-item">
              <b>Emotional wellbeing</b>
              <p>Grief after pregnancy loss is real and valid. There's no timeline for healing.</p>
            </div>
            <div className="mc-support-item">
              <b>Physical recovery</b>
              <p>Your body needs rest and care. Contact your healthcare provider for medical guidance.</p>
            </div>
            <div className="mc-support-item">
              <b>Professional support</b>
              <p>Counselors, support groups, and healthcare providers can help. You don't have to go through this alone.</p>
            </div>
            <div className="mc-support-item">
              <b>Privacy</b>
              <p>Your journal and records are private. You control what you share and when.</p>
            </div>
          </div>
        </Panel>
      </div>

      {journalEntries.length > 0 && (
        <Panel title="Recent journal entries">
          <ul className="mc-appointment-list">
            {journalEntries.map((j) => (
              <li key={j.id}><div className="mc-appointment-main"><b>{formatDate(j.date)}</b><small>{j.content.slice(0, 80)}{j.content.length > 80 ? "…" : ""}</small></div></li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Support articles">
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
