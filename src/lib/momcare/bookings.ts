"use client";

// Booking domain helpers — client-side stand-in for the future backend.
// All mutations go through updateDb() so they persist in localStorage and
// notify every subscribed component (mother + provider workspaces share
// the same store key, so provider actions are visible to mothers).

import { getDb, updateDb, uid } from "./store";
import { todayIso } from "./dates";
import type { Booking, BookingStatus, ID, SupportKind, VoiceNotes } from "./types";

const ACTIVE_STATUSES: BookingStatus[] = ["pending", "confirmed", "reschedule_requested"];

export function isSlotTaken(providerId: ID, date: string, time: string, excludeId?: ID): boolean {
  return getDb().bookings.some(
    (b) => b.providerId === providerId && b.date === date && b.time === time && b.id !== excludeId && ACTIVE_STATUSES.includes(b.status),
  );
}

export function bookingDurationOverlap(providerId: ID, date: string, time: string, durationMinutes: number, excludeId?: ID): boolean {
  const start = toMinutes(time);
  const end = start + durationMinutes;
  return getDb().bookings.some((b) => {
    if (b.providerId !== providerId || b.date !== date || b.id === excludeId || !ACTIVE_STATUSES.includes(b.status)) return false;
    const bStart = toMinutes(b.time);
    const bEnd = bStart + b.durationMinutes;
    return start < bEnd && end > bStart;
  });
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export interface CreateBookingInput {
  userId: ID;
  providerId: ID;
  providerName: string;
  providerKind: SupportKind;
  serviceName: string;
  date: string;
  time: string;
  durationMinutes: number;
  notes?: string;
  voiceNotes?: VoiceNotes;
  pregnancyId?: ID;
  infantId?: ID;
}

export type CreateBookingResult = { ok: true; booking: Booking } | { ok: false; error: string };

export function createBooking(input: CreateBookingInput): CreateBookingResult {
  const today = todayIso();
  if (input.date < today) return { ok: false, error: "Cannot book a date in the past." };
  if (bookingDurationOverlap(input.providerId, input.date, input.time, input.durationMinutes)) {
    return { ok: false, error: "That time slot is no longer available — please pick another." };
  }
  const now = new Date().toISOString();
  const booking: Booking = {
    id: uid(),
    ...input,
    status: "pending",
    statusHistory: [{ status: "pending", at: now, by: input.userId, note: "Booking request submitted" }],
    createdAt: now,
    updatedAt: now,
  };
  updateDb((d) => {
    d.bookings.push(booking);
    d.notifications.push({
      id: uid(),
      userId: input.userId,
      title: "Booking request sent",
      body: `Your request for ${input.serviceName} with ${input.providerName} is pending confirmation.`,
      kind: "appointment",
      read: false,
      createdAt: now,
      relatedId: booking.id,
    });
  });
  return { ok: true, booking };
}

export function setBookingStatus(
  bookingId: ID,
  status: BookingStatus,
  by: ID,
  note?: string,
  proposed?: { date: string; time: string },
): void {
  updateDb((d) => {
    const b = d.bookings.find((x) => x.id === bookingId);
    if (!b) return;
    const now = new Date().toISOString();
    b.status = status;
    b.updatedAt = now;
    if (proposed) {
      b.proposedDate = proposed.date;
      b.proposedTime = proposed.time;
    } else if (status !== "reschedule_requested") {
      b.proposedDate = undefined;
      b.proposedTime = undefined;
    }
    b.statusHistory.push({ status, at: now, by, note });
    // Notify the mother of every provider-side change.
    const labels: Record<BookingStatus, string> = {
      pending: "Booking requested",
      confirmed: "Booking confirmed",
      reschedule_requested: "New time proposed",
      completed: "Booking completed",
      cancelled: "Booking cancelled",
      rejected: "Booking declined",
    };
    d.notifications.push({
      id: uid(),
      userId: b.userId,
      title: labels[status],
      body: `${b.providerName} — ${b.serviceName}${proposed ? ` proposed ${proposed.date} at ${proposed.time}` : ""}.`,
      kind: "appointment",
      read: false,
      createdAt: now,
      relatedId: b.id,
    });
  });
}

/** Mother accepts a provider-proposed reschedule: moves the booking to the new slot. */
export function acceptReschedule(bookingId: ID, userId: ID): void {
  updateDb((d) => {
    const b = d.bookings.find((x) => x.id === bookingId);
    if (!b || b.status !== "reschedule_requested" || !b.proposedDate || !b.proposedTime) return;
    if (bookingDurationOverlap(b.providerId, b.proposedDate, b.proposedTime, b.durationMinutes, b.id)) return;
    const now = new Date().toISOString();
    b.date = b.proposedDate;
    b.time = b.proposedTime;
    b.status = "confirmed";
    b.proposedDate = undefined;
    b.proposedTime = undefined;
    b.updatedAt = now;
    b.statusHistory.push({ status: "confirmed", at: now, by: userId, note: "Accepted proposed reschedule" });
  });
}

export function declineReschedule(bookingId: ID, userId: ID): void {
  updateDb((d) => {
    const b = d.bookings.find((x) => x.id === bookingId);
    if (!b || b.status !== "reschedule_requested") return;
    const now = new Date().toISOString();
    b.status = "pending";
    b.proposedDate = undefined;
    b.proposedTime = undefined;
    b.updatedAt = now;
    b.statusHistory.push({ status: "pending", at: now, by: userId, note: "Declined proposed reschedule" });
  });
}

/** Mother cancels — allowed while pending/confirmed and before the appointment day. */
export function cancelBooking(bookingId: ID, userId: ID): boolean {
  const b = getDb().bookings.find((x) => x.id === bookingId);
  if (!b || b.userId !== userId) return false;
  if (!ACTIVE_STATUSES.includes(b.status)) return false;
  if (b.date < todayIso()) return false;
  setBookingStatus(bookingId, "cancelled", userId, "Cancelled by mother");
  return true;
}

export function bookingsForUser(userId: ID): Booking[] {
  return getDb().bookings.filter((b) => b.userId === userId);
}

export function bookingsForProvider(providerId: ID): Booking[] {
  return getDb().bookings.filter((b) => b.providerId === providerId);
}
