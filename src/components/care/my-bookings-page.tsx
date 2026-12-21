"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { cancellationSchema } from "@/lib/validations/care.schema";

// My Bookings — mother-side booking management.
// Tabs: Upcoming / Pending / Completed / Cancelled.
// Mothers can cancel (with reason + emergency option) and report no-shows.

import { useMemo, useState } from "react";
import { useUser, Panel, Button, Notice, EmptyState } from "./ui";
import { useMomCareDb } from "@/lib/momcare/store";
import { bookingsForUser, acceptReschedule, declineReschedule } from "@/lib/momcare/bookings";
import {
  cancelBookingWithReason,
  reportNoShow,
  isNoShowEligible,
  CANCELLATION_LABEL,
  CANCEL_REASONS,
  type CancellationCategory,
} from "@/lib/momcare/cancellation";
import { todayIso } from "@/lib/momcare/dates";
import type { Booking, BookingStatus } from "@/lib/momcare/types";
import { KIND_LABEL } from "@/lib/mocks/support";
import { VoiceNoteList } from "@/components/voice/voice-note-player";

const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  reschedule_requested: "New time proposed",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Declined",
};

function statusTone(s: BookingStatus): "sage" | "gold" | "rose" | "neutral" | "blue" {
  switch (s) {
    case "confirmed": return "sage";
    case "pending": return "gold";
    case "reschedule_requested": return "blue";
    case "completed": return "neutral";
    case "cancelled":
    case "rejected": return "rose";
  }
}

function pillClass(tone: "sage" | "gold" | "rose" | "neutral" | "blue"): string {
  return `mc-pill mc-pill-${tone === "neutral" ? "neutral" : tone}`;
}

function to12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

type Tab = "upcoming" | "pending" | "completed" | "cancelled";

function tabOf(b: Booking, today: string): Tab {
  if (b.status === "pending" || b.status === "reschedule_requested") return "pending";
  if (b.status === "completed") return "completed";
  if (b.status === "cancelled" || b.status === "rejected") return "cancelled";
  return b.date >= today ? "upcoming" : "completed";
}

export default function MyBookingsPage() {
  const { userId } = useUser();
  const db = useMomCareDb();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [toast, setToast] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const cancellationForm = useForm<z.infer<typeof cancellationSchema>>({
    resolver: zodResolver(cancellationSchema), defaultValues: { reason: "", emergency: false },
  });
  const { reason: cancelReason, emergency: cancelEmergency } = cancellationForm.watch();
  const setCancelReason = (reason: string) => cancellationForm.setValue("reason", reason, { shouldDirty: true });
  const setCancelEmergency = (emergency: boolean) => cancellationForm.setValue("emergency", emergency, { shouldDirty: true });

  const today = todayIso();

  const bookings = useMemo(() => {
    if (!userId) return [];
    return bookingsForUser(userId).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [db.bookings, userId]);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { upcoming: 0, pending: 0, completed: 0, cancelled: 0 };
    bookings.forEach((b) => c[tabOf(b, today)]++);
    return c;
  }, [bookings, today]);

  const visible = bookings.filter((b) => tabOf(b, today) === tab);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function handleCancel(b: Booking) {
    setCancelTarget(b);
    cancellationForm.reset();
  }

  function confirmCancel() {
    if (!cancelTarget || !userId) return;
    const result = cancelBookingWithReason(cancelTarget.id, userId, { reason: cancelReason, emergency: cancelEmergency });
    if (result.ok) {
      const label = result.category ? CANCELLATION_LABEL[result.category as CancellationCategory].toLowerCase() : "";
      showToast(`Booking cancelled${label ? ` — ${label}` : ""}.`);
      setCancelTarget(null);
    } else {
      showToast(result.error ?? "Could not cancel this booking.");
    }
  }

  function handleNoShow(b: Booking) {
    if (!userId) return;
    const result = reportNoShow(b.id, userId, true);
    showToast(result.ok ? "No-show reported — the provider has been notified." : result.error ?? "Could not report no-show.");
  }

  function handleAccept(b: Booking) {
    acceptReschedule(b.id, userId!);
    showToast("New time accepted — booking confirmed.");
  }

  function handleDecline(b: Booking) {
    declineReschedule(b.id, userId!);
    showToast("Proposal declined — back to pending.");
  }

  return (
    <div className="mc-page">
      <Panel title="My bookings">
        <p className="mc-page-intro">Appointments and services you've booked with facilities, professionals, and maternal or baby service providers.</p>

        <div className="mc-filter-row">
          {(["upcoming", "pending", "completed", "cancelled"] as Tab[]).map((t) => (
            <button key={t} className={`mc-pill ${tab === t ? "mc-pill-active" : "mc-pill-neutral"}`} onClick={() => setTab(t)}>
              {t === "upcoming" ? "Upcoming" : t === "pending" ? "Pending" : t === "completed" ? "Completed" : "Cancelled"} ({counts[t]})
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title={tab === "upcoming" ? "No upcoming bookings" : `No ${tab} bookings`}
            body="Book a facility, professional, or service from Find support and it will show up here."
          />
        ) : (
          <ul className="mc-list">
            {visible.map((b) => (
              <li key={b.id}>
                <div className="mc-appointment-main">
                  <b>{b.providerName}</b>
                  <p>{b.serviceName} · {KIND_LABEL[b.providerKind]}</p>
                  <small>{b.date} · {to12h(b.time)} · {b.durationMinutes >= 60 ? `${Math.floor(b.durationMinutes / 60)}h${b.durationMinutes % 60 ? ` ${b.durationMinutes % 60}m` : ""}` : `${b.durationMinutes} min`}</small>
                  {b.status === "reschedule_requested" && b.proposedDate && b.proposedTime && (
                    <small style={{ color: "var(--mc-blue, #2563EB)", fontWeight: 700 }}>
                      Proposed: {b.proposedDate} at {to12h(b.proposedTime)}
                    </small>
                  )}
                  {b.status === "cancelled" && b.cancellationCategory && (
                    <small>{CANCELLATION_LABEL[b.cancellationCategory]}{b.cancelReason ? ` — ${b.cancelReason}` : ""}</small>
                  )}
                  {b.noShowReportedBy && <small style={{ color: "var(--mc-rose, #B94F78)", fontWeight: 700 }}>No-show reported</small>}
                  {b.notes && <small>“{b.notes}”</small>}
                  <VoiceNoteList notes={b.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <span className={pillClass(statusTone(b.status))} style={{ cursor: "default" }}>
                    {STATUS_LABEL[b.status]}
                  </span>
                  {b.status === "reschedule_requested" && (
                    <>
                      <Button variant="secondary" onClick={() => handleAccept(b)}>Accept new time</Button>
                      <Button variant="ghost" onClick={() => handleDecline(b)}>Decline</Button>
                    </>
                  )}
                  {(b.status === "pending" || b.status === "confirmed" || b.status === "reschedule_requested") && b.date >= today && (
                    <Button variant="ghost" onClick={() => handleCancel(b)}>Cancel</Button>
                  )}
                  {isNoShowEligible(b) && !b.noShowReportedBy && (
                    <Button variant="ghost" onClick={() => handleNoShow(b)}>Report no-show</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Notice tone="info">Booking requests are confirmed by the provider. You'll get a notification when they accept, decline, or propose a different time.</Notice>
      {toast && <div className="mc-toast" role="status">{toast}</div>}

      {cancelTarget && (
        <div className="mc-modal-backdrop" onClick={() => setCancelTarget(null)}>
          <div className="mc-modal mc-booking-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Cancel booking">
            <div className="mc-modal-head">
              <div>
                <h3>Cancel booking</h3>
                <p>{cancelTarget.serviceName} · {cancelTarget.providerName} · {cancelTarget.date} at {to12h(cancelTarget.time)}</p>
              </div>
              <button type="button" className="mc-modal-close" onClick={() => setCancelTarget(null)} aria-label="Close">✕</button>
            </div>
            <form className="mc-booking-form" onSubmit={cancellationForm.handleSubmit(confirmCancel)}>
              <div className="mc-field">
                <span>Reason for cancelling</span>
                <div className="mc-blocked-list" style={{ marginTop: 0 }}>
                  {CANCEL_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`mc-pill ${cancelReason === r ? "mc-pill-active" : "mc-pill-neutral"}`}
                      onClick={() => setCancelReason(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <label className="mc-toggle-row" style={{ cursor: "pointer" }}>
                <input type="checkbox" checked={cancelEmergency} onChange={(e) => setCancelEmergency(e.target.checked)} />
                <span>
                  <b>This is a healthcare emergency</b>
                  <small>Pregnancy complications and medical emergencies are handled sensitively — no penalty applies.</small>
                </span>
              </label>
              <Notice tone="info">Cancelling frees the slot for other families. Late and last-minute cancellations are recorded for fairness — they are not treated as misconduct.</Notice>
              <div className="mc-form-actions">
                <Button type="button" variant="ghost" onClick={() => setCancelTarget(null)}>Keep booking</Button>
                <Button type="submit">Confirm cancellation</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
