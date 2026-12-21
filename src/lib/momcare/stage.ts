// Stage determination logic — the heart of the stage-aware platform.
// Derives the mother's current journey stage(s) from her records.

import type { MomCareDatabase, ID, JourneyStage, Pregnancy, PregnancyOutcome, Infant } from "./types";
import { daysBetween, todayIso } from "./dates";

export interface MotherJourney {
  userId: ID;
  activePregnancy?: Pregnancy;          // most recent active pregnancy (legacy primary)
  activePregnancies: Pregnancy[];       // ALL active pregnancies — overlapping journeys supported
  activeOutcome?: PregnancyOutcome;
  infants: Infant[];
  postpartumDeliveryDate?: string; // most recent delivery (live birth or stillbirth)
  hasLossHistory: boolean;
  stages: JourneyStage[];
  primaryStage: JourneyStage;
}

export function getActivePregnancy(db: MomCareDatabase, userId: ID): Pregnancy | undefined {
  return getActivePregnancies(db, userId)[0];
}

/** All active pregnancies, newest first. A mother can be pregnant again while postpartum. */
export function getActivePregnancies(db: MomCareDatabase, userId: ID): Pregnancy[] {
  return db.pregnancies
    .filter((p) => p.userId === userId && p.status === "active")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** All pregnancies (active + ended), newest first — for "My pregnancies". */
export function getAllPregnancies(db: MomCareDatabase, userId: ID): Pregnancy[] {
  return db.pregnancies
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOutcomeForPregnancy(db: MomCareDatabase, pregnancyId: ID): PregnancyOutcome | undefined {
  return db.outcomes.find((o) => o.pregnancyId === pregnancyId);
}

export function getInfantsForUser(db: MomCareDatabase, userId: ID): Infant[] {
  return db.infants.filter((i) => i.userId === userId);
}

/** Most recent delivery date across live-birth and stillbirth outcomes. */
export function latestDeliveryDate(db: MomCareDatabase, userId: ID): string | undefined {
  const dates = db.outcomes
    .filter((o) => o.userId === userId && (o.type === "live_birth" || o.type === "stillbirth") && o.deliveryDate)
    .map((o) => o.deliveryDate as string)
    .sort();
  return dates[dates.length - 1];
}

export function hasLossHistory(db: MomCareDatabase, userId: ID): boolean {
  return db.outcomes.some((o) => o.userId === userId && (o.type === "miscarriage" || o.type === "other_loss" || o.type === "stillbirth"));
}

/**
 * Compute the mother's journey. A mother can occupy multiple stages at once
 * (e.g. pregnant again while caring for a previous baby). The "primary"
 * stage drives the dashboard.
 */
export function getMotherJourney(db: MomCareDatabase, userId: ID): MotherJourney {
  const activePregnancies = getActivePregnancies(db, userId);
  const activePregnancy = activePregnancies[0];
  const activeOutcome = activePregnancy ? getOutcomeForPregnancy(db, activePregnancy.id) : undefined;
  const infants = getInfantsForUser(db, userId);
  const deliveryDate = latestDeliveryDate(db, userId);
  const lossHistory = hasLossHistory(db, userId);

  const stages: JourneyStage[] = [];
  if (activePregnancies.length > 0) stages.push("pregnancy");
  if (deliveryDate) stages.push("postpartum");
  if (infants.length > 0) stages.push("infant");
  if (lossHistory && activePregnancies.length === 0) stages.push("loss_support");
  if (stages.length === 0) stages.push("pregnancy"); // pre-onboarding fallback

  // Primary: active pregnancy > infant care > postpartum > loss support
  const primaryStage: JourneyStage =
    stages.includes("pregnancy") ? "pregnancy"
    : stages.includes("infant") ? "infant"
    : stages.includes("postpartum") ? "postpartum"
    : "loss_support";

  return { userId, activePregnancy, activePregnancies, activeOutcome, infants, postpartumDeliveryDate: deliveryDate, hasLossHistory: lossHistory, stages, primaryStage };
}

/** Whether the most recent outcome was a loss-type (stillbirth/miscarriage/other). */
export function inLossPathway(db: MomCareDatabase, userId: ID): boolean {
  const journey = getMotherJourney(db, userId);
  if (!journey.activeOutcome) return false;
  return journey.activeOutcome.type !== "live_birth";
}

/** Days since the most recent delivery, if any. */
export function daysSinceDelivery(db: MomCareDatabase, userId: ID): number | undefined {
  const d = latestDeliveryDate(db, userId);
  return d ? Math.max(0, daysBetween(d)) : undefined;
}

export { todayIso };