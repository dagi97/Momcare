"use client";

// MomCare Together — mother's Partner & Family management panel.
// Lives inside Settings. Invite, track status, manage permissions, remove.

import { useState } from "react";
import { useMomCareDb, useSessionUserId } from "@/lib/momcare/store";
import {
  invitePartner,
  resendInvitation,
  revokeInvitation,
  updateCollaboratorPermissions,
  updateJourneyGrants,
  removeCollaborator,
  invitationsForMother,
  collaboratorsForMother,
  invitationStatus,
} from "@/lib/momcare/collaboration";
import { formatDate } from "@/lib/momcare/dates";
import type { CollaboratorPermissions, ProfileCollaborator, ProfileInvitation } from "@/lib/momcare/types";
import { Button, Notice, ConfirmButton, Field, useUser } from "./ui";

const PERMISSION_LABELS: { key: keyof CollaboratorPermissions; label: string; hint: string }[] = [
  { key: "pregnancyProgress", label: "Pregnancy progress", hint: "Stage, week, due date and milestones" },
  { key: "appointments", label: "Appointments", hint: "Upcoming maternal appointments" },
  { key: "babyDevelopment", label: "Baby development", hint: "Weekly development info and milestones" },
  { key: "vaccinations", label: "Vaccinations", hint: "Vaccine schedules and records" },
  { key: "reminders", label: "Shared reminders", hint: "Reminders you choose to share" },
  { key: "babyCare", label: "Baby care details", hint: "Feeding, sleep, diaper and growth logs" },
];

const PRIVATE_NOTE = "Private mood tracking, journal entries, AI conversations and personal assessments are never shared.";

function StatusPill({ status }: { status: string }) {
  const cls = status === "accepted" || status === "active" ? "mc-pill mc-pill-ok"
    : status === "pending" ? "mc-pill mc-pill-warn"
    : "mc-pill mc-pill-danger";
  return <span className={cls}>{status}</span>;
}

function InviteRow({ inv, motherId, onChanged }: { inv: ProfileInvitation; motherId: string; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [resentLink, setResentLink] = useState("");
  const status = invitationStatus(inv);

  async function resend() {
    setBusy(true);
    const res = await resendInvitation(motherId, inv.id);
    setBusy(false);
    if (res.ok && res.rawToken) {
      setResentLink(`${window.location.origin}/invite/${res.rawToken}`);
      onChanged();
    }
  }

  function cancel() {
    revokeInvitation(motherId, inv.id);
    onChanged();
  }

  return (
    <div className="mc-invite-row">
      <div className="mc-invite-main">
        <b>{inv.invitedContact}</b>
        <small>
          {inv.relationship ? `${inv.relationship} · ` : ""}
          invited {formatDate(inv.createdAt.slice(0, 10))}
          {status === "pending" && ` · expires ${formatDate(inv.expiresAt.slice(0, 10))}`}
        </small>
      </div>
      <StatusPill status={status} />
      {status === "pending" && (
        <div className="mc-invite-actions">
          <Button variant="secondary" disabled={busy} onClick={resend}>{busy ? "Sending…" : "Resend"}</Button>
          <ConfirmButton label="Cancel" confirmLabel="Cancel invite?" onConfirm={cancel} />
        </div>
      )}
      {resentLink && <small className="mc-invite-link">Demo link: <code>{resentLink}</code></small>}
    </div>
  );
}

function CollaboratorCard({ collab, motherId, onChanged }: { collab: ProfileCollaborator; motherId: string; onChanged: () => void }) {
  const db = useMomCareDb();
  const { journey } = useUser();
  const partner = db.users.find((u) => u.id === collab.userId);
  const [perms, setPerms] = useState<CollaboratorPermissions>({ ...collab.permissions });
  const [grants, setGrants] = useState<{ pregnancyIds: string[]; infantIds: string[] }>(
    () => collab.journeyGrants ?? { pregnancyIds: [], infantIds: [] }
  );
  const [grantsRestricted, setGrantsRestricted] = useState(Boolean(collab.journeyGrants));
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");

  const pregnancies = journey?.activePregnancies ?? [];
  const infants = journey?.infants ?? [];

  function toggle(key: keyof CollaboratorPermissions) {
    setPerms((p) => ({ ...p, [key]: !p[key] }));
    setDirty(true);
  }

  function save() {
    const res = updateCollaboratorPermissions(motherId, collab.id, perms);
    if (res.ok) {
      setDirty(false);
      setNotice("Sharing preferences saved.");
      onChanged();
    } else {
      setNotice(res.error ?? "Could not save.");
    }
  }

  function toggleGrant(kind: "pregnancyIds" | "infantIds", id: string) {
    setGrants((g) => {
      const list = g[kind];
      return { ...g, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });
    setDirty(true);
  }

  function saveGrants() {
    const res = updateJourneyGrants(motherId, collab.id, grantsRestricted ? grants : null);
    if (res.ok) {
      setDirty(false);
      setNotice("Journey access updated.");
      onChanged();
    } else {
      setNotice(res.error ?? "Could not save.");
    }
  }

  return (
    <div className="mc-collab-card">
      <div className="mc-collab-head">
        <div>
          <b>{partner?.fullName ?? "Partner"}</b>
          <small>{partner?.email}{collab.relationship ? ` · ${collab.relationship}` : ""} · connected {formatDate(collab.acceptedAt.slice(0, 10))}</small>
        </div>
        <StatusPill status="active" />
      </div>
      <div className="mc-perm-grid">
        {PERMISSION_LABELS.map((p) => (
          <label key={p.key} className="mc-toggle-row mc-perm-row">
            <input type="checkbox" checked={perms[p.key]} onChange={() => toggle(p.key)} />
            <span>
              <b>{p.label}</b>
              <small>{p.hint}</small>
            </span>
          </label>
        ))}
      </div>
      <p className="mc-perm-note">{PRIVATE_NOTE}</p>

      {(pregnancies.length > 0 || infants.length > 0) && (
        <div className="mc-journey-grants">
          <label className="mc-toggle-row">
            <input
              type="checkbox"
              checked={grantsRestricted}
              onChange={(e) => {
                setGrantsRestricted(e.currentTarget.checked);
                setDirty(true);
              }}
            />
            <span><b>Limit which journeys they can see</b><small>Off = they see every journey allowed by the categories above</small></span>
          </label>
          {grantsRestricted && (
            <div className="mc-grant-lists">
              {pregnancies.length > 0 && (
                <div>
                  <p className="mc-grant-label">Pregnancies</p>
                  {pregnancies.map((p, i) => (
                    <label key={p.id} className="mc-toggle-row">
                      <input type="checkbox" checked={grants.pregnancyIds.includes(p.id)} onChange={() => toggleGrant("pregnancyIds", p.id)} />
                      <span>Pregnancy {i + 1} · due {formatDate(p.dueDate)}</span>
                    </label>
                  ))}
                </div>
              )}
              {infants.length > 0 && (
                <div>
                  <p className="mc-grant-label">Babies</p>
                  {infants.map((i) => (
                    <label key={i.id} className="mc-toggle-row">
                      <input type="checkbox" checked={grants.infantIds.includes(i.id)} onChange={() => toggleGrant("infantIds", i.id)} />
                      <span>{i.name}{i.tempLabel ? ` (${i.tempLabel})` : ""}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mc-form-actions">
        {dirty && <Button onClick={() => { save(); saveGrants(); }}>Save sharing preferences</Button>}
        <ConfirmButton label="Remove partner" confirmLabel="Remove access?" onConfirm={() => { removeCollaborator(motherId, collab.id); onChanged(); }} />
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}
    </div>
  );
}

export default function PartnerFamilyPanel() {
  const db = useMomCareDb();
  const userId = useSessionUserId();
  const [contact, setContact] = useState("");
  const [relationship, setRelationship] = useState("partner");
  const [notice, setNotice] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);

  if (!userId) return null;
  const motherId = userId;

  const invitations = invitationsForMother(db, motherId);
  const collaborators = collaboratorsForMother(db, motherId);

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    setInviteLink("");
    const res = await invitePartner(motherId, contact, relationship);
    setBusy(false);
    if (res.ok) {
      setContact("");
      setNotice(`Invitation created for ${contact}. Share the link below — it expires in 7 days.`);
      if (res.rawToken) setInviteLink(`${window.location.origin}/invite/${res.rawToken}`);
      refresh();
    } else {
      setNotice(res.error ?? "Could not create the invitation.");
    }
  }

  return (
    <div className="mc-settings-section mc-together">
      <h3>MomCare Together</h3>
      <p className="mc-page-intro">
        Pregnancy is a journey you can choose to share. Invite someone you trust to be part of your MomCare journey — they get their own account and see only what you allow.
      </p>

      <form className="mc-invite-form" onSubmit={sendInvite}>
        <Field label="Partner's email or phone" name="contact" value={contact} onChange={(e) => setContact(e.currentTarget.value)} placeholder="name@example.com or +251…" required />
        <Field
          label="Relationship"
          name="relationship"
          value={relationship}
          onChange={(e) => setRelationship(e.currentTarget.value)}
          options={[
            { value: "partner", label: "Partner / spouse" },
            { value: "family", label: "Family member" },
            { value: "friend", label: "Trusted friend" },
            { value: "other", label: "Other" },
          ]}
        />
        <div className="mc-form-actions">
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Invite partner"}</Button>
        </div>
      </form>

      {notice && <Notice tone={inviteLink ? "success" : "info"}>{notice}</Notice>}
      {inviteLink && (
        <p className="mc-invite-link">
          Demo invitation link (no email service connected): <code>{inviteLink}</code>
        </p>
      )}

      {invitations.length > 0 && (
        <div className="mc-invite-list">
          <h4>Invitations</h4>
          {invitations.map((inv) => <InviteRow key={inv.id} inv={inv} motherId={userId} onChanged={refresh} />)}
        </div>
      )}

      {collaborators.length > 0 && (
        <div className="mc-collab-list">
          <h4>Connected partners</h4>
          {collaborators.map((c) => <CollaboratorCard key={c.id} collab={c} motherId={motherId} onChanged={refresh} />)}
        </div>
      )}

      {invitations.length === 0 && collaborators.length === 0 && (
        <p className="mc-page-intro">No one is connected yet. When a partner accepts your invitation, they'll appear here.</p>
      )}
    </div>
  );
}
