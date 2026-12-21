"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { infantAge, formatDate } from "@/lib/momcare/dates";
import { useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal } from "./ui";

export default function InfantProfilePage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ name: "", dateOfBirth: "", gender: "", notes: "" }, careSchemas.infant);

  if (!userId) return null;
  const infants = journey?.infants ?? [];

  function saveInfant(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const i = d.infants.find((x) => x.id === editingId);
        if (i) { i.name = draft.name; i.dateOfBirth = draft.dateOfBirth; i.gender = draft.gender || undefined; i.notes = draft.notes || undefined; }
      });
      setEditingId(null);
    } else {
      const pregnancyId = journey?.activePregnancy?.id ?? db.pregnancies.filter((p) => p.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ?? "";
      const outcomeId = journey?.activeOutcome?.id ?? "";
      updateDb((d) => {
        d.infants.push({ id: uid(), userId: userId!, pregnancyId, outcomeId, name: draft.name, dateOfBirth: draft.dateOfBirth, gender: draft.gender || undefined, notes: draft.notes || undefined, createdAt: new Date().toISOString() });
      });
    }
    reset(); setShowForm(false);
  }

  function startEdit(i: typeof infants[0]) {
    setEditingId(i.id);
    setDraft({ name: i.name, dateOfBirth: i.dateOfBirth, gender: i.gender ?? "", notes: i.notes ?? "" });
    setShowForm(true);
  }

  function deleteInfant(id: string) {
    updateDb((d) => {
      d.infants = d.infants.filter((i) => i.id !== id);
      // Also remove associated logs
      d.feedingLogs = d.feedingLogs.filter((f) => f.infantId !== id);
      d.sleepLogs = d.sleepLogs.filter((s) => s.infantId !== id);
      d.diaperLogs = d.diaperLogs.filter((d) => d.infantId !== id);
      d.growthRecords = d.growthRecords.filter((g) => g.infantId !== id);
      d.vaccinationRecords = d.vaccinationRecords.filter((v) => v.infantId !== id);
      d.milestoneRecords = d.milestoneRecords.filter((m) => m.infantId !== id);
    });
  }

  return (
    <div className="mc-page">
      <Panel title="Baby profiles" action={<Button onClick={() => { setEditingId(null); reset(); setShowForm(true); }}>Add baby</Button>}>
        {showForm && (
          <FormModal title={editingId ? "Edit baby" : "Add baby"} onClose={() => { setShowForm(false); setEditingId(null); reset(); }}>
          <form className="mc-form" onSubmit={submit(saveInfant)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Name" name="name" value={draft.name} onChange={onChange} placeholder="Baby's name" required />
              <Field label="Date of birth" name="dateOfBirth" type="date" value={draft.dateOfBirth} onChange={onChange} required />
              <Field label="Gender" name="gender" value={draft.gender} onChange={onChange} options={[{ value: "", label: "Prefer not to say" }, { value: "female", label: "Female" }, { value: "male", label: "Male" }]} />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Anything to remember" />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveInfant)()}>{editingId ? "Update" : "Add baby"}</Button>
            <Button variant="ghost" onClick={() => { setShowForm(false); setEditingId(null); reset(); }}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {infants.length === 0 ? <EmptyState title="No babies yet" body="Add your baby's profile to start tracking." /> : (
          <ul className="mc-appointment-list">
            {infants.map((i) => {
              const age = infantAge(i.dateOfBirth);
              return (
                <li key={i.id}>
                  <div className="mc-appointment-main">
                    <b>{i.name}</b>
                    <small>{age.label} · Born {formatDate(i.dateOfBirth)}</small>
                    {i.notes && <p>{i.notes}</p>}
                  </div>
                  <div className="mc-appointment-actions">
                    <EditPill onClick={() => startEdit(i)} />
                    <ConfirmButton label="Delete" onConfirm={() => deleteInfant(i.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
