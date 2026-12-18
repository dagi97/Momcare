"use client";

// Demo mother account with synthetic data — for development/demo only.
// Idempotent: reuses the existing demo account if present.
// Also provides stage switching so the journey can be demoed end-to-end.

import { getDb, updateDb, uid } from "./store";
import { addDays, todayIso } from "./dates";
import type { ID } from "./types";

export const DEMO_EMAIL = "liya.demo@momcare.et";

export function findDemoUserId(): ID | null {
  const db = getDb();
  return db.users.find((u) => u.email === DEMO_EMAIL)?.id ?? null;
}

export function seedDemoMother(): ID {
  const existing = findDemoUserId();
  if (existing) return existing;

  const userId = uid();
  const now = new Date().toISOString();
  const today = todayIso();
  const lmp = addDays(today, -196);   // ~28 weeks
  const dueDate = addDays(today, 84); // ~12 weeks remaining
  const pregnancyId = uid();

  updateDb((d) => {
    d.users.push({
      id: userId,
      fullName: "Liya Bekele",
      email: DEMO_EMAIL,
      passwordHash: "demo-no-login",
      createdAt: now,
      consent: [
        { id: uid(), userId, scope: "terms", granted: true, grantedAt: now, version: "1.0" },
        { id: uid(), userId, scope: "privacy", granted: true, grantedAt: now, version: "1.0" },
        { id: uid(), userId, scope: "health_data", granted: true, grantedAt: now, version: "1.0" },
        { id: uid(), userId, scope: "ai_companion", granted: true, grantedAt: now, version: "1.0" },
      ],
      notificationPrefs: { appointments: true, wellbeingCheckIns: true, infantReminders: true, vaccinationReminders: true, informational: true },
      privacyPrefs: { shareAnonymousUsage: false, aiMayUseJournal: false },
    });
    d.motherProfiles.push({ userId, displayName: "Liya", situation: "pregnant", onboardedAt: now });
    d.pregnancies.push({ id: pregnancyId, userId, lmpDate: lmp, dueDate, babyGender: "unknown", status: "active", createdAt: now });

    // Appointments
    d.appointments.push(
      { id: uid(), userId, pregnancyId, title: "Antenatal check-up", date: addDays(today, 7), time: "10:30", facility: "St. Paul's Hospital", providerName: "Dr. Meron", status: "upcoming", createdAt: now },
      { id: uid(), userId, pregnancyId, title: "Ultrasound scan", date: addDays(today, 21), time: "09:00", facility: "Bole Family Clinic", status: "upcoming", createdAt: now },
      { id: uid(), userId, pregnancyId, title: "Antenatal check-up", date: addDays(today, -14), facility: "St. Paul's Hospital", status: "completed", createdAt: now },
    );

    // Symptom logs
    d.symptomLogs.push(
      { id: uid(), userId, pregnancyId, date: addDays(today, -3), symptoms: ["Fatigue", "Back pain"], notes: "Tired after work", createdAt: now },
      { id: uid(), userId, pregnancyId, date: addDays(today, -10), symptoms: ["Heartburn"], notes: "After spicy food", createdAt: now },
      { id: uid(), userId, pregnancyId, date: addDays(today, -24), symptoms: ["Swelling"], notes: "Mild ankle swelling", createdAt: now },
    );

    // Weight logs (enough for a chart)
    [0, -14, -28, -42, -56, -70].forEach((offset, i) => {
      d.weightLogs.push({ id: uid(), userId, pregnancyId, date: addDays(today, offset), weightKg: 62 + i * 0.8, createdAt: now });
    });

    // Journal entries
    d.journalEntries.push(
      { id: uid(), userId, date: addDays(today, -1), content: "Had a good day. The baby kicked a lot this evening — felt really connected.", emotionTags: ["Happy", "Grateful"], energyLevel: 4, sleepNotes: "Slept okay, woke once", createdAt: now, updatedAt: now },
      { id: uid(), userId, date: addDays(today, -5), content: "Feeling a bit anxious about the birth. Trying to focus on what I can control.", emotionTags: ["Anxious"], energyLevel: 3, createdAt: now, updatedAt: now },
      { id: uid(), userId, date: addDays(today, -12), content: "Nesting instinct kicking in. Organized the baby's room today.", emotionTags: ["Happy", "Hopeful"], energyLevel: 4, createdAt: now, updatedAt: now },
    );

    // Check-in
    d.checkIns.push({ id: uid(), userId, enabled: true, frequency: "weekly", lastCompletedAt: addDays(today, -2), createdAt: now });

    // Self-care items
    ["Rest when you can", "Drink water regularly", "Take a short walk", "Eat something nourishing", "Ask for help when needed"].forEach((label) => {
      d.selfCareItems.push({ id: uid(), userId, label, doneDates: [today], createdAt: now });
    });

    // Notifications
    d.notifications.push(
      { id: uid(), userId, title: "Appointment tomorrow", body: "Antenatal check-up at St. Paul's Hospital at 10:30", kind: "appointment", read: false, createdAt: now },
      { id: uid(), userId, title: "Weekly check-in", body: "Time for your optional wellbeing reflection", kind: "checkin", read: false, createdAt: now },
    );
  });

  return userId;
}

/**
 * Switch the demo mother's journey stage. Resets journey-related records
 * (pregnancies, outcomes, infants, and their logs) and seeds the target
 * scenario fresh, so every stage works from any prior state.
 * Journal, self-care, check-ins, appointments, and AI chats are kept.
 */
export function setDemoStage(userId: ID, target: "pregnancy" | "postpartum" | "loss"): void {
  const today = todayIso();
  const now = new Date().toISOString();

  updateDb((d) => {
    // Clear journey records for this user
    d.pregnancies = d.pregnancies.filter((p) => p.userId !== userId);
    d.outcomes = d.outcomes.filter((o) => o.userId !== userId);
    d.postpartumProfiles = d.postpartumProfiles.filter((p) => p.userId !== userId);
    d.infants = d.infants.filter((i) => i.userId !== userId);
    d.symptomLogs = d.symptomLogs.filter((s) => s.userId !== userId);
    d.weightLogs = d.weightLogs.filter((w) => w.userId !== userId);
    d.feedingLogs = d.feedingLogs.filter((f) => f.userId !== userId);
    d.sleepLogs = d.sleepLogs.filter((s) => s.userId !== userId);
    d.diaperLogs = d.diaperLogs.filter((x) => x.userId !== userId);
    d.growthRecords = d.growthRecords.filter((g) => g.userId !== userId);
    d.vaccinationRecords = d.vaccinationRecords.filter((v) => v.userId !== userId);
    d.milestoneRecords = d.milestoneRecords.filter((m) => m.userId !== userId);
    d.appointments = d.appointments.filter((a) => a.userId !== userId);
    d.reminders = d.reminders.filter((r) => r.userId !== userId);
    d.notifications = d.notifications.filter((n) => n.userId !== userId);

    const profile = d.motherProfiles.find((p) => p.userId === userId);
    const pregnancyId = uid();

    if (target === "pregnancy") {
      const lmp = addDays(today, -84); // ~12 weeks
      const dueDate = addDays(today, 196);
      d.pregnancies.push({ id: pregnancyId, userId, lmpDate: lmp, dueDate, babyGender: "unknown", status: "active", createdAt: now });
      if (profile) profile.situation = "pregnant";
      d.appointments.push({ id: uid(), userId, pregnancyId, title: "Antenatal check-up", date: addDays(today, 7), time: "10:30", facility: "St. Paul's Hospital", status: "upcoming", createdAt: now });
      return;
    }

    if (target === "postpartum") {
      const deliveryDate = addDays(today, -21);
      const outcomeId = uid();
      const infantId = uid();
      d.pregnancies.push({ id: pregnancyId, userId, dueDate: deliveryDate, status: "ended", outcomeId, createdAt: now });
      d.outcomes.push({ id: outcomeId, pregnancyId, userId, type: "live_birth", deliveryDate, infantIds: [infantId], recordedAt: now });
      d.infants.push({ id: infantId, userId, pregnancyId, outcomeId, name: "Mika", dateOfBirth: deliveryDate, gender: "female", createdAt: now });
      d.postpartumProfiles.push({ id: uid(), userId, pregnancyId, outcomeId, deliveryDate, pathway: "live_birth", createdAt: now });
      if (profile) profile.situation = "delivered";

      d.journalEntries.push({ id: uid(), userId, date: addDays(today, -2), content: "Mika slept through a whole feed today. Feeling hopeful.", emotionTags: ["Happy", "Tired"], energyLevel: 3, createdAt: now, updatedAt: now });
      d.selfCareItems.push({ id: uid(), userId, label: "Rest when Mika sleeps", doneDates: [today], createdAt: now });
      d.feedingLogs.push({ id: uid(), userId, infantId, dateTime: `${today}T08:30`, type: "breastfeeding", durationMinutes: 18, createdAt: now });
      d.diaperLogs.push({ id: uid(), userId, infantId, dateTime: `${today}T09:15`, type: "wet", createdAt: now });
      d.notifications.push({ id: uid(), userId, title: "Postnatal check-up", body: "Schedule your 6-week postnatal visit", kind: "appointment", read: false, createdAt: now });
      return;
    }

    if (target === "loss") {
      const lossDate = addDays(today, -14);
      const outcomeId = uid();
      d.pregnancies.push({ id: pregnancyId, userId, dueDate: lossDate, status: "ended", outcomeId, createdAt: now });
      d.outcomes.push({ id: outcomeId, pregnancyId, userId, type: "miscarriage", lossDate, infantIds: [], recordedAt: now });
      d.postpartumProfiles.push({ id: uid(), userId, pregnancyId, outcomeId, deliveryDate: lossDate, pathway: "loss", createdAt: now });
      if (profile) profile.situation = "loss";

      d.journalEntries.push({ id: uid(), userId, date: addDays(today, -3), content: "Some days are harder than others. Grateful for the support around me.", emotionTags: ["Sad", "Grateful"], energyLevel: 2, createdAt: now, updatedAt: now });
      return;
    }
  });
}
