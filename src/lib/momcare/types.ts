// MomCare mother-side domain model.
// Mirrors the entities required by the project specification (§16).
// Persistence is client-side for now (see store.ts); swap for API calls later.

export type ID = string;

/** A recorded voice note a mother captured for a field/entry. */
export interface VoiceNote {
  url: string;          // data: URL (demo) or remote URL (backend)
  mimeType: string;
  durationSec: number;
}

/** Voice notes keyed by the form field name they were dictated into. */
export type VoiceNotes = Record<string, VoiceNote>;

export type PregnancyOutcomeType = "live_birth" | "stillbirth" | "miscarriage" | "other_loss";

export type JourneySituation = "pregnant" | "delivered" | "loss";

export interface User {
  id: ID;
  fullName: string;
  email: string;
  // NOTE: passwords are hashed before storage; never stored in plain text.
  passwordHash: string;
  createdAt: string;
  consent: ConsentRecord[];
  notificationPrefs: NotificationPrefs;
  privacyPrefs: PrivacyPrefs;
}

export interface ConsentRecord {
  id: ID;
  userId: ID;
  scope: "terms" | "privacy" | "health_data" | "ai_companion" | "research_optional";
  granted: boolean;
  grantedAt: string;
  version: string;
  note?: string;
}

export interface NotificationPrefs {
  appointments: boolean;
  wellbeingCheckIns: boolean;
  infantReminders: boolean;
  vaccinationReminders: boolean;
  informational: boolean;
}

export interface PrivacyPrefs {
  shareAnonymousUsage: boolean;
  aiMayUseJournal: boolean; // default false — journal is never sent to AI
}

export type PregnancyType = "singleton" | "twins" | "triplets" | "quadruplets" | "quintuplets" | "higher_order" | "unknown";

export interface Pregnancy {
  id: ID;
  userId: ID;
  lmpDate?: string;          // last menstrual period
  dueDate: string;           // estimated due date
  startDate?: string;        // pregnancy start / confirmation date
  babyGender?: "female" | "male" | "unknown"; // drives the dynamic theme
  pregnancyType?: PregnancyType;   // expected number of babies, if known
  expectedBabyCount?: number;      // 1-6+, may change as info arrives
  status: "active" | "ended";
  outcomeId?: ID;
  createdAt: string;
  notes?: string;
}

export type BirthType = "singleton" | "multiple" | "premature" | "full_term";

export interface PregnancyOutcome {
  id: ID;
  pregnancyId: ID;
  userId: ID;
  type: PregnancyOutcomeType;
  birthType?: BirthType;      // for live births / stillbirths
  deliveryDate?: string;     // for live birth / stillbirth
  lossDate?: string;         // for miscarriage / other loss
  infantIds: ID[];           // populated only for live birth — supports multiples
  recordedAt: string;
  notes?: string;
}

export interface PostpartumProfile {
  id: ID;
  userId: ID;
  pregnancyId: ID;
  outcomeId: ID;
  deliveryDate?: string;
  pathway: "live_birth" | "stillbirth" | "loss";
  createdAt: string;
}

export interface Infant {
  id: ID;
  userId: ID;
  pregnancyId: ID;
  outcomeId: ID;
  name: string;
  dateOfBirth: string;
  gender?: string;
  photoUrl?: string;
  // Multiple-birth support
  tempLabel?: string;              // e.g. "Twin 1", "Baby A" — until named
  birthOrder?: number;             // 1-based order within the birth
  birthWeightKg?: number;
  birthLengthCm?: number;
  gestationalAgeAtBirthWeeks?: number;
  notes?: string;
  createdAt: string;
}

export interface Appointment {
  id: ID;
  userId: ID;
  pregnancyId?: ID;
  infantId?: ID;
  title: string;
  date: string;              // ISO date
  time?: string;
  facility?: string;
  providerName?: string;
  notes?: string;
  voiceNotes?: VoiceNotes;
  status: "upcoming" | "completed" | "cancelled";
  reminderMinutes?: number;
  createdAt: string;
}

export interface SymptomLog {
  id: ID;
  userId: ID;
  pregnancyId: ID;
  date: string;
  symptoms: string[];
  severity?: "mild" | "moderate" | "severe";
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface WeightLog {
  id: ID;
  userId: ID;
  pregnancyId: ID;
  date: string;
  weightKg: number;
  notes?: string;
  voiceNotes?: VoiceNotes;
  photoUrl?: string;
  createdAt: string;
}

export interface WellbeingJournalEntry {
  id: ID;
  userId: ID;
  date: string;
  content: string;
  emotionTags: string[];
  energyLevel?: 1 | 2 | 3 | 4 | 5; // self-reported, never scored
  sleepNotes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
  updatedAt: string;
}

export interface WellbeingCheckIn {
  id: ID;
  userId: ID;
  enabled: boolean;
  frequency: "daily" | "every_few_days" | "weekly";
  preferredTime?: string;
  lastCompletedAt?: string;
  createdAt: string;
}

export interface SelfCareItem {
  id: ID;
  userId: ID;
  label: string;
  doneDates: string[];       // dates the item was marked complete
  createdAt: string;
}

export interface FeedingLog {
  id: ID;
  userId: ID;
  infantId: ID;
  dateTime: string;
  type: "breastfeeding" | "bottle" | "other";
  durationMinutes?: number;
  amountMl?: number;
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface SleepLog {
  id: ID;
  userId: ID;
  infantId: ID;
  date: string;
  startTime: string;
  endTime?: string;          // empty = still sleeping
  isNap: boolean;
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface DiaperLog {
  id: ID;
  userId: ID;
  infantId: ID;
  dateTime: string;
  type: "wet" | "soiled" | "mixed" | "dry";
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface GrowthRecord {
  id: ID;
  userId: ID;
  infantId: ID;
  date: string;
  weightKg?: number;
  lengthCm?: number;
  headCircumferenceCm?: number;
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface VaccinationRecord {
  id: ID;
  userId: ID;
  infantId: ID;
  vaccineName: string;
  dateAdministered: string;
  doseNumber?: number;
  notes?: string;
  voiceNotes?: VoiceNotes;
  createdAt: string;
}

export interface MilestoneMedia {
  url: string;
  type: "image" | "video";
}

export interface MilestoneRecord {
  id: ID;
  userId: ID;
  infantId: ID;
  title: string;
  category: "motor" | "language" | "social" | "cognitive" | "other";
  observedDate: string;
  notes?: string;
  voiceNotes?: VoiceNotes;
  media?: MilestoneMedia[];
  createdAt: string;
}

export interface Reminder {
  id: ID;
  userId: ID;
  label: string;
  dueAt: string;
  kind: "appointment" | "checkin" | "vaccination" | "custom" | "informational";
  relatedId?: ID;
  infantId?: ID;           // set for baby-specific reminders
  pregnancyId?: ID;        // set for pregnancy-specific reminders
  done: boolean;
  createdAt: string;
}

// ---------- Find Support & bookings ----------

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "reschedule_requested"
  | "completed"
  | "cancelled"
  | "rejected";

export type SupportKind = "facility" | "professional" | "maternal_service" | "baby_service";

export interface Booking {
  id: ID;
  userId: ID;               // mother who booked
  providerId: ID;           // support listing / facility id
  providerName: string;
  providerKind: SupportKind;
  serviceName: string;
  date: string;             // ISO date
  time: string;             // "HH:MM" 24h
  durationMinutes: number;
  notes?: string;           // non-sensitive booking notes only
  voiceNotes?: VoiceNotes;
  status: BookingStatus;
  proposedDate?: string;    // provider-proposed reschedule
  proposedTime?: string;
  statusHistory: { status: BookingStatus; at: string; by: ID; note?: string }[];
  pregnancyId?: ID;
  infantId?: ID;
  createdAt: string;
  updatedAt: string;
  // Cancellation & no-show policy
  cancellationCategory?: "early" | "late" | "last_minute" | "no_show";
  cancelledBy?: ID;
  cancelReason?: string;
  cancelledAt?: string;
  noShowReportedBy?: ID;
  noShowReportedAt?: string;
  noShowReporterIsMother?: boolean;
  providerOwnerUserId?: ID; // provider-side user account, for notifications
}

export interface AppNotification {
  id: ID;
  userId: ID;
  title: string;
  body: string;
  kind: "appointment" | "checkin" | "vaccination" | "informational" | "system";
  read: boolean;
  createdAt: string;
  relatedId?: ID;
}

export interface HealthcareFacility {
  id: ID;
  name: string;
  type: "hospital" | "clinic" | "health_center";
  address: string;
  phone?: string;
  description?: string;
  lat?: number;
  lng?: number;
  verified: boolean;
  sourceNote?: string;
}

export interface ServiceProvider {
  id: ID;
  name: string;
  category: string;
  description?: string;
  phone?: string;
  address?: string;
  approved: boolean;
  sourceNote?: string;
}

export interface EducationalArticle {
  id: ID;
  title: string;
  description: string;
  category: "pregnancy" | "postpartum" | "infant_care" | "nutrition" | "wellbeing" | "vaccination" | "milestones";
  content: string;
  sourceName: string;
  sourceUrl?: string;
  lastReviewed: string;
  stages: JourneyStage[];
}

export interface KnowledgeSource {
  id: ID;
  title: string;
  organization: string;
  url?: string;
  lastReviewed: string;
  topics: string[];
}

export type JourneyStage = "pregnancy" | "postpartum" | "infant" | "loss_support";

export interface MotherProfile {
  userId: ID;
  displayName: string;
  situation: JourneySituation;
  onboardedAt: string;
}

// ---------- MomCare Together: partner & family collaboration ----------

/** Granular permissions a mother can grant a connected partner. */
export interface CollaboratorPermissions {
  pregnancyProgress: boolean;   // stage, week, due date, milestones
  appointments: boolean;        // maternal appointment info
  babyDevelopment: boolean;     // weekly baby development + resources
  vaccinations: boolean;        // vaccination schedules/records
  reminders: boolean;           // shared reminders
  babyCare: boolean;            // selected baby-care info (feeding/sleep/etc.)
}

export const DEFAULT_COLLABORATOR_PERMISSIONS: CollaboratorPermissions = {
  pregnancyProgress: true,
  appointments: true,
  babyDevelopment: true,
  vaccinations: false,
  reminders: true,
  babyCare: false,
};

export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";
export type CollaboratorStatus = "active" | "removed";

export interface ProfileInvitation {
  id: ID;
  maternalProfileUserId: ID;    // the mother who owns the profile
  invitedContact: string;       // email or phone as entered
  relationship?: string;        // e.g. "partner", "family"
  tokenHash: string;            // SHA-256 of the raw token — never store raw
  status: InvitationStatus;
  expiresAt: string;            // ISO datetime
  createdAt: string;
  acceptedAt?: string;
  acceptedByUserId?: ID;
}

export interface ProfileCollaborator {
  id: ID;
  maternalProfileUserId: ID;    // mother (profile owner)
  userId: ID;                   // partner's own account
  relationship?: string;
  status: CollaboratorStatus;
  permissions: CollaboratorPermissions;
  /**
   * Optional journey-level grants. When present, the collaborator only sees
   * the listed pregnancies/babies — independent of the category permissions.
   * Undefined = legacy behavior (all journeys shared per category permissions).
   */
  journeyGrants?: {
    pregnancyIds: ID[];
    infantIds: ID[];
  };
  invitedAt: string;
  acceptedAt: string;
  revokedAt?: string;
}

export type CollaborationAction =
  | "invitation_created"
  | "invitation_resent"
  | "invitation_revoked"
  | "invitation_accepted"
  | "invitation_declined"
  | "permissions_changed"
  | "collaborator_removed"
  | "partner_contribution";

export interface CollaborationAuditEntry {
  id: ID;
  maternalProfileUserId: ID;
  actorUserId: ID;
  action: CollaborationAction;
  detail?: string;
  createdAt: string;
}

export interface MomCareDatabase {
  users: User[];
  motherProfiles: MotherProfile[];
  pregnancies: Pregnancy[];
  outcomes: PregnancyOutcome[];
  postpartumProfiles: PostpartumProfile[];
  infants: Infant[];
  appointments: Appointment[];
  bookings: Booking[];
  symptomLogs: SymptomLog[];
  weightLogs: WeightLog[];
  journalEntries: WellbeingJournalEntry[];
  checkIns: WellbeingCheckIn[];
  selfCareItems: SelfCareItem[];
  feedingLogs: FeedingLog[];
  sleepLogs: SleepLog[];
  diaperLogs: DiaperLog[];
  growthRecords: GrowthRecord[];
  vaccinationRecords: VaccinationRecord[];
  milestoneRecords: MilestoneRecord[];
  reminders: Reminder[];
  notifications: AppNotification[];
  facilities: HealthcareFacility[];
  serviceProviders: ServiceProvider[];
  articles: EducationalArticle[];
  knowledgeSources: KnowledgeSource[];
  aiConversations: AIConversation[];
  profileInvitations: ProfileInvitation[];
  profileCollaborators: ProfileCollaborator[];
  collaborationAudit: CollaborationAuditEntry[];
}

export interface AIConversation {
  id: ID;
  userId: ID;
  title: string;
  createdAt: string;
  messages: AIMessage[];
}

export interface AIMessage {
  id: ID;
  role: "user" | "assistant";
  content: string;
  citations?: { sourceId: ID; sourceTitle: string; sourceOrg: string }[];
  createdAt: string;
}
