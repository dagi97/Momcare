"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { formatDate, formatDateTime, useUser, Panel, TextArea, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

const EMOTIONS = ["Calm", "Happy", "Tired", "Anxious", "Sad", "Overwhelmed", "Grateful", "Numb", "Hopeful", "Angry"];
const ENERGY_LEVELS = [
  { value: "1", label: "Very low" },
  { value: "2", label: "Low" },
  { value: "3", label: "Okay" },
  { value: "4", label: "Good" },
  { value: "5", label: "Great" },
];

export default function JournalPage() {
  const { db, userId } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ date: new Date().toISOString().slice(0, 10), content: "", emotionTags: "", energyLevel: "", sleepNotes: "" }, careSchemas.journal);
  const selectedEmotions = draft.emotionTags ? draft.emotionTags.split(",") : [];
  function setSelectedEmotions(next: string[] | ((previous: string[]) => string[])) {
    const values = typeof next === "function" ? next(selectedEmotions) : next;
    setDraft({ emotionTags: values.join(",") });
  }
  const vn = useVoiceNotes();

  if (!userId) return null;

  const entries = db.journalEntries.filter((j) => j.userId === userId).sort((a, b) => b.date.localeCompare(a.date));

  function saveEntry(e?: React.FormEvent) {
    e?.preventDefault();
    const now = new Date().toISOString();
    if (editingId) {
      updateDb((d) => {
        const j = d.journalEntries.find((x) => x.id === editingId);
        if (j) { j.content = draft.content; j.emotionTags = selectedEmotions; j.energyLevel = draft.energyLevel ? parseInt(draft.energyLevel) as 1|2|3|4|5 : undefined; j.sleepNotes = draft.sleepNotes || undefined; j.voiceNotes = vn.get(); j.date = draft.date; j.updatedAt = now; }
      });
      setEditingId(null);
    } else {
      updateDb((d) => {
        d.journalEntries.push({ id: uid(), userId: userId!, date: draft.date, content: draft.content, emotionTags: selectedEmotions, energyLevel: draft.energyLevel ? parseInt(draft.energyLevel) as 1|2|3|4|5 : undefined, sleepNotes: draft.sleepNotes || undefined, voiceNotes: vn.get(), createdAt: now, updatedAt: now });
      });
    }
    reset(); setSelectedEmotions([]); vn.clear(); setShowForm(false);
  }

  function startEdit(j: typeof entries[0]) {
    setEditingId(j.id);
    setDraft({ date: j.date, content: j.content, emotionTags: j.emotionTags.join(","), energyLevel: j.energyLevel?.toString() ?? "", sleepNotes: j.sleepNotes ?? "" });
    setSelectedEmotions(j.emotionTags);
    vn.set(j.voiceNotes);
    setShowForm(true);
  }

  function deleteEntry(id: string) {
    updateDb((d) => { d.journalEntries = d.journalEntries.filter((j) => j.id !== id); });
  }

  return (
    <div className="mc-page">
      <Panel title="Wellbeing journal" action={<Button guide="new-entry" onClick={() => { setEditingId(null); reset(); setSelectedEmotions([]); vn.clear(); setShowForm(true); }}>New entry</Button>}>
        <p className="mc-page-intro">A private space for your thoughts. This journal is not scored or assessed — it's just for you.</p>

        {showForm && (
          <FormModal title={editingId ? "Edit entry" : "New entry"} onClose={() => { setShowForm(false); setEditingId(null); reset(); setSelectedEmotions([]); vn.clear(); }}>
          <form className="mc-form" onSubmit={submit(saveEntry)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Date" name="date" type="date" value={draft.date} onChange={onChange} required />
              <Field label="Energy level" name="energyLevel" value={draft.energyLevel} onChange={onChange} options={[{ value: "", label: "Select…" }, ...ENERGY_LEVELS]} />
            </div>
            <div className="mc-field">
              <span>How are you feeling? (optional)</span>
              <div className="mc-emotion-grid">
                {EMOTIONS.map((e) => (
                  <label key={e} className={`mc-emotion-chip ${selectedEmotions.includes(e) ? "is-selected" : ""}`}>
                    <input type="checkbox" checked={selectedEmotions.includes(e)} onChange={(ev) => setSelectedEmotions((prev) => ev.target.checked ? [...prev, e] : prev.filter((x) => x !== e))} />
                    {e}
                  </label>
                ))}
              </div>
            </div>
            <TextArea label="Your thoughts" name="content" value={draft.content} onChange={onChange} placeholder="Write freely — no one else will see this." rows={5} onVoiceNote={vn.onVoiceNote} />
            <TextArea label="Sleep notes (optional)" name="sleepNotes" value={draft.sleepNotes} onChange={onChange} placeholder="How did you sleep?" rows={2} onVoiceNote={vn.onVoiceNote} />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveEntry)()}>{editingId ? "Update entry" : "Save entry"}</Button>
            <Button variant="ghost" onClick={() => { setShowForm(false); setEditingId(null); reset(); setSelectedEmotions([]); vn.clear(); }}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {entries.length === 0 ? <EmptyState title="No entries yet" body="Your first entry is a good place to start." /> : (
          <ul className="mc-appointment-list">
            {entries.map((j) => (
              <li key={j.id}>
                <div className="mc-appointment-main">
                  <div className="mc-journal-head">
                    <b>{formatDate(j.date)}</b>
                    {j.energyLevel && <span className="mc-energy">Energy: {j.energyLevel}/5</span>}
                    {j.emotionTags.length > 0 && <span className="mc-emotions">{j.emotionTags.join(" · ")}</span>}
                  </div>
                  <p>{j.content}</p>
                  <VoiceNoteList notes={j.voiceNotes} labels={{ content: "Thoughts", sleepNotes: "Sleep" }} />
                  {j.sleepNotes && <small className="mc-sleep-note">Sleep: {j.sleepNotes}</small>}
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(j)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteEntry(j.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
