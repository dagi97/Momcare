"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDate, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, LineChart, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

export default function GrowthPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ date: new Date().toISOString().slice(0, 10), weightKg: "", lengthCm: "", headCircumferenceCm: "", notes: "" }, careSchemas.growth);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const records = db.growthRecords.filter((g) => g.userId === userId && g.infantId === baby.id).sort((a, b) => a.date.localeCompare(b.date));

  function saveRecord(e?: React.FormEvent) {
    e?.preventDefault();
    const values = {
      date: draft.date,
      weightKg: draft.weightKg ? parseFloat(draft.weightKg) : undefined,
      lengthCm: draft.lengthCm ? parseFloat(draft.lengthCm) : undefined,
      headCircumferenceCm: draft.headCircumferenceCm ? parseFloat(draft.headCircumferenceCm) : undefined,
      notes: draft.notes || undefined,
      voiceNotes: vn.get(),
    };
    if (editingId) {
      updateDb((d) => {
        const r = d.growthRecords.find((x) => x.id === editingId);
        if (r) Object.assign(r, values);
      });
    } else {
      updateDb((d) => {
        d.growthRecords.push({ id: uid(), userId: userId!, infantId: baby.id, ...values, createdAt: new Date().toISOString() });
      });
    }
    reset(); setEditingId(null); vn.clear(); setShowForm(false);
  }

  function startEdit(r: typeof records[0]) {
    setEditingId(r.id);
    setDraft({
      date: r.date,
      weightKg: r.weightKg?.toString() ?? "",
      lengthCm: r.lengthCm?.toString() ?? "",
      headCircumferenceCm: r.headCircumferenceCm?.toString() ?? "",
      notes: r.notes ?? "",
    });
    vn.set(r.voiceNotes);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function deleteRecord(id: string) {
    updateDb((d) => { d.growthRecords = d.growthRecords.filter((g) => g.id !== id); });
  }

  const weightPoints = records.filter((r) => r.weightKg).map((r) => ({ date: r.date, value: r.weightKg! }));
  const lengthPoints = records.filter((r) => r.lengthCm).map((r) => ({ date: r.date, value: r.lengthCm! }));

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Growth — ${baby.name}`} action={<Button guide="add-measurement" onClick={() => setShowForm(true)}>Add measurement</Button>}>
        <p className="mc-page-intro">Track your baby's growth over time. These are records, not medical assessments.</p>

        {showForm && (
          <FormModal title={editingId ? "Edit measurement" : "Add growth measurement"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveRecord)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Date" name="date" type="date" value={draft.date} onChange={onChange} required />
              <Field label="Weight (kg)" name="weightKg" type="number" step="0.01" min="0" value={draft.weightKg} onChange={onChange} placeholder="e.g. 4.2" />
              <Field label="Length (cm)" name="lengthCm" type="number" step="0.1" min="0" value={draft.lengthCm} onChange={onChange} placeholder="e.g. 52" />
              <Field label="Head circumference (cm)" name="headCircumferenceCm" type="number" step="0.1" min="0" value={draft.headCircumferenceCm} onChange={onChange} placeholder="e.g. 35" />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveRecord)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {weightPoints.length > 1 && <LineChart points={weightPoints} label="Weight" unit="kg" />}
        {lengthPoints.length > 1 && <LineChart points={lengthPoints} label="Length" unit="cm" />}

        {records.length === 0 ? <EmptyState title="No growth records" body="Add measurements to track your baby's growth." /> : (
          <ul className="mc-appointment-list">
            {records.map((r) => (
              <li key={r.id}>
                <div className="mc-appointment-main">
                  <b>{formatDate(r.date)}</b>
                  <small>{[r.weightKg ? `${r.weightKg} kg` : "", r.lengthCm ? `${r.lengthCm} cm` : "", r.headCircumferenceCm ? `HC ${r.headCircumferenceCm} cm` : ""].filter(Boolean).join(" · ")}{r.notes ? ` · ${r.notes}` : ""}</small>
                  <VoiceNoteList notes={r.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(r)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteRecord(r.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
