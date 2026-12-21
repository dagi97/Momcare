"use client";

// Cancellation & no-show policy — client-side stand-in for backend rules.
// Thresholds are configurable here; swap for server config later.
// No fees, refunds, deposits, or payment processing — policy is about
// fairness, communication, and pattern tracking only.

import { getDb, updateDb, uid } from "./store";
import { todayIso } from "./dates";
import type { Booking, BookingStatus, ID } from "./types";

// ---------- Configurable thresholds (hours before appointment start) ----------

export const CANCELLATION_WINDOWS = {
  /** More than this many hours before start → early cancellation */
  lateHours: 24,
  /** Within this many hours before start → last-minute cancellation */
  lastMinuteHours: 2,
} as const;

/** Repeated last-minute cancellations by a provider within this window → admin review. */
export const PROVIDER_FLAG_THRESHOLD = 3;
export const PROVIDER_FLAG_WINDOW_DAYS = 30;

// ---------- Categories ----------

export type CancellationCategory = "early" | "late" | "last_minute" | "no_show";

export const CANCELLATION_LABEL: Record<CancellationCategory, string> = {
  early: "Early cancellation",
  late: "Late cancellation",
  last_minute: "Last-minute cancellation",
  no_show: "No-show",
};

export const CANCEL_REASONS = [
  "Schedule conflict",
  "Feeling unwell",
  "Pregnancy complication",
  "Family emergency",
  "Transportation issue",
  "Found another provider",
  "No longer needed",
  "Other",
] as const;

export const EMERGENCY_REASON = "Emergency";

// ---------- Core logic ----------

function appointmentStart(booking: Booking): number {
  return new Date(`${booking.date}T${booking.time}:00`).getTime();
}

/**
 * Determine the cancellation category from the appointment start time and
 * the cancellation timestamp. Returns null if the appointment hasn't started
 * yet and is too far out to be a no-show (caller decides).
 */
export function categorizeCancellation(booking: Booking, cancelledAt: Date = new Date()): CancellationCategory {
  const start = appointmentStart(booking);
  const now = cancelledAt.getTime();
  const hoursUntil = (start - now) / 3_600_000;

  if (hoursUntil <= 0) return "no_show"; // cancelled after start = treated as no-show territory
  if (hoursUntil <= CANCELLATION_WINDOWS.lastMinuteHours) return "last_minute";
  if (hoursUntil <= CANCELLATION_WINDOWS.lateHours) return "late";
  return "early";
}

/** True when the appointment time has passed without completion/cancellation. */
export function isNoShowEligible(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === "confirmed" && appointmentStart(booking) < now.getTime();
}

// ---------- Booking mutations ----------

export interface CancelInput {
  reason: string;
  emergency?: boolean;
}

/**
 * Cancel a booking with a recorded category + reason.
 * `by` is the userId of the cancelling party (mother or provider owner).
 * Slot is released automatically because cancelled bookings no longer
 * count as active in bookingDurationOverlap / isSlotTaken.
 */
export function cancelBookingWithReason(bookingId: ID, by: ID, input: CancelInput): { ok: boolean; category?: CancellationCategory; error?: string } {
  const db = getDb();
  const b = db.bookings.find((x) => x.id === bookingId);
  if (!b) return { ok: false, error: "Booking not found." };
  if (b.status !== "pending" && b.status !== "confirmed" && b.status !== "reschedule_requested") {
    return { ok: false, error: "This booking can no longer be cancelled." };
  }
  if (b.date < todayIso()) return { ok: false, error: "This booking can no longer be cancelled." };

  const category = categorizeCancellation(b);
  const reason = input.emergency ? `${EMERGENCY_REASON}: ${input.reason || "Healthcare emergency"}` : input.reason || "No reason given";
  const now = new Date().toISOString();

  updateDb((d) => {
    const booking = d.bookings.find((x) => x.id === bookingId);
    if (!booking) return;
    booking.status = "cancelled";
    booking.updatedAt = now;
    booking.cancellationCategory = category;
    booking.cancelledBy = by;
    booking.cancelReason = reason;
    booking.cancelledAt = now;
    booking.statusHistory.push({ status: "cancelled", at: now, by, note: `${CANCELLATION_LABEL[category]} — ${reason}` });

    // Notify the other party immediately.
    const isMother = booking.userId === by;
    const notifyUserId = isMother ? booking.providerOwnerUserId ?? null : booking.userId;
    if (notifyUserId) {
      d.notifications.push({
        id: uid(),
        userId: notifyUserId,
        title: category === "last_minute" ? "Last-minute cancellation" : "Booking cancelled",
        body: `${isMother ? "A mother" : booking.providerName} cancelled ${booking.serviceName}${category === "last_minute" ? " within 2 hours of the appointment" : ""}.`,
        kind: "appointment",
        read: false,
        createdAt: now,
        relatedId: booking.id,
      });
    }
  });

  return { ok: true, category };
}

/** Mother or provider reports a no-show for a confirmed, past appointment. */
export function reportNoShow(bookingId: ID, reportedBy: ID, reporterIsMother: boolean): { ok: boolean; error?: string } {
  const b = getDb().bookings.find((x) => x.id === bookingId);
  if (!b) return { ok: false, error: "Booking not found." };
  if (!isNoShowEligible(b)) return { ok: false, error: "This booking is not eligible for a no-show report." };

  const now = new Date().toISOString();
  updateDb((d) => {
    const booking = d.bookings.find((x) => x.id === bookingId);
    if (!booking) return;
    booking.noShowReportedBy = reportedBy;
    booking.noShowReportedAt = now;
    booking.noShowReporterIsMother = reporterIsMother;
    booking.statusHistory.push({
      status: booking.status,
      at: now,
      by: reportedBy,
      note: reporterIsMother ? "Mother reported provider no-show" : "Provider reported mother no-show",
    });
    // Notify the other party.
    const notifyUserId = reporterIsMother ? booking.providerOwnerUserId ?? null : booking.userId;
    if (notifyUserId) {
      d.notifications.push({
        id: uid(),
        userId: notifyUserId,
        title: "No-show reported",
        body: `${reporterIsMother ? "A mother" : booking.providerName} reported a no-show for ${booking.serviceName}.`,
        kind: "appointment",
        read: false,
        createdAt: now,
        relatedId: booking.id,
      });
    }
  });
  return { ok: true };
}

// ---------- Pattern tracking ----------

export interface CancellationPattern {
  providerId: string;
  providerName: string;
  lastMinuteCount: number;
  totalCancellations: number;
  flaggedForReview: boolean;
}

/** Count last-minute cancellations per provider within the flag window. */
export function providerCancellationPatterns(): CancellationPattern[] {
  const db = getDb();
  const cutoff = Date.now() - PROVIDER_FLAG_WINDOW_DAYS * 86_400_000;
  const map = new Map<string, CancellationPattern>();

  for (const b of db.bookings) {
    if (b.status !== "cancelled" || !b.cancellationCategory) continue;
    if (!b.cancelledAt || new Date(b.cancelledAt).getTime() < cutoff) continue;
    const p = map.get(b.providerId) ?? {
      providerId: b.providerId,
      providerName: b.providerName,
      lastMinuteCount: 0,
      totalCancellations: 0,
      flaggedForReview: false,
    };
    p.totalCancellations++;
    if (b.cancellationCategory === "last_minute") p.lastMinuteCount++;
    p.flaggedForReview = p.lastMinuteCount >= PROVIDER_FLAG_THRESHOLD;
    map.set(b.providerId, p);
  }
  return Array.from(map.values()).sort((a, b) => b.lastMinuteCount - a.lastMinuteCount);
}

/** Cancellation history for a single booking (for admin review). */
export function bookingCancellationSummary(b: Booking) {
  return {
    category: b.cancellationCategory,
    cancelledBy: b.cancelledBy,
    reason: b.cancelReason,
    cancelledAt: b.cancelledAt,
    noShowReportedBy: b.noShowReportedBy,
    noShowReportedAt: b.noShowReportedAt,
  };
}
