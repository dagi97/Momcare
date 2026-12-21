# MomCare — Backend Requirements

This document specifies everything the MomCare frontend needs from a backend. It is derived **strictly from the existing frontend code** — every entity, field, route, action, and workflow below maps to real code in `src/`. Nothing here is speculative; where the frontend currently uses local mock/localStorage data, the backend must provide the equivalent capability.

**Current state:** the app runs entirely on client-side `localStorage` (`src/lib/momcare/store.ts`) plus static mock datasets (`src/lib/mocks/`). `src/lib/api/client.ts` already defines a typed fetch wrapper honoring `NEXT_PUBLIC_API_URL`, but no real endpoints are wired yet. The backend must replace this with a real API while preserving the exact data shapes the frontend expects.

---

## 1. Architecture & Conventions

### 1.1 Stack recommendation
- **API:** REST over HTTPS, JSON bodies. (The frontend's `api` client is a thin fetch wrapper — see `src/lib/api/client.ts`.)
- **Auth:** JWT access token + refresh token, or session cookie. The frontend stores a `sessionUserId` in `localStorage` (`mc-session-user`); the backend must issue a token the client can persist and send as `Authorization: Bearer <token>`.
- **IDs:** opaque strings (the frontend uses `uid()` — cuid-like). Do **not** expose sequential integers as public IDs.
- **Timestamps:** ISO-8601 strings (`new Date().toISOString()`), matching `createdAt`/`updatedAt` fields.
- **Dates:** `YYYY-MM-DD` for date-only fields (`date`, `dueDate`, `dateOfBirth`, `observedDate`, `dateAdministered`); `YYYY-MM-DDTHH:mm` for `datetime-local` fields (`dateTime`); full ISO for `createdAt`/`updatedAt`/`dueAt`/`cancelledAt`.
- **Pagination:** list endpoints should accept `?limit=&cursor=` (or `?page=&pageSize=`). The frontend currently loads whole collections; pagination is a backend concern for scale.
- **Errors:** consistent `{ error: string, code?: string }` JSON with appropriate HTTP status (400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 422 unprocessable).

### 1.2 Role model
Four roles exist in the UI (`src/lib/app-routes.ts`, `src/lib/mocks/admin.ts`, `src/components/auth/momcare-auth.tsx`):

| Role | `User.role` / `User.accountType` | Workspace route | Description |
|---|---|---|---|
| **Mother / caregiver** | `mother` | `/care/[stage]/[section]` | Primary user; owns all maternal & infant records. |
| **Partner / collaborator** | `partner` (collaborator, not a `User.role` per se — see §5) | `/partner/[section]` | Invited family member with granular read access. |
| **Provider — professional** | `provider_professional` | `/provider/professional/[section]` | Doctor/midwife; manages own bookings, services, availability, profile. |
| **Provider — business** | `provider_business` | `/provider/business/[section]` | Business owner (e.g. home-care service); same capabilities as professional. |
| **Admin** | `admin` | `/admin/[section]` | Platform governance; **no public signup**. |

> Note: `User.role` in `types.ts` is `"mother" | "provider" | "admin"`. Provider sub-type (professional vs business) is carried separately (`providerType` route param / `User.providerType` if present). Partners are `User` records linked via `ProfileCollaborator`, not a distinct `role` value — confirm with product whether partner should be a first-class role.

---

## 2. Authentication & Account Management

### 2.1 Auth flows (from `src/components/auth/momcare-auth.tsx`)
- **Login** — email/phone + password → returns user + token. Frontend routes by role to the correct workspace.
- **Signup** — multi-step, role-tailored:
  - **Mother:** name, email/phone, password, due-date-or-LMP (creates initial `Pregnancy`), optional baby gender.
  - **Provider (professional/business):** name/business name, email/phone, password, specialization/category, location, contact details → creates a **pending** provider profile requiring admin approval before public visibility.
  - **Admin:** no public signup (admin accounts are provisioned internally).
- **Password recovery** — request reset link, set new password.
- **Partner signup** — partners can self-register then accept an invite (see §5), or register via the invite flow.

### 2.2 Session
- Frontend keeps `mc-session-user` (userId) in `localStorage` and reads it synchronously via `useSyncExternalStore` (`store.ts`). Backend must provide a token that survives reload; the client maps token → userId.
- **Sign out** clears session and redirects to `/auth/login`.

### 2.3 Required endpoints
```
POST /auth/login            { email|phone, password } → { token, user }
POST /auth/signup           { role, ...roleFields }   → { token, user }  (mother/provider; admin excluded)
POST /auth/logout           → 204
POST /auth/forgot-password  { email|phone }           → 204 (always 204 to avoid enumeration)
POST /auth/reset-password   { token, newPassword }    → 204
GET  /auth/me               → current User (with role, profile)
POST /auth/refresh          { refreshToken }          → { token }
```

### 2.4 Password & security
- Hash passwords server-side (bcrypt/argon2). **Never** accept or store plaintext. (The demo currently does client-side hashing — that must move server-side.)
- Enforce password minimum length/complexity; rate-limit login & reset endpoints.
- Email/phone verification for signup (at least email).

---

## 3. User & Profile Entities

### 3.1 `User` (`types.ts`)
```
id, fullName, email, phone?, role, accountType?,
providerType? ("professional"|"business"),
createdAt, updatedAt,
notificationPrefs { appointments, wellbeingCheckIns, infantReminders, vaccinationReminders, informational },
privacyPrefs { shareAnonymousUsage, aiMayUseJournal }
```
- `GET /users/me` → own user incl. prefs.
- `PATCH /users/me` → update name/email/phone/prefs.
- `DELETE /users/me` → account deletion (see §9 data export/delete).

### 3.2 `MotherProfile` (`types.ts`)
```
id, userId, displayName, situation?, createdAt
```
- One per mother. `GET /mother-profile`, `PATCH /mother-profile`.

### 3.3 Provider profile (professional/business)
Not a dedicated `types.ts` entity — provider identity lives on `User` + a provider listing. The provider workspace (`provider-workspace.tsx`) edits: business/professional name, contact email, phone, specialization/category, workplace/location, bio, photo, verification status. Backend needs:
```
GET    /providers/me            → own provider profile + verification status
PATCH  /providers/me            → update profile fields, bio, photo (multipart)
GET    /providers/me/services   → own services
POST   /providers/me/services   → create service (enters admin approval queue)
PATCH  /providers/me/services/:id → update service
POST   /providers/me/services/:id/toggle → pause/activate
GET    /providers/me/availability → working days, slots, blocked dates
PUT    /providers/me/availability → set days/slots/blockedDates
```

---

## 4. Maternal Journey Entities

A mother can have **multiple concurrent pregnancies and infants** (`stage.ts`, `journeys-page.tsx`). All journey entities are scoped by `userId` (the mother). Partners see filtered subsets (§5).

### 4.1 `Pregnancy`
```
id, userId, lmpDate?, dueDate, babyGender ("female"|"male"|"unknown"),
pregnancyType ("unknown"|"singleton"|"twins"|"triplets"|"quadruplets"|"quintuplets"|"higher_order"),
expectedBabyCount?, status ("active"|"ended"), outcomeId?, createdAt, updatedAt
```
- `GET /pregnancies` → all for current mother (active + ended).
- `POST /pregnancies` → start new pregnancy `{ lmpDate?, dueDate, pregnancyType, babyGender }`.
- `PATCH /pregnancies/:id` → update gender/type/dates.
- Derived (frontend computes, backend may also provide): gestational age, trimester, days remaining, progress % — see `dates.ts` `gestationalInfo()`.

### 4.2 `Outcome` (birth/loss record)
```
id, pregnancyId, userId, type ("live_birth"|"stillbirth"|"miscarriage"|"other_loss"),
birthType? ("singleton"|"multiple"|"premature"|"full_term"),
deliveryDate?, lossDate?, infantIds[], recordedAt
```
- `POST /outcomes` → record birth/loss; **atomically** creates `Infant` rows for live births and a `PostpartumProfile`, and sets `pregnancy.status="ended"` + `outcomeId` (see `journeys-page.tsx` `RecordBirthForm`).
- `GET /outcomes` → list.

### 4.3 `PostpartumProfile`
```
id, userId, pregnancyId, outcomeId, deliveryDate?, pathway ("live_birth"|"stillbirth"|"loss"), createdAt
```
- `GET /postpartum-profile`, `PATCH`.

### 4.4 `Infant`
```
id, userId, pregnancyId, outcomeId, name, tempLabel?, birthOrder?,
dateOfBirth, gender?, birthWeightKg?, birthLengthCm?,
gestationalAgeAtBirthWeeks?, notes?, createdAt, updatedAt
```
- `GET /infants` → all babies (multiple supported).
- `POST /infants` → add baby manually.
- `PATCH /infants/:id`, `DELETE /infants/:id` → delete cascades to that infant's feeding/sleep/diaper/growth/vaccination/milestone logs (see `infant-profile-page.tsx`).

### 4.5 Journey derivation
`getMotherJourney()` (`stage.ts`) computes `primaryStage`, `stages[]`, `activePregnancy`, `activePregnancies[]`, `activeOutcome`, `postpartumDeliveryDate`, `infants[]` from the raw entities. Backend may expose a convenience `GET /journey` returning this computed view, or the frontend can keep computing it client-side from the raw lists.

---

## 5. Collaboration — "MomCare Together" (partners)

From `collaboration.ts`, `partner-family-panel.tsx`, `partner-workspace.tsx`, `invite-page.tsx`.

### 5.1 Entities
```
ProfileInvitation {
  id, maternalProfileUserId (mother's userId), invitedContact (email|phone),
  relationship?, tokenHash, status (pending|accepted|revoked|expired),
  expiresAt, createdAt, acceptedAt?, acceptedByUserId?
}
ProfileCollaborator {
  id, maternalProfileUserId, userId (partner's userId), relationship?,
  permissions: CollaboratorPermissions, journeyGrants?,
  status ("active"), acceptedAt, createdAt
}
CollaboratorPermissions {
  pregnancyProgress, appointments, babyDevelopment, vaccinations,
  reminders, babyCare   // all boolean
}
journeyGrants { pregnancyIds[], infantIds[] } | null  // null = all allowed journeys
CollaborationAudit { id, actorUserId, action, targetId, at, meta? }
```

### 5.2 Invitation flow
1. Mother invites by email/phone + relationship → `POST /invitations` → returns raw token (frontend builds `/invite/<token>` link; **no email service in demo** — backend should send email/SMS in production).
2. Invitee opens `/invite/[token]` → `GET /invitations/:token` → lookup returns state: `pending|expired|revoked|accepted|invalid` + masked mother name.
3. Invitee signs in/up → `POST /invitations/:token/accept` → creates `ProfileCollaborator`, marks invitation accepted, writes audit event.
4. Mother can resend (`POST /invitations/:id/resend` → new token), revoke (`DELETE /invitations/:id`), remove collaborator (`DELETE /collaborators/:id`).

### 5.3 Permission-filtered shared profile
`getSharedProfile()` returns a `SharedProfileView` filtered by `permissions` + `journeyGrants`. **This is the critical privacy boundary** — the backend MUST enforce it server-side; the frontend only renders what it's given.
```
GET /shared-profile/me        → SharedProfileView for the current partner
```
`SharedProfileView` includes (only permitted fields): motherName, journey summary, pregnancies (stageLabel, gestational, dueDate), infants (name, ageLabel, gender), appointments, reminders, milestones, vaccinations, babyCare recent logs (feeding/sleep/diaper), articles. **Never** include journal, checkIns, aiConversations, symptomLogs, weightLogs, or private notes regardless of permissions.

### 5.4 Partner actions
- `POST /shared-profile/reminders/:id/complete` → mark shared reminder done.
- `POST /shared-profile/milestones` → partner adds a milestone `{ infantId, title, category, observedDate, notes }` (attributed to partner in audit).

---

## 6. Appointments & Bookings

Two distinct concepts exist — do not conflate them.

### 6.1 `Appointment` (mother's own calendar/reminders — `appointments-page.tsx`)
```
id, userId, pregnancyId?, title, date, time?, facility?, providerName?,
notes?, status ("upcoming"|"completed"|"cancelled"), createdAt, updatedAt
```
Creating an appointment also creates a `Reminder` (`kind:"appointment"`, `dueAt = date+time`).
```
GET    /appointments
POST   /appointments
PATCH  /appointments/:id
DELETE /appointments/:id
PATCH  /appointments/:id/status   { status }
```

### 6.2 `Booking` (marketplace booking with a provider — `bookings.ts`, `booking-modal.tsx`, `my-bookings-page.tsx`)
```
id, userId, providerId, providerName, providerKind ("facility"|"professional"|"maternal_service"|"baby_service"),
serviceName, serviceId?, date, time, durationMinutes,
pregnancyId?, infantId?, notes?,
status ("pending"|"confirmed"|"reschedule_requested"|"completed"|"cancelled"|"rejected"),
proposedDate?, proposedTime?, proposedBy?,
cancellationCategory?, cancelReason?, cancelledAt?, cancelledBy?,
noShowReportedBy?, noShowReportedAt?, createdAt, updatedAt
```
- `POST /bookings` → create `{ providerId, serviceId, date, time, notes?, infantId? }`. Backend validates slot availability & overlap (`bookingDurationOverlap`), sets `status="pending"`, notifies provider.
- `GET /bookings` (mother: own; provider: `?providerId=me`) → list.
- `GET /bookings/:id`.
- Status transitions (provider side): `POST /bookings/:id/accept` → confirmed; `/reject` → rejected; `/complete` → completed; `/propose-reschedule {date,time}` → reschedule_requested; `/cancel {reason, emergency}` → cancelled.
- Mother side: `POST /bookings/:id/cancel {reason, emergency}`; `POST /bookings/:id/accept-reschedule`; `/decline-reschedule`; `POST /bookings/:id/report-no-show`.
- **Cancellation categories** (`cancellation.ts` `CANCEL_REASONS`, `CANCELLATION_LABEL`): backend must store `cancellationCategory` derived from reason + timing, and `emergency` flag. Late/last-minute cancellations are recorded for fairness, **not** treated as misconduct; emergencies are handled sensitively.
- **No-show eligibility** (`isNoShowEligible`): only after appointment time has passed by a threshold; `reportNoShow` notifies the other party.
- **Provider cancellation patterns** (`providerCancellationPatterns`): backend aggregates cancellations per provider over a rolling 30-day window and flags `flaggedForReview` for admin (§8).

### 6.3 Slot availability
`booking-modal.tsx` computes available slots from `listing.availability.days` + `slots` minus overlapping bookings. Backend should expose:
```
GET /providers/:id/availability?date=YYYY-MM-DD → { days, slots }  // provider's published availability
GET /bookings/slots?providerId=&serviceId=&date= → available start times (excludes overlaps)
```

---

## 7. Health & Care Logs (mother-owned, per-journey)

All are `userId`-scoped; infant logs also `infantId`-scoped. Standard CRUD for each:

| Entity | Fields (beyond id/userId/createdAt) | Endpoints |
|---|---|---|
| `SymptomLog` | `pregnancyId, date, symptoms[], notes?` | `/symptom-logs` CRUD |
| `WeightLog` | `pregnancyId, date, weightKg, notes?, photoUrl?` | `/weight-logs` CRUD |
| `JournalEntry` | `date, content, emotionTags[], energyLevel?(1-5), sleepNotes?` | `/journal-entries` CRUD — **private, never shared/AI** |
| `CheckIn` | `enabled, frequency("daily"|"every_few_days"|"weekly"), lastCompletedAt?` | `/check-ins` get/put |
| `SelfCareItem` | `label, doneDates[]` | `/self-care-items` CRUD |
| `FeedingLog` | `infantId, dateTime, type("breastfeeding"|"bottle"|"other"), durationMinutes?, amountMl?, notes?` | `/feeding-logs` CRUD |
| `SleepLog` | `infantId, date, startTime, endTime?, isNap, notes?` | `/sleep-logs` CRUD |
| `DiaperLog` | `infantId, dateTime, type("wet"|"soiled"|"mixed"|"dry"), notes?` | `/diaper-logs` CRUD |
| `GrowthRecord` | `infantId, date, weightKg?, lengthCm?, headCircumferenceCm?, notes?` | `/growth-records` CRUD |
| `VaccinationRecord` | `infantId, vaccineName, dateAdministered, doseNumber?, notes?` | `/vaccination-records` CRUD |
| `MilestoneRecord` | `infantId, title, category("motor"|"language"|"social"|"cognitive"|"other"), observedDate, notes?, media?` | `/milestone-records` CRUD |
| `Reminder` | `label, dueAt, kind, done` | `/reminders` CRUD + `PATCH /reminders/:id/done` |
| `Notification` | `title, body, kind, read, createdAt` | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` |

**Validation rules observed in frontend:**
- `weightKg`: 30–200 (`health-logs-page.tsx`).
- `energyLevel`: integer 1–5.
- `journalEntry.content`: required non-empty.
- `appointment.title` + `date`: required.
- `infant.name` + `dateOfBirth`: required.
- `growthRecord`: at least one measurement optional but date required.
- `vaccinationRecord`: `vaccineName` + `dateAdministered` required.
- `milestoneRecord`: `title` + `observedDate` required.
- `booking`: `providerId`, `serviceId`, `date`, `time` required; date within `today..today+30` (`MAX_DAYS_AHEAD`); slot must be in provider availability and non-overlapping.

**Media:** `WeightLog.photoUrl` and `MilestoneRecord.media[]` (`{url,type:"image"|"video"}`) are stored as base64 data URLs in the demo. Backend should accept multipart uploads and return URLs (object storage), with size/type validation.

---

## 8. Admin / Governance

From `admin-dashboard.tsx`, `mocks/admin.ts`. Admin sees **account/role info only** — never journals, check-ins, AI chats, or health records.

### 8.1 Entities
```
AdminUser (subset of User) { id, name, email, role, status("active"|"pending"|"suspended"), joined, detail? }
ApprovalItem { id, kind("provider"|"service"|"source"|"facility"), title, submittedBy,
  submittedAt, status("pending"|"under_review"|"approved"|"rejected"|"suspended"|"changes_requested"),
  detail, category? }
AuditEvent { id, actor, action, target, at, meta? }
ApprovedSource { id, title, publisher, category, lastReviewed, status }
AdminFacility { id, name, type, area, status("active"|"pending"), providers }
AdminNotification { id, title, body, at, unread, href }
```

### 8.2 Endpoints
```
GET  /admin/overview                 → counts (pending approvals, active users, approved sources, audit events)
GET  /admin/approvals?status=&q=     → approval queue
POST /admin/approvals/:id/approve|reject|request-changes|suspend
GET  /admin/sources                  → source register
POST /admin/sources/:id/approve
GET  /admin/facilities               → facility listings
POST /admin/facilities/:id/activate
GET  /admin/users?role=&status=&q=   → user management
POST /admin/users/:id/activate|suspend|reactivate
GET  /admin/audit-events             → audit trail
GET  /admin/notifications            → admin notifications
GET  /admin/cancellation-review      → flagged providers + recent cancellations (§6.2)
```
- All admin endpoints require `role==="admin"`. **No self-service admin signup.**
- Every mutating admin action writes an `AuditEvent`.

---

## 9. Directory & Reference Data

### 9.1 `HealthcareFacility` (seed + admin-managed)
```
id, name, type("hospital"|"clinic"|"health_center"|"maternity_center"),
address, phone?, description?, lat?, lng?, verified, sourceNote?
```
- `GET /facilities?verified=&q=&type=` → directory (map + list). Facilities with `verified=true` shown to mothers.
- Admin can activate pending facilities (§8).

### 9.2 `ServiceProvider` (legacy seed) & `SupportListing` (marketplace)
`SupportListing` (`mocks/support.ts`) is what mothers actually browse/book:
```
id, kind("facility"|"professional"|"maternal_service"|"baby_service"),
name, category, subcategories[], description, address?, phone?, area,
services[{id,name,durationMinutes,price?}],
availability{days[],slots[]}, ownerId?, verified?
```
- `GET /directory?kind=&q=&category=&area=` → filtered listings.
- `GET /directory/:id` → listing detail (profile + services + availability).
- Facilities are converted to listings client-side (`facilityToListing`); backend can return a unified directory or separate endpoints.

### 9.3 `EducationalArticle` & `KnowledgeSource`
```
Article { id, title, description, category, content, sourceName, sourceUrl?,
  lastReviewed, stages[] }
KnowledgeSource { id, title, organization, url?, lastReviewed, topics[] }
```
- `GET /articles?category=&stage=` → Learn page + partner learning.
- `GET /knowledge-sources` → admin source register / AI citations.
- Content is admin-curated; only `approved` sources should be retrievable by AI.

### 9.4 Vaccine schedule reference
`ETHIOPIAN_VACCINE_SCHEDULE` (`seed.ts`) — static educational reference. `GET /reference/vaccine-schedule` or bundle as static config.

---

## 10. AI Educational Companion

From `ai.ts` + `ai-companion-page.tsx`. Currently a **rule-based retrieval demo** over `articles` + `knowledgeSources`. Backend must provide a real RAG/LLM endpoint preserving the safety contract.

### 10.1 Safety boundaries (must be enforced server-side)
- **No diagnosis, no symptom assessment, no triage, no medical advice.**
- **Never** use the user's journal, check-ins, symptom logs, weight logs, or AI-private data — even if `privacyPrefs.aiMayUseJournal` is true, default is off and the greeting states this.
- Sensitive-topic routing: concerning symptoms → safety message + encourage professional care; pregnancy loss → compassionate message; diagnosis requests → out-of-scope message.
- Answers grounded only in approved `articles`/`knowledgeSources`; cite sources (`citations[]`).

### 10.2 Entities & endpoints
```
AIConversation { id, userId, title, createdAt, messages[] }
AIMessage { id, role("user"|"assistant"), content, citations?[{sourceId,sourceTitle,sourceOrg}], createdAt }
```
```
GET  /ai/conversations            → list for user
POST /ai/conversations            → { query } → { conversationId, userMessage, assistantMessage }
GET  /ai/conversations/:id        → messages
DELETE /ai/conversations/:id
```
- `POST /ai/ask { query, conversationId? }` → returns `{ conversationId, userMessage, assistantMessage }` (matches `askCompanion` return shape).
- The companion must **not** score, assess, or store journal content.

---

## 11. Notifications & Reminders

- `Reminder` entities are user-created (appointments auto-create one). `GET/POST/PATCH/DELETE /reminders`, `PATCH /reminders/:id/done`.
- `Notification` entities are system-generated (appointment reminders, booking status changes, vaccination reminders, check-in prompts, admin alerts). Backend generates these from domain events; frontend only reads + marks read.
- `notificationPrefs` on `User` gate which kinds are delivered.
- Real delivery (email/SMS/push) is out of scope for the demo but the backend should model the notification records so a delivery worker can pick them up.

---

## 12. Data Export, Portability & Deletion

From `settings-page.tsx`:
- `GET /users/me/export` → full JSON dump of the user's data (the demo exports the entire `db`; backend should scope to the requesting user + their shared/collaborator-visible data appropriately).
- `DELETE /users/me` → delete account and **cascade** all user-owned records: pregnancies, outcomes, postpartumProfiles, infants (+ their logs), appointments, symptomLogs, weightLogs, journalEntries, checkIns, selfCareItems, feedingLogs, sleepLogs, diaperLogs, growthRecords, vaccinationRecords, milestoneRecords, reminders, notifications, aiConversations, bookings, motherProfiles, and collaborator/invitation links (see the explicit cascade list in `settings-page.tsx`). Anonymize or retain audit events per policy.

---

## 13. Frontend → Backend Mapping (page-by-page)

| Frontend route / component | Backend needs |
|---|---|
| `/` landing | Static; maybe `GET /stats` for marketing counts. |
| `/auth/*` | §2 auth endpoints. |
| `/care/[stage]/today` (dashboard) | `GET /journey`, `GET /appointments`, `GET /symptom-logs`, `GET /weight-logs`, `GET /notifications`, `GET /check-ins`, `GET /self-care-items`, `GET /articles`. |
| `/care/.../pregnancy` (timeline) | `GET /pregnancies/:id` (dates only; milestones are static frontend content). |
| `/care/.../appointments` | §6.1 appointment CRUD + reminders. |
| `/care/.../health-logs` | §7 symptom + weight logs. |
| `/care/.../journal` | §7 journal CRUD. |
| `/care/.../checkins` | §7 check-ins + journal. |
| `/care/.../selfcare` | §7 self-care items. |
| `/care/.../loss-support` | `GET /outcomes`, `GET /pregnancies`, `GET /journal-entries`, `GET /articles?category=wellbeing`. |
| `/care/.../baby` + feeding/sleep/diapers/growth/vaccinations/milestones/baby-profile | §7 infant + all infant-scoped logs; `GET /infants`. |
| `/care/.../journeys` | §4 pregnancy/outcome/infant CRUD. |
| `/care/.../ask-nurture-ai` | §10 AI endpoints. |
| `/care/.../find-support` (4 directories) | §9.2 directory listings + §6.2 bookings. |
| `/care/.../find-facilities` | §9.1 facilities (map). |
| `/care/.../my-bookings` | §6.2 booking list + cancel/no-show/reschedule. |
| `/care/.../library` | §9.3 articles. |
| `/care/.../notifications` | §11 notifications. |
| `/care/.../profile` + `settings` | §3 user/profile, §5 invitations/collaborators, §12 export/delete, theme (derived from infant gender). |
| `/partner/*` | §5 shared-profile + partner actions. |
| `/invite/[token]` | §5.2 invitation lookup/accept. |
| `/provider/[type]/*` | §3.3 provider profile/services/availability, §6.2 provider bookings, §8 approvals (indirect). |
| `/admin/*` | §8 admin endpoints. |

---

## 14. Non-Functional & Privacy Requirements

- **Privacy by design:** journal, check-ins, AI conversations, symptom/weight logs are private to the mother. Partners see only permission-filtered subsets (§5.3). Admins see account/role info only (§8). Enforce all of this **server-side** — the frontend filtering is cosmetic.
- **Consent:** `privacyPrefs.shareAnonymousUsage`, `privacyPrefs.aiMayUseJournal` must gate corresponding backend behavior.
- **Auditability:** collaboration actions and admin actions write audit events.
- **Fairness:** cancellation/no-show logic must distinguish emergencies and late cancellations from misconduct; never penalize mothers for pregnancy complications.
- **No medical advice:** AI and all educational content carry disclaimers; the system must not diagnose, score, or triage.
- **Localization:** content is Ethiopia-focused (Addis Ababa facilities, Ethiopian vaccine schedule, ETB pricing). Dates/times should respect the user's locale; consider Amharic/English i18n for user-facing strings.
- **Rate limiting & abuse:** auth endpoints, AI endpoint, and booking creation need throttling.
- **Data residency & retention:** define retention for logs, media, and audit events; support the export/delete flows in §12.

---

## 15. Migration Notes (localStorage → API)

The frontend currently persists the entire `MomCareDatabase` in `localStorage` (`store.ts`). To move to the backend:

1. Introduce an API layer behind `useMomCareDb`/`updateDb` (or replace with React Query/SWR per-entity hooks). Keep the same TypeScript types (`types.ts`) as the API contract.
2. `useSessionUserId` should derive from the auth token instead of `localStorage`.
3. Seed/reference data (facilities, articles, sources, vaccine schedule, support listings) moves to the backend DB; the static `seed.ts`/`mocks/*` become fallback or are removed.
4. The `updateDb((d) => ...)` mutation pattern maps to individual REST calls; multi-entity operations (e.g. `RecordBirthForm` creating outcome + infants + postpartum profile) should become a single transactional backend endpoint to preserve atomicity.
5. Realtime updates (booking status changes, notifications) can be polling initially; WebSockets/SSE optional later.

---

## 16. Open Questions for Product/Backend

- Should `partner` be a first-class `User.role`, or remain a `User` + `ProfileCollaborator` link? (Affects authz checks.)
- Email/SMS delivery for invitations, reminders, and notifications — which provider?
- Media storage for weight photos and milestone media (object storage vs. base64-in-DB)?
- Does the AI companion use a hosted LLM (with RAG over approved sources) or stay rule-based? If LLM, define the retrieval corpus and citation format.
- Multi-tenancy / data residency requirements for Ethiopian health data?
- Are provider `services` and `availability` shared between the professional and business provider types, or modeled differently?
