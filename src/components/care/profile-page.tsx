"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import { updateDb } from "@/lib/momcare/store";
import { formatDate, useUser, Panel, Field, Button, EmptyState, EditPill, useDraft, FormModal } from "./ui";

export default function ProfilePage() {
  const { db, userId, journey } = useUser();
  const [editing, setEditing] = useState(false);
  const user = db.users.find((u) => u.id === userId);
  const profile = db.motherProfiles.find((p) => p.userId === userId);
  const { draft, onChange, setDraft, reset , submit, errors } = useDraft({ fullName: user?.fullName ?? "", email: user?.email ?? "" }, careSchemas.profile);

  if (!userId || !user) return null;

  const pregnancies = db.pregnancies.filter((p) => p.userId === userId);
  const outcomes = db.outcomes.filter((o) => o.userId === userId);
  const infants = db.infants.filter((i) => i.userId === userId);

  function saveProfile(e?: React.FormEvent) {
    e?.preventDefault();
    updateDb((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (u) { u.fullName = draft.fullName; u.email = draft.email; }
      const p = d.motherProfiles.find((x) => x.userId === userId);
      if (p) p.displayName = draft.fullName;
    });
    setEditing(false);
  }

  return (
    <div className="mc-page">
      <Panel title="My profile" action={<EditPill onClick={() => { reset(); setDraft({ fullName: user.fullName, email: user.email }); setEditing(true); }} />}>
        <div className="mc-profile-info">
          <div className="mc-profile-row"><span>Name</span><b>{user.fullName}</b></div>
          <div className="mc-profile-row"><span>Email</span><b>{user.email}</b></div>
          <div className="mc-profile-row"><span>Member since</span><b>{formatDate(user.createdAt.slice(0, 10))}</b></div>
          {profile && <div className="mc-profile-row"><span>Situation</span><b>{profile.situation}</b></div>}
        </div>
      </Panel>

      {editing && (
        <FormModal title="Edit profile" onClose={() => setEditing(false)}>
          <form className="mc-form" onSubmit={submit(saveProfile)}>
        <FormErrors errors={errors} />
            <Field label="Full name" name="fullName" value={draft.fullName} onChange={onChange} required />
            <Field label="Email" name="email" type="email" value={draft.email} onChange={onChange} required />
          </form>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => void submit(saveProfile)()}>Save</Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </FormModal>
      )}

      <div className="mc-grid-2">
        <Panel title="Pregnancy history">
          {pregnancies.length === 0 ? <EmptyState title="No pregnancies" body="Your pregnancy records will appear here." /> : (
            <ul className="mc-appointment-list">
              {pregnancies.map((p) => {
                const outcome = outcomes.find((o) => o.pregnancyId === p.id);
                return (
                  <li key={p.id}>
                    <div className="mc-appointment-main">
                      <b>{p.status === "active" ? "Current" : outcome?.type.replace("_", " ") ?? "Ended"}</b>
                      <small>Due {formatDate(p.dueDate)}{outcome?.deliveryDate ? ` · Delivered ${formatDate(outcome.deliveryDate)}` : ""}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Baby profiles">
          {infants.length === 0 ? <EmptyState title="No babies" body="Baby profiles will appear here." /> : (
            <ul className="mc-appointment-list">
              {infants.map((i) => (
                <li key={i.id}><div className="mc-appointment-main"><b>{i.name}</b><small>Born {formatDate(i.dateOfBirth)}</small></div></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
