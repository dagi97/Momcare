"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { ETHIOPIAN_VACCINE_SCHEDULE } from "@/lib/momcare/seed";
import { formatDate, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

export default function VaccinationPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ vaccineName: "", dateAdministered: "", doseNumber: "", notes: "" }, careSchemas.vaccination);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const records = db.vaccinationRecords.filter((v) => v.userId === userId && v.infantId === baby.id).sort((a, b) => b.dateAdministered.localeCompare(a.dateAdministered));

  function saveRecord(e?: React.FormEvent) {
    e?.preventDefault();
    const values = {
      vaccineName: draft.vaccineName,
      dateAdministered: draft.dateAdministered,
      doseNumber: draft.doseNumber ? parseInt(draft.doseNumber) : undefined,
      notes: draft.notes || undefined,
      voiceNotes: vn.get(),
    };
    if (editingId) {
      updateDb((d) => {
        const v = d.vaccinationRecords.find((x) => x.id === editingId);
        if (v) Object.assign(v, values);
      });
    } else {
      updateDb((d) => {
        d.vaccinationRecords.push({ id: uid(), userId: userId!, infantId: baby.id, ...values, createdAt: new Date().toISOString() });
      });
    }
    reset(); setEditingId(null); vn.clear(); setShowForm(false);
  }

  function startEdit(v: typeof records[0]) {
    setEditingId(v.id);
    setDraft({ vaccineName: v.vaccineName, dateAdministered: v.dateAdministered, doseNumber: v.doseNumber?.toString() ?? "", notes: v.notes ?? "" });
    vn.set(v.voiceNotes);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function deleteRecord(id: string) {
    updateDb((d) => { d.vaccinationRecords = d.vaccinationRecords.filter((v) => v.id !== id); });
  }

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Vaccinations — ${baby.name}`} action={<Button guide="add-record" onClick={() => setShowForm(true)}>Add record</Button>}>
        <p className="mc-page-intro">Ethiopian national immunization schedule (educational reference). Always follow your healthcare provider's guidance.</p>

        {showForm && (
          <FormModal title={editingId ? "Edit vaccination record" : "Add vaccination record"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveRecord)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Vaccine" name="vaccineName" value={draft.vaccineName} onChange={onChange} placeholder="e.g. BCG" required />
              <Field label="Date administered" name="dateAdministered" type="date" value={draft.dateAdministered} onChange={onChange} required />
              <Field label="Dose number" name="doseNumber" type="number" min="1" value={draft.doseNumber} onChange={onChange} placeholder="e.g. 1" />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveRecord)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        <div className="mc-vaccine-schedule" data-guide="schedule">
          <h3>Ethiopian immunization schedule</h3>
          <div className="mc-vaccine-grid">
            {ETHIOPIAN_VACCINE_SCHEDULE.map((v) => (
              <div key={v.name} className="mc-vaccine-card">
                <b>{v.name}</b>
                <ul>{v.doses.map((d) => <li key={d.label}>{d.label}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>

        {records.length === 0 ? <EmptyState title="No vaccination records" body="Add records as your baby receives vaccines." /> : (
          <ul className="mc-appointment-list">
            {records.map((v) => (
              <li key={v.id}>
                <div className="mc-appointment-main">
                  <b>{v.vaccineName}{v.doseNumber ? ` · Dose ${v.doseNumber}` : ""}</b>
                  <small>{formatDate(v.dateAdministered)}{v.notes ? ` · ${v.notes}` : ""}</small>
                  <VoiceNoteList notes={v.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(v)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteRecord(v.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
