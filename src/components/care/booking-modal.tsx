"use client";

// Shared booking flow — service → date → time → details → confirm.
// Creates a Booking in the MomCare store; the provider sees it in their
// dashboard and can accept, reject, or propose a new time.

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { bookingSchema } from "@/lib/validations/care.schema";
import { createPortal } from "react-dom";
import { useUser, Field, Button, Notice, FormErrors } from "./ui";
import VoiceInputButton from "@/components/voice/voice-input-button";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import DateCalendar from "@/components/ui/date-calendar";
import { todayIso, addDays } from "@/lib/momcare/dates";
import { createBooking, bookingDurationOverlap } from "@/lib/momcare/bookings";
import { useMomCareDb } from "@/lib/momcare/store";
import type { SupportListing, SupportService } from "@/lib/mocks/support";

const MAX_DAYS_AHEAD = 30;

function to12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export default function BookingModal({ listing, service, onClose }: {
  listing: SupportListing;
  service: SupportService;
  onClose: () => void;
}) {
  const { userId, journey } = useUser();
  const db = useMomCareDb();
  const [step, setStep] = useState<"date" | "time" | "details" | "done">("date");
  const form = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { date: "", time: "", notes: "", infantId: "" },
  });
  const { date, time, notes, infantId } = form.watch();
  const setDate = (value: string) => form.setValue("date", value, { shouldDirty: true });
  const setTime = (value: string) => form.setValue("time", value, { shouldDirty: true });
  const setNotes = (value: string) => form.setValue("notes", value, { shouldDirty: true });
  const setInfantId = (value: string) => form.setValue("infantId", value, { shouldDirty: true });
  const vn = useVoiceNotes();
  const [error, setError] = useState("");
  const [calOpen, setCalOpen] = useState(true);

  const maxDate = addDays(todayIso(), MAX_DAYS_AHEAD);
  const infants = journey?.infants ?? [];

  const availableSlots = useMemo(() => {
    if (!date) return [];
    const dayName = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" });
    if (!listing.availability.days.includes(dayName)) return [];
    return listing.availability.slots.filter(
      (slot) => !bookingDurationOverlap(listing.id, date, slot, service.durationMinutes),
    );
  }, [date, listing, service.durationMinutes]);

  function submit(values: z.infer<typeof bookingSchema>) {
    if (!userId) return;
    const result = createBooking({
      userId,
      providerId: listing.id,
      providerName: listing.name,
      providerKind: listing.kind,
      serviceName: service.name,
      date: values.date,
      time: values.time,
      durationMinutes: service.durationMinutes,
      notes: values.notes.trim() || undefined,
      voiceNotes: vn.get(),
      pregnancyId: journey?.activePregnancy?.id,
      infantId: values.infantId || undefined,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setStep("done");
  }

  const modal = (
    <div className="mc-modal-backdrop" onClick={step === "done" ? onClose : undefined}>
      <div className="mc-modal mc-booking-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={`Book ${service.name}`}>
        <div className="mc-modal-head">
          <div>
            <h3>Book {service.name}</h3>
            <p>{listing.name} · {service.durationMinutes >= 60 ? `${Math.floor(service.durationMinutes / 60)}h${service.durationMinutes % 60 ? ` ${service.durationMinutes % 60}m` : ""}` : `${service.durationMinutes} min`}{service.price ? ` · ${service.price}` : ""}</p>
          </div>
          <button type="button" className="mc-modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {step === "done" ? (
          <div className="mc-booking-done">
            <div className="mc-empty-icon">✓</div>
            <b>Request sent</b>
            <p>Your booking request for <b>{service.name}</b> on <b>{date}</b> at <b>{to12h(time)}</b> was sent to {listing.name}. You’ll get a notification when they respond.</p>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(submit)} className="mc-booking-form">
            <FormErrors errors={form.formState.errors} />
            {step === "date" && (
              <>
                <p className="mc-booking-step-label">Choose a date</p>
                <div className="mc-calendar-wrap">
                  <DateCalendar
                    selectedDates={date ? [date] : []}
                    onSelectDate={(iso) => { setDate(iso); setTime(""); setStep("time"); }}
                    minDate={todayIso()}
                    maxDate={maxDate}
                    accent="var(--mc-forest, #B94F78)"
                    weekStartsOn={1}
                  />
                </div>
                <div className="mc-form-actions">
                  <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
                </div>
              </>
            )}

            {step === "time" && (
              <>
                <p className="mc-booking-step-label">Choose a time — {date}</p>
                {availableSlots.length === 0 ? (
                  <Notice tone="info">No available slots on this day — {listing.availability.days.join(", ")} only. Pick another date.</Notice>
                ) : (
                  <div className="mc-time-grid">
                    {availableSlots.map((slot) => (
                      <button key={slot} type="button" className={`mc-time-chip ${time === slot ? "is-on" : ""}`} onClick={() => setTime(slot)}>
                        {to12h(slot)}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mc-form-actions">
                  <Button type="button" variant="ghost" onClick={() => setStep("date")}>Back</Button>
                  <Button type="button" onClick={async () => { if (await form.trigger(["date", "time"])) setStep("details"); }}>Continue</Button>
                </div>
              </>
            )}

            {step === "details" && (
              <>
                <p className="mc-booking-step-label">Booking details</p>
                <div className="mc-form-grid">
                  <div className="mc-field">
                    <span>Date & time</span>
                    <div className="mc-dt-row">
                      <div className="mc-dt-date"><strong>{date}</strong></div>
                      <div className="mc-dt-time"><strong>{to12h(time)}</strong></div>
                    </div>
                  </div>
                  {infants.length > 0 && (
                    <Field
                      label="For baby (optional)"
                      name="infantId"
                      value={infantId}
                      onChange={(e) => setInfantId(e.currentTarget.value)}
                      options={[{ value: "", label: "Not baby-specific" }, ...infants.map((i) => ({ value: i.id, label: i.name }))]}
                    />
                  )}
                  <div className="mc-field" style={{ gridColumn: "1 / -1" }}>
                    <span>Notes (optional)</span>
                    <span className="mc-field-control mc-field-control-area">
                      <textarea
                        className="mc-textarea"
                        rows={3}
                        placeholder="Anything the provider should know — please don't include medical details."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                      <VoiceInputButton value={notes} onAppend={(next) => setNotes(next)} onVoiceNote={(note) => vn.onVoiceNote("notes", note)} label="Dictate note" />
                    </span>
                  </div>
                </div>
                {error && <Notice tone="warn">{error}</Notice>}
                <div className="mc-form-actions">
                  <Button type="button" variant="ghost" onClick={() => setStep("time")}>Back</Button>
                  <Button type="submit">Confirm booking request</Button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : null;
}
