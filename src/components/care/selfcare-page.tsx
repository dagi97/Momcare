"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import { useUser, Panel, Button, EmptyState, Field, ConfirmButton, EditPill, useDraft, FormModal } from "./ui";

const DEFAULT_ITEMS = ["Rest when you can", "Drink water regularly", "Take a short walk", "Eat something nourishing", "Ask for help when needed", "Spend a few minutes on yourself"];

export default function SelfCarePage() {
  const { db, userId } = useUser();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ label: "" }, careSchemas.selfCare);
  const today = new Date().toISOString().slice(0, 10);

  if (!userId) return null;

  const items = db.selfCareItems.filter((s) => s.userId === userId);

  function saveItem(e?: React.FormEvent) {
    e?.preventDefault();
    if (editingId) {
      updateDb((d) => {
        const item = d.selfCareItems.find((s) => s.id === editingId);
        if (item) item.label = draft.label;
      });
    } else {
      updateDb((d) => {
        d.selfCareItems.push({ id: uid(), userId: userId!, label: draft.label, doneDates: [], createdAt: new Date().toISOString() });
      });
    }
    reset(); setEditingId(null); setShowAdd(false);
  }

  function startEdit(s: typeof items[0]) {
    setEditingId(s.id);
    setDraft({ label: s.label });
    setShowAdd(true);
  }

  function closeForm() {
    setShowAdd(false);
    setEditingId(null);
    reset();
  }

  function toggleItem(id: string) {
    updateDb((d) => {
      const item = d.selfCareItems.find((s) => s.id === id);
      if (!item) return;
      if (item.doneDates.includes(today)) item.doneDates = item.doneDates.filter((d) => d !== today);
      else item.doneDates.push(today);
    });
  }

  function deleteItem(id: string) {
    updateDb((d) => { d.selfCareItems = d.selfCareItems.filter((s) => s.id !== id); });
  }

  function addDefaults() {
    updateDb((d) => {
      DEFAULT_ITEMS.forEach((label) => {
        if (!d.selfCareItems.some((s) => s.userId === userId && s.label === label)) {
          d.selfCareItems.push({ id: uid(), userId: userId!, label, doneDates: [], createdAt: new Date().toISOString() });
        }
      });
    });
  }

  return (
    <div className="mc-page">
      <Panel title="Self-care checklist" action={<div className="mc-tab-actions"><Button guide="suggestions" variant="secondary" onClick={addDefaults}>Add suggestions</Button><Button guide="add-item" onClick={() => setShowAdd(true)}>Add item</Button></div>}>
        <p className="mc-page-intro">Personal self-care activities — not a clinical assessment. Mark what you do each day.</p>

        {showAdd && (
          <FormModal title={editingId ? "Edit self-care item" : "Add self-care item"} onClose={closeForm}>
          <form className="mc-form" onSubmit={submit(saveItem)}>
        <FormErrors errors={errors} />
            <Field label="Activity" name="label" value={draft.label} onChange={onChange} placeholder="e.g. Take a relaxing bath" required />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveItem)()}>{editingId ? "Save changes" : "Add"}</Button>
            <Button variant="ghost" onClick={closeForm}>Cancel</Button>
          </div>
          </FormModal>
        )}

        {items.length === 0 ? <EmptyState title="No items yet" body="Add self-care activities or use the suggestions." /> : (
          <ul className="mc-checklist" data-guide="checklist">
            {items.map((s) => {
              const done = s.doneDates.includes(today);
              return (
                <li key={s.id} className={done ? "is-done" : ""}>
                  <button type="button" className="mc-check-btn" onClick={() => toggleItem(s.id)} aria-label={done ? "Mark incomplete" : "Mark complete"}>
                    <span className="mc-check" />
                  </button>
                  <span className="mc-check-label">{s.label}</span>
                  <EditPill onClick={() => startEdit(s)} />
                  <ConfirmButton label="Remove" onConfirm={() => deleteItem(s.id)} />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
