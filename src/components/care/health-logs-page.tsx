"use client";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDate, useUser, Panel, Field, TextArea, Button, EmptyState, ConfirmButton, EditPill, LineChart, useDraft, FormModal } from "./ui";

const SYMPTOMS = ["Nausea", "Fatigue", "Headache", "Back pain", "Swelling", "Heartburn", "Insomnia", "Mood changes", "Cramping", "Spotting", "Other"];

export default function HealthLogsPage() {
  const { db, userId, journey } = useUser();
  const [tab, setTab] = useState<"symptoms" | "weight">("symptoms");
  const [showSymptomForm, setShowSymptomForm] = useState(false);
  const [showWeightForm, setShowWeightForm] = useState(false);
  const { draft: symDraft, setDraft: setSymDraft, onChange: symChange, reset: symReset } = useDraft({ date: new Date().toISOString().slice(0, 10), notes: "" });
  const { draft: wtDraft, setDraft: setWtDraft, onChange: wtChange, reset: wtReset } = useDraft({ date: new Date().toISOString().slice(0, 10), weightKg: "", notes: "", photoUrl: "" });
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [editingSymptomId, setEditingSymptomId] = useState<string | null>(null);
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);

  if (!userId || !journey?.activePregnancy) return <EmptyState title="No active pregnancy" body="Health logs are available during pregnancy." />;
  const pregnancyId = journey.activePregnancy.id;

  const symptoms = db.symptomLogs.filter((l) => l.userId === userId && l.pregnancyId === pregnancyId).sort((a, b) => b.date.localeCompare(a.date));
  const weights = db.weightLogs.filter((l) => l.userId === userId && l.pregnancyId === pregnancyId).sort((a, b) => a.date.localeCompare(b.date));

  function addSymptom(e?: React.FormEvent) {
    e?.preventDefault();
    if (selectedSymptoms.length === 0) return;
    updateDb((d) => {
      if (editingSymptomId) {
        const l = d.symptomLogs.find((x) => x.id === editingSymptomId);
        if (l) { l.date = symDraft.date; l.symptoms = selectedSymptoms; l.notes = symDraft.notes || undefined; }
      } else {
        d.symptomLogs.push({ id: uid(), userId: userId!, pregnancyId, date: symDraft.date, symptoms: selectedSymptoms, notes: symDraft.notes || undefined, createdAt: new Date().toISOString() });
      }
    });
    setSelectedSymptoms([]); setEditingSymptomId(null); symReset(); setShowSymptomForm(false);
  }

  function openEditSymptom(l: (typeof symptoms)[number]) {
    setSymDraft({ date: l.date, notes: l.notes ?? "" });
    setSelectedSymptoms(l.symptoms);
    setEditingSymptomId(l.id);
    setShowSymptomForm(true);
  }

  function addWeight(e?: React.FormEvent) {
    e?.preventDefault();
    const kg = parseFloat(wtDraft.weightKg);
    if (!kg || kg < 30 || kg > 200) return;
    updateDb((d) => {
      if (editingWeightId) {
        const w = d.weightLogs.find((x) => x.id === editingWeightId);
        if (w) { w.date = wtDraft.date; w.weightKg = kg; w.notes = wtDraft.notes || undefined; w.photoUrl = wtDraft.photoUrl || undefined; }
      } else {
        d.weightLogs.push({ id: uid(), userId: userId!, pregnancyId, date: wtDraft.date, weightKg: kg, notes: wtDraft.notes || undefined, photoUrl: wtDraft.photoUrl || undefined, createdAt: new Date().toISOString() });
      }
    });
    setEditingWeightId(null); wtReset(); setShowWeightForm(false);
  }

  function openEditWeight(w: (typeof weights)[number]) {
    setWtDraft({ date: w.date, weightKg: String(w.weightKg), notes: w.notes ?? "", photoUrl: w.photoUrl ?? "" });
    setEditingWeightId(w.id);
    setShowWeightForm(true);
  }

  function deleteLog(collection: "symptomLogs" | "weightLogs", id: string) {
    updateDb((d) => {
      if (collection === "symptomLogs") d.symptomLogs = d.symptomLogs.filter((r) => r.id !== id);
      else d.weightLogs = d.weightLogs.filter((r) => r.id !== id);
    });
  }

  return (
    <div className="mc-page">
      <Panel title="Health logs" action={<div className="mc-tab-actions"><Button variant={tab === "symptoms" ? "primary" : "secondary"} onClick={() => setTab("symptoms")}>Symptoms</Button><Button variant={tab === "weight" ? "primary" : "secondary"} onClick={() => setTab("weight")}>Weight</Button></div>}>
        {tab === "symptoms" ? (
          <>
            <div className="mb-4"><Button guide="log-symptoms" onClick={() => setShowSymptomForm(true)}>Log symptoms</Button></div>
            {showSymptomForm && (
              <FormModal title={editingSymptomId ? "Edit symptom log" : "Log symptoms"} onClose={() => { setShowSymptomForm(false); setEditingSymptomId(null); setSelectedSymptoms([]); symReset(); }}>
              <form className="mc-form" onSubmit={addSymptom}>
                <Field label="Date" name="date" type="date" value={symDraft.date} onChange={symChange} required />
                <div className="mc-symptom-grid">
                  {SYMPTOMS.map((s) => (
                    <label key={s} className={`mc-symptom-chip ${selectedSymptoms.includes(s) ? "is-selected" : ""}`}>
                      <input type="checkbox" checked={selectedSymptoms.includes(s)} onChange={(e) => setSelectedSymptoms((prev) => e.target.checked ? [...prev, s] : prev.filter((x) => x !== s))} />
                      {s}
                    </label>
                  ))}
                </div>
                <TextArea label="Notes" name="notes" value={symDraft.notes} onChange={symChange} placeholder="How are you feeling?" rows={2} />
              </form>
              <div className="mc-appt-modal-actions">
                <Button onClick={() => addSymptom()} disabled={selectedSymptoms.length === 0}>{editingSymptomId ? "Save changes" : "Save log"}</Button>
                <Button variant="ghost" onClick={() => { setShowSymptomForm(false); setEditingSymptomId(null); setSelectedSymptoms([]); symReset(); }}>Cancel</Button>
              </div>
              </FormModal>
            )}
            {symptoms.length === 0 ? <EmptyState title="No symptom logs" body="Log how you're feeling to track patterns." /> : (
              <ul className="mc-appointment-list">
                {symptoms.map((l) => (
                  <li key={l.id}>
                    <div className="mc-appointment-main"><b>{l.symptoms.join(", ")}</b><small>{formatDate(l.date)}{l.notes ? ` · ${l.notes}` : ""}</small></div>
                    <div className="mc-appointment-actions">
                      <EditPill onClick={() => openEditSymptom(l)} />
                      <ConfirmButton label="Delete" onConfirm={() => deleteLog("symptomLogs", l.id)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <div className="mb-4"><Button guide="log-weight" onClick={() => setShowWeightForm(true)}>Log weight</Button></div>
            {showWeightForm && (
              <FormModal title={editingWeightId ? "Edit weight log" : "Log weight"} onClose={() => { setShowWeightForm(false); setEditingWeightId(null); wtReset(); }}>
              <form className="mc-form" onSubmit={addWeight}>
                <div className="mc-form-grid">
                  <Field label="Date" name="date" type="date" value={wtDraft.date} onChange={wtChange} required />
                  <Field label="Weight (kg)" name="weightKg" type="number" step="0.1" min="30" max="200" value={wtDraft.weightKg} onChange={wtChange} placeholder="e.g. 68.5" required />
                </div>
                <TextArea label="Notes" name="notes" value={wtDraft.notes} onChange={wtChange} placeholder="Optional" rows={2} />
                <label className="mc-field">
                  <span>Photo (optional)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => setWtDraft((d) => ({ ...d, photoUrl: typeof reader.result === "string" ? reader.result : "" }));
                      reader.readAsDataURL(file);
                    }}
                  />
                  {wtDraft.photoUrl && <img src={wtDraft.photoUrl} alt="Weight log preview" style={{ marginTop: 8, maxHeight: 140, borderRadius: 12, objectFit: "cover" }} />}
                </label>
              </form>
              <div className="mc-appt-modal-actions">
                <Button onClick={() => addWeight()}>{editingWeightId ? "Save changes" : "Save weight"}</Button>
                <Button variant="ghost" onClick={() => { setShowWeightForm(false); setEditingWeightId(null); wtReset(); }}>Cancel</Button>
              </div>
              </FormModal>
            )}
            {weights.length >= 2 && <LineChart points={weights.map((w) => ({ date: w.date, value: w.weightKg }))} label="Weight" unit="kg" />}
            {weights.length === 0 ? <EmptyState title="No weight logs" body="Record your weight to see trends." /> : (
              <ul className="mc-appointment-list">
                {weights.map((w) => (
                  <li key={w.id}>
                    <div className="mc-appointment-main"><b>{w.weightKg} kg</b><small>{formatDate(w.date)}{w.notes ? ` · ${w.notes}` : ""}</small>{w.photoUrl && <img src={w.photoUrl} alt="Weight log" style={{ marginTop: 8, maxHeight: 120, borderRadius: 10, objectFit: "cover" }} />}</div>
                    <div className="mc-appointment-actions">
                      <EditPill onClick={() => openEditWeight(w)} />
                      <ConfirmButton label="Delete" onConfirm={() => deleteLog("weightLogs", w.id)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
