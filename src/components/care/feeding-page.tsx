"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDateTime, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

export default function FeedingPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ dateTime: new Date().toISOString().slice(0, 16), type: "breastfeeding", durationMinutes: "", amountMl: "", notes: "" }, careSchemas.feeding);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const logs = db.feedingLogs.filter((f) => f.userId === userId && f.infantId === baby.id).sort((a, b) => b.dateTime.localeCompare(a.dateTime));

  function saveLog(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const f = d.feedingLogs.find((x) => x.id === editingId);
        if (f) {
          f.dateTime = draft.dateTime;
          f.type = draft.type as "breastfeeding" | "bottle" | "other";
          f.durationMinutes = draft.durationMinutes ? parseInt(draft.durationMinutes) : undefined;
          f.amountMl = draft.amountMl ? parseFloat(draft.amountMl) : undefined;
          f.notes = draft.notes || undefined;
          f.voiceNotes = vn.get();
        }
      });
    } else {
      updateDb((d) => {
        d.feedingLogs.push({
          id: uid(), userId: userId!, infantId: baby.id, dateTime: draft.dateTime,
          type: draft.type as "breastfeeding" | "bottle" | "other",
          durationMinutes: draft.durationMinutes ? parseInt(draft.durationMinutes) : undefined,
          amountMl: draft.amountMl ? parseFloat(draft.amountMl) : undefined,
          notes: draft.notes || undefined, voiceNotes: vn.get(), createdAt: new Date().toISOString(),
        });
      });
    }
    reset(); setEditingId(null); vn.clear(); setShowForm(false);
  }

  function startEdit(f: typeof logs[0]) {
    setEditingId(f.id);
    setDraft({
      dateTime: f.dateTime.slice(0, 16), type: f.type,
      durationMinutes: f.durationMinutes?.toString() ?? "",
      amountMl: f.amountMl?.toString() ?? "",
      notes: f.notes ?? "",
    });
    vn.set(f.voiceNotes);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function deleteLog(id: string) {
    updateDb((d) => { d.feedingLogs = d.feedingLogs.filter((f) => f.id !== id); });
  }

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Feeding — ${baby.name}`} action={<Button guide="log-feeding" onClick={() => setShowForm(true)}>Log feeding</Button>}>
        {showForm && (
          <FormModal title={editingId ? "Edit feeding" : "Log feeding"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveLog)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Date & time" name="dateTime" type="datetime-local" value={draft.dateTime} onChange={onChange} required />
              <Field label="Type" name="type" value={draft.type} onChange={onChange} options={[{ value: "breastfeeding", label: "Breastfeeding" }, { value: "bottle", label: "Bottle" }, { value: "other", label: "Other" }]} />
              <Field label="Duration (min)" name="durationMinutes" type="number" min="1" value={draft.durationMinutes} onChange={onChange} placeholder="e.g. 15" />
              <Field label="Amount (ml)" name="amountMl" type="number" step="0.1" min="0" value={draft.amountMl} onChange={onChange} placeholder="e.g. 90" />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveLog)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {logs.length === 0 ? <EmptyState title="No feedings yet" body="Log your first feeding to start tracking." /> : (
          <ul className="mc-appointment-list">
            {logs.map((f) => (
              <li key={f.id}>
                <div className="mc-appointment-main">
                  <b>{f.type === "breastfeeding" ? "Breastfeeding" : f.type === "bottle" ? "Bottle" : "Other"}</b>
                  <small>{formatDateTime(f.dateTime)}{f.durationMinutes ? ` · ${f.durationMinutes} min` : ""}{f.amountMl ? ` · ${f.amountMl} ml` : ""}{f.notes ? ` · ${f.notes}` : ""}</small>
                  <VoiceNoteList notes={f.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(f)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteLog(f.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
