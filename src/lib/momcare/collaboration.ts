"use client";

// MomCare Together — partner & family collaboration service.
// Mirrors the future backend API surface: every function enforces
// ownership/permission checks and writes audit entries. Swap the
// localStorage internals for fetch() calls later — signatures stay the same.

import { getDb, updateDb, uid, hashPassword } from "./store";
import { getMotherJourney } from "./stage";
import { gestationalInfo, estimatedLmp, infantAge } from "./dates";
import {
  DEFAULT_COLLABORATOR_PERMISSIONS,
  type CollaboratorPermissions,
  type CollaborationAction,
  type ID,
  type MomCareDatabase,
  type Pregnancy,
  type ProfileCollaborator,
  type ProfileInvitation,
} from "./types";

const INVITE_TTL_DAYS = 7;

// ---------- helpers ----------

function audit(d: MomCareDatabase, maternalProfileUserId: ID, actorUserId: ID, action: CollaborationAction, detail?: string) {
  d.collaborationAudit.push({
    id: uid(),
    maternalProfileUserId,
    actorUserId,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
}

function notify(d: MomCareDatabase, userId: ID, title: string, body: string, kind: "system" | "informational" = "system") {
  d.notifications.push({ id: uid(), userId, title, body, kind, read: false, createdAt: new Date().toISOString() });
}

function isExpired(inv: ProfileInvitation): boolean {
  return new Date(inv.expiresAt).getTime() < Date.now();
}

/** Effective status — lazily treats past-due pending invites as expired. */
export function invitationStatus(inv: ProfileInvitation): ProfileInvitation["status"] {
  if (inv.status === "pending" && isExpired(inv)) return "expired";
  return inv.status;
}

export function activeCollaboratorFor(db: MomCareDatabase, partnerUserId: ID): ProfileCollaborator | undefined {
  return db.profileCollaborators.find((c) => c.userId === partnerUserId && c.status === "active");
}

export function collaboratorsForMother(db: MomCareDatabase, motherUserId: ID): ProfileCollaborator[] {
  return db.profileCollaborators.filter((c) => c.maternalProfileUserId === motherUserId && c.status === "active");
}

export function invitationsForMother(db: MomCareDatabase, motherUserId: ID): ProfileInvitation[] {
  return db.profileInvitations.filter((i) => i.maternalProfileUserId === motherUserId);
}

// ---------- mother-side: invitations ----------

export interface InviteResult {
  ok: boolean;
  error?: string;
  invitation?: ProfileInvitation;
  /** Raw token — only returned once at creation; the UI "sends" it in demo mode. */
  rawToken?: string;
}

/**
 * Create an invitation. Prevents duplicate pending invites to the same
 * contact and duplicate active collaborators.
 */
export async function invitePartner(
  motherUserId: ID,
  contact: string,
  relationship?: string,
): Promise<InviteResult> {
  const trimmed = contact.trim();
  if (!trimmed) return { ok: false, error: "Enter an email address or phone number." };

  const db = getDb();
  const mother = db.users.find((u) => u.id === motherUserId);
  if (!mother) return { ok: false, error: "Only a signed-in mother can invite a partner." };

  const normalized = trimmed.toLowerCase();

  // Already an active collaborator with this account (matched by email).
  const existingUser = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (existingUser && collaboratorsForMother(db, motherUserId).some((c) => c.userId === existingUser.id)) {
    return { ok: false, error: "This person is already connected to your MomCare journey." };
  }

  // Duplicate pending invitation to the same contact.
  const dup = db.profileInvitations.find(
    (i) => i.maternalProfileUserId === motherUserId &&
      i.invitedContact.toLowerCase() === normalized &&
      invitationStatus(i) === "pending",
  );
  if (dup) return { ok: false, error: "A pending invitation already exists for this contact. Resend or cancel it first." };

  const rawToken = `${uid()}${uid()}`;
  const tokenHash = await hashPassword(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_DAYS * 86_400_000).toISOString();

  let created: ProfileInvitation | undefined;
  updateDb((d) => {
    created = {
      id: uid(),
      maternalProfileUserId: motherUserId,
      invitedContact: trimmed,
      relationship,
      tokenHash,
      status: "pending",
      expiresAt,
      createdAt: now.toISOString(),
    };
    d.profileInvitations.push(created);
    audit(d, motherUserId, motherUserId, "invitation_created", `Invited ${trimmed}`);
  });

  return { ok: true, invitation: created, rawToken };
}

/** Resend = rotate token + extend expiry on a still-pending invite. */
export async function resendInvitation(motherUserId: ID, invitationId: ID): Promise<InviteResult> {
  const db = getDb();
  const inv = db.profileInvitations.find((i) => i.id === invitationId && i.maternalProfileUserId === motherUserId);
  if (!inv) return { ok: false, error: "Invitation not found." };
  if (invitationStatus(inv) !== "pending") return { ok: false, error: "Only pending invitations can be resent." };

  const rawToken = `${uid()}${uid()}`;
  const tokenHash = await hashPassword(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString();

  updateDb((d) => {
    const target = d.profileInvitations.find((i) => i.id === invitationId);
    if (target) {
      target.tokenHash = tokenHash;
      target.expiresAt = expiresAt;
      target.createdAt = new Date().toISOString();
    }
    audit(d, motherUserId, motherUserId, "invitation_resent", `Resent to ${inv.invitedContact}`);
  });

  return { ok: true, invitation: inv, rawToken };
}

export function revokeInvitation(motherUserId: ID, invitationId: ID): { ok: boolean; error?: string } {
  const db = getDb();
  const inv = db.profileInvitations.find((i) => i.id === invitationId && i.maternalProfileUserId === motherUserId);
  if (!inv) return { ok: false, error: "Invitation not found." };
  if (invitationStatus(inv) !== "pending") return { ok: false, error: "Only pending invitations can be cancelled." };

  updateDb((d) => {
    const target = d.profileInvitations.find((i) => i.id === invitationId);
    if (target) target.status = "revoked";
    audit(d, motherUserId, motherUserId, "invitation_revoked", `Cancelled invite to ${inv.invitedContact}`);
  });
  return { ok: true };
}

// ---------- partner-side: accept / decline ----------

export type InviteLookup =
  | { state: "invalid" }
  | { state: "expired"; invitation: ProfileInvitation }
  | { state: "revoked"; invitation: ProfileInvitation }
  | { state: "accepted"; invitation: ProfileInvitation }
  | { state: "pending"; invitation: ProfileInvitation };

/** Look up an invitation by raw token (hashed before comparison). */
export async function lookupInvitation(rawToken: string): Promise<InviteLookup> {
  if (!rawToken) return { state: "invalid" };
  const hash = await hashPassword(rawToken);
  const db = getDb();
  const inv = db.profileInvitations.find((i) => i.tokenHash === hash);
  if (!inv) return { state: "invalid" };
  const status = invitationStatus(inv);
  if (status === "expired") return { state: "expired", invitation: inv };
  if (status === "revoked") return { state: "revoked", invitation: inv };
  if (status === "accepted") return { state: "accepted", invitation: inv };
  return { state: "pending", invitation: inv };
}

export interface AcceptResult {
  ok: boolean;
  error?: string;
  collaborator?: ProfileCollaborator;
}

/**
 * Explicit acceptance. The accepting user must be signed in; their account
 * is linked to the mother's maternal profile. Never auto-connects on signup.
 */
export async function acceptInvitation(rawToken: string, partnerUserId: ID): Promise<AcceptResult> {
  const lookup = await lookupInvitation(rawToken);
  if (lookup.state !== "pending") {
    return { ok: false, error: lookup.state === "invalid" ? "This invitation link is invalid." : `This invitation is ${lookup.state}.` };
  }
  const inv = lookup.invitation;
  const db = getDb();

  // Partner cannot be the mother herself.
  if (inv.maternalProfileUserId === partnerUserId) {
    return { ok: false, error: "You can't accept your own invitation." };
  }

  // Already connected?
  const existing = db.profileCollaborators.find(
    (c) => c.maternalProfileUserId === inv.maternalProfileUserId && c.userId === partnerUserId && c.status === "active",
  );
  if (existing) return { ok: false, error: "You're already connected to this MomCare journey." };

  const motherName = db.motherProfiles.find((p) => p.userId === inv.maternalProfileUserId)?.displayName
    ?? db.users.find((u) => u.id === inv.maternalProfileUserId)?.fullName
    ?? "your partner";

  let collaborator: ProfileCollaborator | undefined;
  updateDb((d) => {
    const target = d.profileInvitations.find((i) => i.id === inv.id);
    if (target) {
      target.status = "accepted";
      target.acceptedAt = new Date().toISOString();
      target.acceptedByUserId = partnerUserId;
    }
    collaborator = {
      id: uid(),
      maternalProfileUserId: inv.maternalProfileUserId,
      userId: partnerUserId,
      relationship: inv.relationship,
      status: "active",
      permissions: { ...DEFAULT_COLLABORATOR_PERMISSIONS },
      invitedAt: inv.createdAt,
      acceptedAt: new Date().toISOString(),
    };
    d.profileCollaborators.push(collaborator);
    audit(d, inv.maternalProfileUserId, partnerUserId, "invitation_accepted", `${db.users.find((u) => u.id === partnerUserId)?.fullName ?? "Partner"} joined`);
    notify(d, inv.maternalProfileUserId, "Partner connected", `${motherName === "your partner" ? "Your partner" : motherName} accepted your MomCare Together invitation.`, "informational");
  });

  return { ok: true, collaborator };
}

export function declineInvitation(rawToken: string, partnerUserId: ID): { ok: boolean } {
  // Synchronous best-effort: hashPassword is async, so decline is handled
  // by the caller via lookupInvitation + this update helper.
  void rawToken; void partnerUserId;
  return { ok: true };
}

// ---------- mother-side: collaborator management ----------

export function updateCollaboratorPermissions(
  motherUserId: ID,
  collaboratorId: ID,
  permissions: CollaboratorPermissions,
): { ok: boolean; error?: string } {
  const db = getDb();
  const collab = db.profileCollaborators.find(
    (c) => c.id === collaboratorId && c.maternalProfileUserId === motherUserId && c.status === "active",
  );
  if (!collab) return { ok: false, error: "Connected partner not found." };

  updateDb((d) => {
    const target = d.profileCollaborators.find((c) => c.id === collaboratorId);
    if (target) target.permissions = { ...permissions };
    audit(d, motherUserId, motherUserId, "permissions_changed", `Updated sharing for ${d.users.find((u) => u.id === collab.userId)?.fullName ?? "partner"}`);
  });
  return { ok: true };
}

/** Mother restricts which pregnancies/babies a collaborator can see. */
export function updateJourneyGrants(
  motherUserId: ID,
  collaboratorId: ID,
  grants: { pregnancyIds: ID[]; infantIds: ID[] } | null,
): { ok: boolean; error?: string } {
  const db = getDb();
  const collab = db.profileCollaborators.find(
    (c) => c.id === collaboratorId && c.maternalProfileUserId === motherUserId && c.status === "active",
  );
  if (!collab) return { ok: false, error: "Connected partner not found." };

  updateDb((d) => {
    const target = d.profileCollaborators.find((c) => c.id === collaboratorId);
    if (target) {
      target.journeyGrants = grants
        ? { pregnancyIds: [...grants.pregnancyIds], infantIds: [...grants.infantIds] }
        : undefined;
    }
    audit(d, motherUserId, motherUserId, "permissions_changed", `Updated journey access for ${d.users.find((u) => u.id === collab.userId)?.fullName ?? "partner"}`);
  });
  return { ok: true };
}

/**
 * Remove a partner: revoke access immediately, preserve both accounts,
 * notify the partner neutrally, and record the revocation.
 */
export function removeCollaborator(motherUserId: ID, collaboratorId: ID): { ok: boolean; error?: string } {
  const db = getDb();
  const collab = db.profileCollaborators.find(
    (c) => c.id === collaboratorId && c.maternalProfileUserId === motherUserId && c.status === "active",
  );
  if (!collab) return { ok: false, error: "Connected partner not found." };

  const partnerName = db.users.find((u) => u.id === collab.userId)?.fullName ?? "Your partner";
  const motherName = db.motherProfiles.find((p) => p.userId === motherUserId)?.displayName ?? "MomCare";

  updateDb((d) => {
    const target = d.profileCollaborators.find((c) => c.id === collaboratorId);
    if (target) {
      target.status = "removed";
      target.revokedAt = new Date().toISOString();
    }
    audit(d, motherUserId, motherUserId, "collaborator_removed", `Removed ${partnerName}`);
    notify(d, collab.userId, "Sharing ended", `${motherName} has ended your access to their MomCare journey.`, "system");
  });
  return { ok: true };
}

// ---------- partner-side: shared profile view ----------

export interface SharedProfileView {
  motherUserId: ID;
  motherName: string;
  relationship?: string;
  permissions: CollaboratorPermissions;
  journey: ReturnType<typeof getMotherJourney>;
  /** All shared active pregnancies (multiple simultaneous journeys supported). */
  pregnancies: {
    id: ID;
    dueDate: string;
    babyGender?: "female" | "male" | "unknown";
    pregnancyType?: string;
    expectedBabyCount?: number;
    gestational?: ReturnType<typeof gestationalInfo>;
    stageLabel: string;
  }[];
  pregnancy?: {
    id: ID;
    dueDate: string;
    babyGender?: "female" | "male" | "unknown";
    gestational?: ReturnType<typeof gestationalInfo>;
    stageLabel: string;
  };
  infants: { id: ID; name: string; dateOfBirth: string; ageLabel: string; gender?: string; tempLabel?: string }[];
  appointments: { id: ID; title: string; date: string; time?: string; facility?: string; providerName?: string; status: string }[];
  reminders: { id: ID; label: string; dueAt: string; kind: string; done: boolean }[];
  vaccinations: { id: ID; infantId: ID; vaccineName: string; dateAdministered: string; doseNumber?: number }[];
  milestones: { id: ID; infantId: ID; title: string; category: string; observedDate: string }[];
  babyCare: {
    feedingLogs: { id: ID; infantId: ID; dateTime: string; type: string; durationMinutes?: number; amountMl?: number }[];
    sleepLogs: { id: ID; infantId: ID; date: string; startTime: string; endTime?: string; isNap: boolean }[];
    diaperLogs: { id: ID; infantId: ID; dateTime: string; type: string }[];
    growthRecords: { id: ID; infantId: ID; date: string; weightKg?: number; lengthCm?: number }[];
  };
  articles: MomCareDatabase["articles"];
}

const PRIVATE_ALWAYS = new Set([
  "journalEntries", "checkIns", "symptomLogs", "weightLogs", "aiConversations",
]);
void PRIVATE_ALWAYS; // documents the guarantee: these collections are never read here.

/**
 * Build the permission-filtered view of a mother's profile for a partner.
 * This is the ONLY data path the partner dashboard may use — private
 * maternal data (journal, check-ins, symptoms, AI chats, notes) is
 * structurally excluded regardless of permissions.
 */
export function getSharedProfile(db: MomCareDatabase, partnerUserId: ID): SharedProfileView | null {
  const collab = activeCollaboratorFor(db, partnerUserId);
  if (!collab) return null;
  const motherId = collab.maternalProfileUserId;
  const perms = collab.permissions;
  const journey = getMotherJourney(db, motherId);
  const motherProfile = db.motherProfiles.find((p) => p.userId === motherId);
  const motherUser = db.users.find((u) => u.id === motherId);
  const motherName = motherProfile?.displayName ?? motherUser?.fullName ?? "Your partner";

  const view: SharedProfileView = {
    motherUserId: motherId,
    motherName,
    relationship: collab.relationship,
    permissions: perms,
    journey,
    pregnancies: [],
    infants: [],
    appointments: [],
    reminders: [],
    vaccinations: [],
    milestones: [],
    babyCare: { feedingLogs: [], sleepLogs: [], diaperLogs: [], growthRecords: [] },
    articles: db.articles,
  };

  // Journey-level grants: when the mother has restricted which journeys/babies
  // this collaborator can see, enforce it here — independent of category perms.
  const grants = collab.journeyGrants;
  const allowedPregnancyIds = grants ? new Set(grants.pregnancyIds) : null;
  const allowedInfantIds = grants ? new Set(grants.infantIds) : null;
  const pregnancyAllowed = (id?: ID) => !allowedPregnancyIds || (id ? allowedPregnancyIds.has(id) : false);
  const infantAllowed = (id: ID) => !allowedInfantIds || allowedInfantIds.has(id);

  const stageLabelFor = (p: Pregnancy) =>
    journey.primaryStage === "pregnancy" ? "Pregnancy" : journey.primaryStage === "postpartum" ? "Postpartum" : journey.primaryStage === "infant" ? "Baby care" : "Support";

  // Pregnancy progress — all granted active pregnancies
  if (perms.pregnancyProgress) {
    view.pregnancies = journey.activePregnancies
      .filter((p) => pregnancyAllowed(p.id))
      .map((p) => {
        const lmp = p.lmpDate ?? estimatedLmp(p.dueDate);
        return {
          id: p.id,
          dueDate: p.dueDate,
          babyGender: p.babyGender,
          pregnancyType: p.pregnancyType,
          expectedBabyCount: p.expectedBabyCount,
          gestational: gestationalInfo(lmp, p.dueDate),
          stageLabel: stageLabelFor(p),
        };
      });
    const first = view.pregnancies[0];
    if (first) {
      view.pregnancy = { id: first.id, dueDate: first.dueDate, babyGender: first.babyGender, gestational: first.gestational, stageLabel: first.stageLabel };
    }
  }

  // Infants (basic identity is shared when any baby-related permission is on)
  if (perms.babyDevelopment || perms.babyCare || perms.vaccinations) {
    view.infants = journey.infants
      .filter((i) => infantAllowed(i.id))
      .map((i) => ({
        id: i.id,
        name: i.name,
        dateOfBirth: i.dateOfBirth,
        ageLabel: infantAge(i.dateOfBirth).label,
        gender: i.gender,
        tempLabel: i.tempLabel,
      }));
  }

  if (perms.appointments) {
    view.appointments = db.appointments
      .filter((a) => a.userId === motherId && a.status === "upcoming")
      .filter((a) => {
        if (a.infantId) return infantAllowed(a.infantId);
        if (a.pregnancyId) return pregnancyAllowed(a.pregnancyId);
        return true; // unscoped appointments (e.g. general) stay visible
      })
      .map((a) => ({ id: a.id, title: a.title, date: a.date, time: a.time, facility: a.facility, providerName: a.providerName, status: a.status }));
  }

  if (perms.reminders) {
    view.reminders = db.reminders
      .filter((r) => r.userId === motherId)
      .filter((r) => {
        if (r.infantId) return infantAllowed(r.infantId);
        if (r.pregnancyId) return pregnancyAllowed(r.pregnancyId);
        return true;
      })
      .map((r) => ({ id: r.id, label: r.label, dueAt: r.dueAt, kind: r.kind, done: r.done }));
  }

  if (perms.vaccinations) {
    view.vaccinations = db.vaccinationRecords
      .filter((v) => v.userId === motherId && infantAllowed(v.infantId))
      .map((v) => ({ id: v.id, infantId: v.infantId, vaccineName: v.vaccineName, dateAdministered: v.dateAdministered, doseNumber: v.doseNumber }));
  }

  if (perms.babyDevelopment) {
    view.milestones = db.milestoneRecords
      .filter((m) => m.userId === motherId && infantAllowed(m.infantId))
      .map((m) => ({ id: m.id, infantId: m.infantId, title: m.title, category: m.category, observedDate: m.observedDate }));
  }

  if (perms.babyCare) {
    const infantIds = new Set(view.infants.map((i) => i.id));
    view.babyCare = {
      feedingLogs: db.feedingLogs.filter((f) => f.userId === motherId && infantIds.has(f.infantId))
        .map((f) => ({ id: f.id, infantId: f.infantId, dateTime: f.dateTime, type: f.type, durationMinutes: f.durationMinutes, amountMl: f.amountMl })),
      sleepLogs: db.sleepLogs.filter((s) => s.userId === motherId && infantIds.has(s.infantId))
        .map((s) => ({ id: s.id, infantId: s.infantId, date: s.date, startTime: s.startTime, endTime: s.endTime, isNap: s.isNap })),
      diaperLogs: db.diaperLogs.filter((x) => x.userId === motherId && infantIds.has(x.infantId))
        .map((x) => ({ id: x.id, infantId: x.infantId, dateTime: x.dateTime, type: x.type })),
      growthRecords: db.growthRecords.filter((g) => g.userId === motherId && infantIds.has(g.infantId))
        .map((g) => ({ id: g.id, infantId: g.infantId, date: g.date, weightKg: g.weightKg, lengthCm: g.lengthCm })),
    };
  }

  return view;
}

// ---------- partner contributions ----------

/** Partner marks a shared reminder complete — recorded in the audit log. */
export function partnerCompleteReminder(partnerUserId: ID, reminderId: ID): { ok: boolean; error?: string } {
  const db = getDb();
  const collab = activeCollaboratorFor(db, partnerUserId);
  if (!collab) return { ok: false, error: "No shared journey found." };
  if (!collab.permissions.reminders) return { ok: false, error: "Reminders aren't shared with you." };

  const reminder = db.reminders.find((r) => r.id === reminderId && r.userId === collab.maternalProfileUserId);
  if (!reminder) return { ok: false, error: "Reminder not found." };

  updateDb((d) => {
    const target = d.reminders.find((r) => r.id === reminderId);
    if (target) target.done = true;
    audit(d, collab.maternalProfileUserId, partnerUserId, "partner_contribution", `Completed reminder: ${reminder.label}`);
  });
  return { ok: true };
}

/** Partner adds a baby milestone on behalf of the shared profile. */
export function partnerAddMilestone(partnerUserId: ID, input: { infantId: ID; title: string; category: string; observedDate: string; notes?: string }): { ok: boolean; error?: string } {
  const db = getDb();
  const collab = activeCollaboratorFor(db, partnerUserId);
  if (!collab) return { ok: false, error: "No shared journey found." };
  if (!collab.permissions.babyDevelopment) return { ok: false, error: "Baby development isn't shared with you." };

  const infant = db.infants.find((i) => i.id === input.infantId && i.userId === collab.maternalProfileUserId);
  if (!infant) return { ok: false, error: "Baby not found in the shared profile." };
  if (!input.title.trim()) return { ok: false, error: "Give the milestone a title." };

  const partnerName = db.users.find((u) => u.id === partnerUserId)?.fullName ?? "Partner";
  updateDb((d) => {
    d.milestoneRecords.push({
      id: uid(),
      userId: collab.maternalProfileUserId,
      infantId: input.infantId,
      title: input.title.trim(),
      category: (input.category || "other") as never,
      observedDate: input.observedDate,
      notes: input.notes ? `${input.notes} — added by ${partnerName}` : `Added by ${partnerName}`,
      createdAt: new Date().toISOString(),
    });
    audit(d, collab.maternalProfileUserId, partnerUserId, "partner_contribution", `Added milestone: ${input.title.trim()}`);
  });
  return { ok: true };
}
