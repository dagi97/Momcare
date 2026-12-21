// Admin workspace mock data — local preview dataset.
// Mirrors the shape a real admin API would return; swap for API calls later.

export type AdminUserRole = "mother" | "provider_professional" | "provider_business" | "admin";
export type AccountStatus = "active" | "pending" | "suspended";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  status: AccountStatus;
  joined: string;
  detail?: string;
};

export type ApprovalKind = "provider" | "service" | "source" | "facility";
export type ApprovalStatus = "pending" | "under_review" | "approved" | "rejected" | "suspended" | "changes_requested";

export type ApprovalItem = {
  id: string;
  kind: ApprovalKind;
  title: string;
  submittedBy: string;
  submittedAt: string;
  status: ApprovalStatus;
  detail: string;
  category?: string;
};

export type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
  meta?: string;
};

export type AdminNotification = {
  id: string;
  title: string;
  body: string;
  at: string;
  unread: boolean;
  href: string;
};

export const adminUsers: AdminUser[] = [
  { id: "u1", name: "Hanna Tadesse", email: "hanna@example.com", role: "mother", status: "active", joined: "12 May 2026", detail: "Pregnancy journey" },
  { id: "u2", name: "Sara Mohammed", email: "sara@example.com", role: "mother", status: "active", joined: "3 Jun 2026", detail: "Postpartum journey" },
  { id: "u3", name: "Dr. Meron Alem", email: "meron@example.com", role: "provider_professional", status: "active", joined: "18 Apr 2026", detail: "Tikur Anbessa Specialized Hospital" },
  { id: "u4", name: "Nurture Home Support", email: "hello@nurture.example", role: "provider_business", status: "pending", joined: "9 Jun 2026", detail: "Maternal & infant care business" },
  { id: "u5", name: "Liya Bekele", email: "liya@example.com", role: "mother", status: "suspended", joined: "22 Mar 2026", detail: "Account under review" },
  { id: "u6", name: "Dr. Samuel Girma", email: "samuel@example.com", role: "provider_professional", status: "pending", joined: "10 Jun 2026", detail: "Pediatrician · St. Paul Hospital" },
  { id: "u7", name: "Sara Bekele", email: "admin@momcare.com", role: "admin", status: "active", joined: "1 Jan 2026", detail: "Content & safety admin" },
  { id: "u8", name: "Mimi Alemu", email: "mimi@example.com", role: "mother", status: "active", joined: "28 May 2026", detail: "Infant care journey" },
];

export const approvalQueue: ApprovalItem[] = [
  { id: "a1", kind: "provider", title: "Nurture Home Support", submittedBy: "Nurture Home Support", submittedAt: "9 Jun 2026", status: "pending", detail: "Business verification · Maternal & infant care · Addis Ababa", category: "Business" },
  { id: "a2", kind: "provider", title: "Dr. Samuel Girma", submittedBy: "Dr. Samuel Girma", submittedAt: "10 Jun 2026", status: "under_review", detail: "Professional credentials · Pediatrics · St. Paul Hospital", category: "Professional" },
  { id: "a3", kind: "service", title: "Newborn care package", submittedBy: "Nurture Home Support", submittedAt: "10 Jun 2026", status: "pending", detail: "Baby care · ETB 1,200 · First submission", category: "Baby care" },
  { id: "a4", kind: "service", title: "Prenatal massage — 60 min", submittedBy: "Serenity Wellness", submittedAt: "8 Jun 2026", status: "changes_requested", detail: "Wellness · ETB 800 · Description needs detail", category: "Wellness" },
  { id: "a5", kind: "source", title: "WHO Postnatal Care Guidance", submittedBy: "Content team", submittedAt: "7 Jun 2026", status: "pending", detail: "Educational source · Review date approaching", category: "Education" },
  { id: "a6", kind: "facility", title: "Yekatit 12 Hospital", submittedBy: "Directory sync", submittedAt: "6 Jun 2026", status: "pending", detail: "Facility listing · Phone number changed", category: "Facility" },
];

export const approvedSources = [
  { id: "s1", title: "WHO Postnatal Care Guidance", publisher: "World Health Organization", category: "Postpartum", lastReviewed: "2 Jun 2026", status: "approved" },
  { id: "s2", title: "ACOG Pregnancy Nutrition", publisher: "American College of Obstetricians", category: "Pregnancy", lastReviewed: "28 May 2026", status: "approved" },
  { id: "s3", title: "Ethiopian Immunization Schedule", publisher: "Federal Ministry of Health", category: "Vaccination", lastReviewed: "15 May 2026", status: "approved" },
  { id: "s4", title: "La Leche League Feeding Support", publisher: "La Leche League International", category: "Infant feeding", lastReviewed: "1 Jun 2026", status: "under_review" },
];

export const facilities = [
  { id: "f1", name: "Tikur Anbessa Specialized Hospital", type: "Hospital", area: "Addis Ababa", status: "active", providers: 14 },
  { id: "f2", name: "St. Paul Hospital", type: "Hospital", area: "Addis Ababa", status: "active", providers: 9 },
  { id: "f3", name: "Yekatit 12 Hospital", type: "Hospital", area: "Addis Ababa", status: "pending", providers: 0 },
  { id: "f4", name: "Lemi Kura Community Clinic", type: "Clinic", area: "Addis Ababa", status: "active", providers: 4 },
];

export const auditEvents: AuditEvent[] = [
  { id: "e1", actor: "Sara Bekele", action: "Approved provider", target: "Dr. Meron Alem", at: "Today · 9:12 AM", meta: "Professional verification" },
  { id: "e2", actor: "Sara Bekele", action: "Approved service", target: "Postnatal home visit", at: "Today · 8:40 AM", meta: "Service listing" },
  { id: "e3", actor: "System", action: "Flagged listing", target: "Weekend Family Assistance", at: "Yesterday · 4:05 PM", meta: "Automated safety check" },
  { id: "e4", actor: "Sara Bekele", action: "Suspended account", target: "Liya Bekele", at: "Yesterday · 11:20 AM", meta: "Policy violation report" },
  { id: "e5", actor: "Sara Bekele", action: "Published source", target: "Ethiopian Immunization Schedule", at: "15 May 2026", meta: "Content review" },
];

export const adminNotifications: AdminNotification[] = [
  { id: "n1", title: "New provider application", body: "Nurture Home Support submitted business verification.", at: "2 hours ago", unread: true, href: "approvals" },
  { id: "n2", title: "Service awaiting approval", body: "Newborn care package needs review.", at: "5 hours ago", unread: true, href: "approvals" },
  { id: "n3", title: "Source review due", body: "WHO Postnatal Care Guidance review date approaching.", at: "Yesterday", unread: true, href: "source-register" },
  { id: "n4", title: "Account suspended", body: "Liya Bekele's account was suspended after a report.", at: "Yesterday", unread: false, href: "users-and-roles" },
];

export const ROLE_LABEL: Record<AdminUserRole, string> = {
  mother: "Mother",
  provider_professional: "Professional",
  provider_business: "Business",
  admin: "Admin",
};

export const STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
  changes_requested: "Changes requested",
};
