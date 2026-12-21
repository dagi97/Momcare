"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDate, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

export default function SleepPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ date: new Date().toISOString().slice(0, 10), startTime: "", endTime: "", isNap: "false", notes: "" }, careSchemas.sleep);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const logs = db.sleepLogs.filter((s) => s.userId === userId && s.infantId === baby.id).sort((a, b) => b.date.localeCompare(a.date));

  function saveLog(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const s = d.sleepLogs.find((x) => x.id === editingId);
        if (s) {
          s.date = draft.date;
          s.startTime = draft.startTime;
          s.endTime = draft.endTime || undefined;
          s.isNap = draft.isNap === "true";
          s.notes = draft.notes || undefined;
          s.voiceNotes = vn.get();
        }
      });
    } else {
      updateDb((d) => {
        d.sleepLogs.push({
          id: uid(), userId: userId!, infantId: baby.id, date: draft.date,
          startTime: draft.startTime, endTime: draft.endTime || undefined,
          isNap: draft.isNap === "true", notes: draft.notes || undefined, voiceNotes: vn.get(), createdAt: new Date().toISOString(),
        });
      });
    }
    reset(); setEditingId(null); vn.clear(); setShowForm(false);
  }

  function startEdit(s: typeof logs[0]) {
    setEditingId(s.id);
    setDraft({ date: s.date, startTime: s.startTime, endTime: s.endTime ?? "", isNap: s.isNap ? "true" : "false", notes: s.notes ?? "" });
    vn.set(s.voiceNotes);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function deleteLog(id: string) {
    updateDb((d) => { d.sleepLogs = d.sleepLogs.filter((s) => s.id !== id); });
  }

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Sleep — ${baby.name}`} action={<Button guide="log-sleep" onClick={() => setShowForm(true)}>Log sleep</Button>}>
        {showForm && (
          <FormModal title={editingId ? "Edit sleep" : "Log sleep"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveLog)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Date" name="date" type="date" value={draft.date} onChange={onChange} required />
              <Field label="Type" name="isNap" value={draft.isNap} onChange={onChange} options={[{ value: "false", label: "Night sleep" }, { value: "true", label: "Nap" }]} />
              <Field label="Start time" name="startTime" type="time" value={draft.startTime} onChange={onChange} required />
              <Field label="End time" name="endTime" type="time" value={draft.endTime} onChange={onChange} />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveLog)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {logs.length === 0 ? <EmptyState title="No sleep logs" body="Track your baby's sleep patterns." /> : (
          <ul className="mc-appointment-list">
            {logs.map((s) => (
              <li key={s.id}>
                <div className="mc-appointment-main">
                  <b>{s.isNap ? "Nap" : "Night sleep"}</b>
                  <small>{formatDate(s.date)} · {s.startTime}{s.endTime ? ` – ${s.endTime}` : " (ongoing)"}{s.notes ? ` · ${s.notes}` : ""}</small>
                  <VoiceNoteList notes={s.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(s)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteLog(s.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
