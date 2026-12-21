"use client";
import { FormErrors } from "./ui";

import { careSchemas } from "@/lib/validations/care.schema";
import { appointmentFilterSchema } from "@/lib/validations/care.schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { updateDb, uid } from "@/lib/momcare/store";
import type { Appointment } from "@/lib/momcare/types";
import { formatDate, todayIso, useUser, Panel, Field, TextArea, Button, EmptyState, useDraft, FormModal, EditPill, ConfirmButton } from "./ui";
import { useVoiceNotes } from "@/lib/use-voice-notes";
import { VoiceNoteList } from "@/components/voice/voice-note-player";
import TearOffCalendar, { type CalendarNotes, type NoteColor } from "@/components/ui/tear-off-calendar";
import DateCalendar from "@/components/ui/date-calendar";
import TimePicker from "@/components/ui/time-picker";

const STATUS_COLOR: Record<string, NoteColor> = { upcoming: "sky", completed: "mint", cancelled: "pink" };

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "0 0 auto", color: "#B94F78" }}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5"/></svg>;
}

function to12h(hhmm: string): string | undefined {
  if (!hhmm) return undefined;
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return undefined;
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function to24h(value: string): string {
  const [hm, ap] = value.split(" ");
  let [h, m] = hm.split(":").map(Number);
  if (ap === "PM" && h !== 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function AppointmentsPage() {
  const { db, userId, journey } = useUser();
  const [formOpen, setFormOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [dayView, setDayView] = useState<string | null>(null);
  const [calVisible, setCalVisible] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filters = useForm<z.infer<typeof appointmentFilterSchema>>({
    resolver: zodResolver(appointmentFilterSchema), defaultValues: { filter: "upcoming", query: "" },
  });
  const { filter, query } = filters.watch();
  const setFilter = (value: typeof filter) => filters.setValue("filter", value, { shouldDirty: true });
  const { draft, setDraft, onChange, reset , submit, errors } = useDraft({ title: "", date: "", time: "", facility: "", providerName: "", notes: "" }, careSchemas.appointment);
  const vn = useVoiceNotes();

  const today = todayIso();

  const appointments = useMemo(() => {
    if (!userId) return [];
    const q = query.trim().toLowerCase();
    return db.appointments
      .filter((a) => a.userId === userId)
      .filter((a) => filter === "all" ? true : filter === "upcoming" ? a.status === "upcoming" && a.date >= today : a.status !== "upcoming" || a.date < today)
      .filter((a) => !q || [a.title, a.facility, a.providerName, a.notes].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => filter === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  }, [db.appointments, userId, filter, query, today]);

  const appointmentsByDay = useMemo(() => {
    const map: Record<string, Appointment[]> = {};
    for (const a of db.appointments.filter((x) => x.userId === userId)) {
      (map[a.date] ??= []).push(a);
    }
    return map;
  }, [db.appointments, userId]);

  // Appointments show up as sticky notes on the tear-off calendar.
  const calendarNotes = useMemo<CalendarNotes>(() => {
    const byDay: Record<string, { texts: string[]; color: NoteColor }> = {};
    for (const a of db.appointments.filter((x) => x.userId === userId)) {
      const entry = (byDay[a.date] ??= { texts: [], color: STATUS_COLOR[a.status] ?? "yellow" });
      entry.texts.push(`${a.time ? `${a.time} · ` : ""}${a.title}`);
    }
    const notes: CalendarNotes = {};
    for (const [day, entry] of Object.entries(byDay)) {
      notes[day] = { text: entry.texts.join("\n").slice(0, 84), color: entry.color };
    }
    return notes;
  }, [db.appointments, userId]);

  useEffect(() => {
    if (!formOpen && !dayView) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (formOpen) closeForm();
      else setDayView(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen, dayView]);

  function openAdd(date = "") {
    reset();
    vn.clear();
    if (date) setDraft((d) => ({ ...d, date }));
    setEditingId(null);
    setFormOpen(true);
  }

  function onPickDay(iso: string) {
    if (appointmentsByDay[iso]?.length) setDayView(iso);
    else openAdd(iso);
  }

  function openEdit(a: Appointment) {
    setDraft({ title: a.title, date: a.date, time: a.time ?? "", facility: a.facility ?? "", providerName: a.providerName ?? "", notes: a.notes ?? "" });
    vn.set(a.voiceNotes);
    setEditingId(a.id);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setDateOpen(false);
    setEditingId(null);
    reset();
    vn.clear();
  }

  function saveAppointment(e?: FormEvent) {
    e?.preventDefault();
    if (!userId) return;
    const now = new Date().toISOString();
    updateDb((d) => {
      if (editingId) {
        const a = d.appointments.find((x) => x.id === editingId);
        if (a) {
          a.title = draft.title;
          a.date = draft.date;
          a.time = draft.time || undefined;
          a.facility = draft.facility || undefined;
          a.providerName = draft.providerName || undefined;
          a.notes = draft.notes || undefined;
          a.voiceNotes = vn.get();
        }
      } else {
        d.appointments.push({
          id: uid(), userId, pregnancyId: journey?.activePregnancy?.id,
          title: draft.title, date: draft.date, time: draft.time || undefined,
          facility: draft.facility || undefined, providerName: draft.providerName || undefined,
          notes: draft.notes || undefined, voiceNotes: vn.get(), status: "upcoming", createdAt: now,
        });
        d.reminders.push({ id: uid(), userId, label: `Appointment: ${draft.title}`, dueAt: `${draft.date}T${draft.time || "09:00"}`, kind: "appointment", done: false, createdAt: now });
      }
    });
    closeForm();
  }

  function setStatus(id: string, status: "completed" | "cancelled") {
    updateDb((d) => {
      const a = d.appointments.find((x) => x.id === id);
      if (a) a.status = status;
    });
  }

  function deleteAppointment(id: string) {
    updateDb((d) => {
      d.appointments = d.appointments.filter((a) => a.id !== id);
    });
  }

  if (!userId) return null;

  return (
    <div className="mc-page">
      <Panel title="Appointments & reminders" action={<Button guide="add-appointment" onClick={() => openAdd()}>Add appointment</Button>}>
        <div className="mb-2 flex justify-end">
          <button type="button" className="mc-cal-toggle" data-guide="calendar" onClick={() => setCalVisible((v) => !v)} aria-expanded={calVisible}>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ transform: calVisible ? "rotate(180deg)" : "none", transition: "transform .2s ease" }}><path d="m6 9 6 6 6-6"/></svg>
            {calVisible ? "Hide calendar" : "Show calendar"}
          </button>
        </div>
        {calVisible && (
          <div className="mb-5">
            <TearOffCalendar
              notes={calendarNotes}
              onSelectDate={onPickDay}
              selectedDates={draft.date ? [draft.date] : []}
              accent="#B94F78"
              weekStartsOn={1}
              className="max-w-none!"
            />
          </div>
        )}
        <div className="mc-appt-toolbar">
          <label className="mc-search">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input {...filters.register("query")} placeholder="Search appointments…" aria-label="Search appointments" data-guide="search" />
          </label>
          <div className="mc-filter-tabs">
            {(["upcoming", "past", "all"] as const).map((f) => (
              <button key={f} className={filter === f ? "is-active" : ""} onClick={() => setFilter(f)}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
            ))}
          </div>
        </div>

        {appointments.length === 0 ? <EmptyState title="No appointments" body={query.trim() ? "No appointments match your search." : filter === "upcoming" ? "No upcoming appointments. Add one to get reminders." : "No past appointments."} /> : (
          <ul className="mc-appointment-list">
            {appointments.map((a) => (
              <li key={a.id} className={a.status !== "upcoming" ? "is-done" : ""}>
                <div className="mc-appointment-main">
                  <b>{a.title}</b>
                  <small>{formatDate(a.date)}{a.time ? ` · ${a.time}` : ""}</small>
                  {a.facility && <small>{a.facility}{a.providerName ? ` · ${a.providerName}` : ""}</small>}
                  {a.notes && <p>{a.notes}</p>}
                  <VoiceNoteList notes={a.voiceNotes} />
                </div>
                <div className="mc-appointment-actions">
                  <EditPill onClick={() => openEdit(a)} />
                  {a.status === "upcoming" && <>
                    <button type="button" className="mc-pill mc-pill-neutral" onClick={() => setStatus(a.id, "completed")}><CheckIcon />Done</button>
                    <button type="button" className="mc-pill mc-pill-ghost" onClick={() => setStatus(a.id, "cancelled")}>Cancel</button>
                  </>}
                  <ConfirmButton label="Delete" onConfirm={() => deleteAppointment(a.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {dayView && (
        <FormModal title={formatDate(dayView)} onClose={() => setDayView(null)}>
          <ul className="mc-appointment-list">
              {(appointmentsByDay[dayView] ?? []).map((a) => (
                <li key={a.id} className={a.status !== "upcoming" ? "is-done" : ""}>
                  <div className="mc-appointment-main">
                    <b>{a.title}</b>
                    <small>{a.time ? `${a.time} · ` : ""}{a.status}</small>
                    {a.facility && <small>{a.facility}{a.providerName ? ` · ${a.providerName}` : ""}</small>}
                    {a.notes && <p>{a.notes}</p>}
                    <VoiceNoteList notes={a.voiceNotes} />
                  </div>
                  <div className="mc-appointment-actions">
                    <EditPill onClick={() => { setDayView(null); openEdit(a); }} />
                  </div>
                </li>
              ))}
          </ul>
          <div className="mc-appt-modal-actions">
            <Button onClick={() => { const d = dayView; setDayView(null); openAdd(d); }}>Add another appointment</Button>
            <Button variant="ghost" onClick={() => setDayView(null)}>Close</Button>
          </div>
        </FormModal>
      )}

      {formOpen && (
        <FormModal title={editingId ? "Edit appointment" : "New appointment"} onClose={closeForm}>
            <form className="mc-form" onSubmit={submit(saveAppointment)}>
        <FormErrors errors={errors} />
              <Field label="Title" name="title" value={draft.title} onChange={onChange} placeholder="e.g. Antenatal check-up" required />
              <div className="mc-field">
                <span>Time</span>
                <TimePicker
                  value={to12h(draft.time)}
                  onChange={(v) => setDraft((d) => ({ ...d, time: to24h(v) }))}
                  defaultToCurrent={false}
                  showCurrentTimeButton
                />
              </div>
              <div className="mc-form-grid">
                <Field label="Facility" name="facility" value={draft.facility} onChange={onChange} placeholder="Hospital or clinic" />
                <Field label="Provider" name="providerName" value={draft.providerName} onChange={onChange} placeholder="Doctor or midwife" />
              </div>
              <div className="mc-field">
                <span>Date</span>
                <div className="mc-date-anchor">
                  <button type="button" className="mc-calendar-toggle" onClick={() => setDateOpen((o) => !o)} aria-expanded={dateOpen}>
                    <span className="mc-calendar-toggle-left">
                      <CalendarIcon />
                      <span>{draft.date ? formatDate(draft.date) : "Choose a date"}</span>
                    </span>
                    <small>{dateOpen ? "Hide" : "Change"}</small>
                  </button>
                  {dateOpen && (
                    <>
                      <div className="mc-pop-backdrop" onClick={() => setDateOpen(false)} aria-hidden />
                      <div className="mc-date-pop">
                        <DateCalendar
                          selectedDates={draft.date ? [draft.date] : []}
                          onSelectDate={(iso) => {
                            setDraft((d) => ({ ...d, date: iso }));
                            setDateOpen(false);
                          }}
                          defaultMonth={draft.date ? new Date(`${draft.date}T00:00:00`) : undefined}
                          accent="#B94F78"
                          weekStartsOn={1}
                          compact
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <TextArea label="Notes" name="notes" value={draft.notes} onChange={onChange} placeholder="Anything to remember" rows={3} onVoiceNote={vn.onVoiceNote} />
            </form>
            <div className="mc-appt-modal-actions">
              <Button onClick={() => void submit(saveAppointment)()}>{editingId ? "Save changes" : "Save appointment"}</Button>
              <Button variant="ghost" onClick={closeForm}>Cancel</Button>
            </div>
        </FormModal>
      )}
    </div>
  );
}
