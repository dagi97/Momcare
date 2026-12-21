"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useRef, useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import type { MilestoneMedia } from "@/lib/momcare/types";
import { formatDate, useUser, Panel, Field, Button, EmptyState, ConfirmButton, EditPill, useDraft, FormModal, useSelectedInfant, BabySwitcher } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

const CATEGORIES = [
  { value: "motor", label: "Motor" },
  { value: "language", label: "Language" },
  { value: "social", label: "Social" },
  { value: "cognitive", label: "Cognitive" },
  { value: "other", label: "Other" },
];

const MILESTONE_EXAMPLES = [
  { title: "First smile", category: "social", ageMonths: 2 },
  { title: "Holds head up", category: "motor", ageMonths: 3 },
  { title: "Rolls over", category: "motor", ageMonths: 4 },
  { title: "Sits without support", category: "motor", ageMonths: 6 },
  { title: "Babbles", category: "language", ageMonths: 6 },
  { title: "Crawls", category: "motor", ageMonths: 8 },
  { title: "Pulls to stand", category: "motor", ageMonths: 9 },
  { title: "First words", category: "language", ageMonths: 12 },
  { title: "Walks independently", category: "motor", ageMonths: 12 },
  { title: "Two-word phrases", category: "language", ageMonths: 18 },
  { title: "Runs", category: "motor", ageMonths: 18 },
  { title: "Follows simple instructions", category: "cognitive", ageMonths: 18 },
];

export default function MilestonesPage() {
  const { db, userId, journey } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [media, setMedia] = useState<MilestoneMedia[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ title: "", category: "motor", observedDate: new Date().toISOString().slice(0, 10), notes: "" }, careSchemas.milestone);
  const vn = useVoiceNotes();
  const { infant: baby, selectedId, select } = useSelectedInfant(journey?.infants ?? []);

  if (!userId || !journey || journey.infants.length === 0 || !baby) return <EmptyState title="No baby" body="Add a baby profile first." />;
  const records = db.milestoneRecords.filter((m) => m.userId === userId && m.infantId === baby.id).sort((a, b) => b.observedDate.localeCompare(a.observedDate));

  function addFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const type: MilestoneMedia["type"] = file.type.startsWith("video/") ? "video" : "image";
      const reader = new FileReader();
      reader.onload = () => {
        const url = typeof reader.result === "string" ? reader.result : null;
        if (url) setMedia((m) => [...m, { url, type }]);
      };
      reader.readAsDataURL(file);
    });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setMedia([]);
    vn.clear();
    if (fileInputRef.current) fileInputRef.current.value = "";
    reset();
  }

  function saveRecord(e?: React.FormEvent) {
    e?.preventDefault();
    const values = {
      title: draft.title,
      category: draft.category as "motor" | "language" | "social" | "cognitive" | "other",
      observedDate: draft.observedDate,
      notes: draft.notes || undefined,
      voiceNotes: vn.get(),
      media: media.length ? media : undefined,
    };
    if (editingId) {
      updateDb((d) => {
        const m = d.milestoneRecords.find((x) => x.id === editingId);
        if (m) Object.assign(m, values);
      });
    } else {
      updateDb((d) => {
        d.milestoneRecords.push({ id: uid(), userId: userId!, infantId: baby.id, ...values, createdAt: new Date().toISOString() });
      });
    }
    closeForm();
  }

  function startEdit(m: typeof records[0]) {
    setEditingId(m.id);
    setDraft({ title: m.title, category: m.category, observedDate: m.observedDate, notes: m.notes ?? "" });
    setMedia(m.media ?? []);
    vn.set(m.voiceNotes);
    setShowForm(true);
  }

  function deleteRecord(id: string) {
    updateDb((d) => { d.milestoneRecords = d.milestoneRecords.filter((m) => m.id !== id); });
  }

  function addExample(example: typeof MILESTONE_EXAMPLES[0]) {
    updateDb((d) => {
      d.milestoneRecords.push({
        id: uid(), userId: userId!, infantId: baby.id, title: example.title,
        category: example.category as "motor" | "language" | "social" | "cognitive" | "other",
        observedDate: new Date().toISOString().slice(0, 10), notes: `Typical around ${example.ageMonths} months`, createdAt: new Date().toISOString(),
      });
    });
  }

  return (
    <div className="mc-page">
      <BabySwitcher infants={journey.infants} selectedId={selectedId} onSelect={select} />
      <Panel title={`Milestones — ${baby.name}`} action={<Button guide="add-milestone" onClick={() => setShowForm(true)}>Add milestone</Button>}>
        <p className="mc-page-intro">Track developmental milestones. These are observations, not assessments — children develop at different rates.</p>

        {showForm && (
          <FormModal title={editingId ? "Edit milestone" : "Add milestone"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveRecord)}>
        <FormErrors errors={errors} />
            <div className="mc-form-grid">
              <Field label="Milestone" name="title" value={draft.title} onChange={onChange} placeholder="e.g. First smile" required />
              <Field label="Category" name="category" value={draft.category} onChange={onChange} options={CATEGORIES} />
              <Field label="Date observed" name="observedDate" type="date" value={draft.observedDate} onChange={onChange} required />
            </div>
            <Field label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Optional" onVoiceNote={vn.onVoiceNote} />
            <div className="mc-field">
              <span>Photos & videos</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="mc-file-input"
                onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
              />
              {media.length > 0 && (
                <div className="mc-media-preview">
                  {media.map((m, i) => (
                    <div key={i} className="mc-media-thumb">
                      {m.type === "video"
                        ? <video src={m.url} muted playsInline />
                        : <img src={m.url} alt={`Milestone media ${i + 1}`} />}
                      <button type="button" onClick={() => setMedia((prev) => prev.filter((_, j) => j !== i))} aria-label="Remove">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveRecord)()}>{editingId ? "Save changes" : "Save"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        <div className="mc-milestone-examples" data-guide="examples">
          <h3>Common milestones</h3>
          <div className="mc-milestone-grid">
            {MILESTONE_EXAMPLES.map((m) => (
              <button key={m.title} type="button" className="mc-milestone-chip" onClick={() => addExample(m)}>
                {m.title} <small>~{m.ageMonths}mo</small>
              </button>
            ))}
          </div>
        </div>

        {records.length === 0 ? <EmptyState title="No milestones yet" body="Add observations as your baby develops." /> : (
          <ul className="mc-appointment-list">
            {records.map((m) => (
              <li key={m.id}>
                <div className="mc-appointment-main">
                  <b>{m.title}</b>
                  <small>{formatDate(m.observedDate)} · {m.category}{m.notes ? ` · ${m.notes}` : ""}</small>
                  <VoiceNoteList notes={m.voiceNotes} />
                  {m.media && m.media.length > 0 && (
                    <div className="mc-media-grid">
                      {m.media.map((med, i) =>
                        med.type === "video" ? (
                          <video key={i} src={med.url} controls playsInline preload="metadata" />
                        ) : (
                          <img key={i} src={med.url} alt={`${m.title} media ${i + 1}`} />
                        )
                      )}
                    </div>
                  )}
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => startEdit(m)} />
                  <ConfirmButton label="Delete" onConfirm={() => deleteRecord(m.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
