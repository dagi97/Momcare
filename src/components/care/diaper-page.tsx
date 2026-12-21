"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDateTime, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

export default function DiaperPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ dateTime: new Date().toISOString().slice(0, 16), type: "wet", notes: "" }, careSchemas.diaper);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const logs = db.diaperLogs.filter((d) => d.userId === userId && d.infantId === baby.id).sort((a, b) => b.dateTime.localeCompare(a.dateTime));

  function saveLog(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const x = d.diaperLogs.find((l) => l.id === editingId);
        if (x) {
          x.dateTime = draft.dateTime;
          x.type = draft.type as "wet" | "soiled" | "mixed" | "dry";
          x.notes = draft.notes || undefined;
          x.voiceNotes = vn.get();
        }
      });
    } else {
      updateDb((d) => {
        d.diaperLogs.push({
          id: uid(), userId: userId!, infantId: baby.id, dateTime: draft.dateTime,
          type: draft.type as "wet" | "soiled" | "mixed" | "dry",
          notes: draft.notes || undefined, voiceNotes: vn.get(), createdAt: new Date().toISOString(),
        });
      });
    }
    reset(); setEditingId(null); vn.clear(); setShowForm(false);
  }

  function startEdit(d: typeof logs[0]) {
    setEditingId(d.id);
    setDraft({ dateTime: d.dateTime.slice(0, 16), type: d.type, notes: d.notes ?? "" });
    vn.set(d.voiceNotes);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function deleteLog(id: string) {
    updateDb((d) => { d.diaperLogs = d.diaperLogs.filter((x) => x.id !== id); });
  }

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Diapers — ${baby.name}`} action={<Button guide="log-diaper" onClick={() => setShowForm(true)}>Log diaper</Button>}>
        {showForm && (
          <FormModal title={editingId ? "Edit diaper log" : "Log diaper"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveLog)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Date & time" name="dateTime" type="datetime-local" value={draft.dateTime} onChange={onChange} required />
              <Field label="Type" name="type" value={draft.type} onChange={onChange} options={[{ value: "wet", label: "Wet" }, { value: "soiled", label: "Soiled" }, { value: "mixed", label: "Mixed" }, { value: "dry", label: "Dry" }]} />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveLog)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {logs.length === 0 ? <EmptyState title="No diaper logs" body="Track diaper changes." /> : (
          <ul className="mc-appointment-list">
            {logs.map((d) => (
              <li key={d.id}>
                <div className="mc-appointment-main">
                  <b>{d.type.charAt(0).toUpperCase() + d.type.slice(1)}</b>
                  <small>{formatDateTime(d.dateTime)}{d.notes ? ` · ${d.notes}` : ""}</small>
                  <VoiceNoteList notes={d.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(d)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteLog(d.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
