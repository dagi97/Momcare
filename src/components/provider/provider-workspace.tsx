"use client";

// MomCare provider workspace — redesigned to match the mother-care design
// system. Same WorkspaceShell chrome (cloudscape, sidebar, topbar), same
// mc-* components (Panel, Button, Field, FormModal, Notice, EmptyState).
// Data is still the local preview dataset in src/lib/mocks/provider.ts.

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { serviceSchema, providerProfileSchema, availabilitySchema, cancellationSchema, rescheduleSchema } from "@/lib/validations/care.schema";
import { FormErrors } from "@/components/care/ui";
import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { workspacePath, type ProviderType } from "@/lib/app-routes";
import WorkspaceShell, { type ShellNavGroup } from "@/components/workspace-shell";
import { DateCalendar } from "@/components/ui/date-calendar";
import { Panel, Button, Notice, EmptyState, Field, TextArea, FormModal } from "@/components/care/ui";
import { useMomCareDb } from "@/lib/momcare/store";
import { bookingsForProvider, setBookingStatus } from "@/lib/momcare/bookings";
import { cancelBookingWithReason, reportNoShow, isNoShowEligible, CANCELLATION_LABEL, CANCEL_REASONS, type CancellationCategory } from "@/lib/momcare/cancellation";
import type { Booking } from "@/lib/momcare/types";
import {
  initialAppointments,
  initialServices,
  dayOptions,
  timeOptions,
  type Appointment,
  type AppointmentStatus,
  type Service,
} from "@/lib/mocks/provider";

type ProviderPage = "Overview" | "Appointments" | "Services" | "Availability" | "Profile" | "Notifications" | "Settings";

const PAGE_TITLES: Record<ProviderPage, string> = {
  Overview: "Overview",
  Appointments: "Bookings",
  Services: "My services",
  Availability: "Availability",
  Profile: "Business profile",
  Notifications: "Notifications",
  Settings: "Settings",
};

const APPT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  Requested: "Pending",
  Confirmed: "Confirmed",
  Completed: "Completed",
  Declined: "Rejected",
};

const BOOKING_STATUS_LABEL: Record<Booking["status"], string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  reschedule_requested: "Reschedule proposed",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Declined",
};

function StatusPill({ tone, children }: { tone: "sage" | "gold" | "rose" | "neutral" | "blue"; children: ReactNode }) {
  const cls = tone === "sage" ? "mc-pill mc-pill-sage" : tone === "gold" ? "mc-pill mc-pill-gold" : tone === "rose" ? "mc-pill mc-pill-rose" : tone === "blue" ? "mc-pill mc-pill-blue" : "mc-pill mc-pill-neutral";
  return <span className={cls} style={{ cursor: "default" }}>{children}</span>;
}

function MiniIcon({ name, size = 16 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18" /><path d="M8 3v4M16 3v4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    file: <><path d="M6 2h9l4 4v16H6V2Z" /><path d="M14 2v5h5M9 13h6M9 17h6" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
    shield: <><path d="M12 3 4.5 6v5.2c0 4.9 3.2 8.3 7.5 9.8 4.3-1.5 7.5-4.9 7.5-9.8V6z" /><path d="m9 11.8 2.2 2.2 4-4.4" /></>,
    bell: <><path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6s-2.8-2-2.8-8.5" /><path d="M13.7 20a2 2 0 0 1-3.4 0" /></>,
    heart: <path d="M12 20.5s-7.5-4.6-9.8-9.2A5.4 5.4 0 0 1 12 6.6a5.4 5.4 0 0 1 9.8 4.7c-2.3 4.6-9.8 9.2-9.8 9.2z" />,
    spark: <><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mc-page-head">
      <div>
        {eyebrow && <p className="mc-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="mc-page-intro">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function ProviderWorkspace({
  page,
  providerType,
  onNavigate,
  onProviderTypeChange,
  onLogout,
}: {
  page: ProviderPage;
  providerType: ProviderType;
  onNavigate: (section: ProviderPage) => void;
  onProviderTypeChange: (type: ProviderType) => void;
  onLogout: () => void;
}) {
  const business = providerType === "business";
  const person = business ? "Nurture Home Support" : "Dr. Meron Alem";
  const ownerId = business ? "nurture-home" : "dr-meron";
  const db = useMomCareDb();
  const [rescheduleFor, setRescheduleFor] = useState<string | null>(null);

  const [cancelBookingTarget, setCancelBookingTarget] = useState<Booking | null>(null);
  const cancellationForm = useForm<z.infer<typeof cancellationSchema>>({
    resolver: zodResolver(cancellationSchema), defaultValues: { reason: "", emergency: false },
  });
  const { reason: cancelReason, emergency: cancelEmergency } = cancellationForm.watch();
  const setCancelReason = (reason: string) => cancellationForm.setValue("reason", reason, { shouldDirty: true });
  const setCancelEmergency = (emergency: boolean) => cancellationForm.setValue("emergency", emergency, { shouldDirty: true });
  const proposalForm = useForm<z.infer<typeof rescheduleSchema>>({
    resolver: zodResolver(rescheduleSchema), defaultValues: { date: "", time: "" },
  });
  const { date: propDate, time: propTime } = proposalForm.watch();
  const setPropDate = (date: string) => proposalForm.setValue("date", date, { shouldDirty: true });
  const setPropTime = (time: string) => proposalForm.setValue("time", time, { shouldDirty: true });
  const organization = business ? "Maternal & infant care business" : "Tikur Anbessa Specialized Hospital";
  const verification = business ? "Business verified" : "Professional verified";

  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [services, setServices] = useState<Service[]>(initialServices);
  const [filter, setFilter] = useState<"all" | AppointmentStatus>("all");
  const [apptSearch, setApptSearch] = useState("");
  const availabilityForm = useForm<z.infer<typeof availabilitySchema>>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      slots: ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM"], blockedDates: [],
    },
  });
  const { days, slots, blockedDates } = availabilityForm.watch();
  const [serviceModal, setServiceModal] = useState<{ open: boolean; editing: Service | null }>({ open: false, editing: null });
  const [toast, setToast] = useState<string | null>(null);
  const [readAll, setReadAll] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);



  const serviceForm = useForm<z.infer<typeof serviceSchema>>({
    resolver: zodResolver(serviceSchema), defaultValues: { name: "", category: "", price: "", description: "" },
  });
  const svcForm = serviceForm.watch();
  const profileForm = useForm<z.infer<typeof providerProfileSchema>>({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: { name: person, email: "", phone: "", category: "", location: "", bio: "" },
  });
  const profileValues = profileForm.watch();

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const pendingCount = appointments.filter((a) => a.status === "Requested").length;
  const confirmedCount = appointments.filter((a) => a.status === "Confirmed").length;
  const providerBookings = useMemo(() => bookingsForProvider(ownerId), [db.bookings, ownerId]);

  function handleProviderCancel(b: Booking) {
    setCancelBookingTarget(b);
    cancellationForm.reset();
  }

  function confirmProviderCancel() {
    if (!cancelBookingTarget) return;
    const result = cancelBookingWithReason(cancelBookingTarget.id, ownerId, { reason: cancelReason, emergency: cancelEmergency });
    if (result.ok) {
      const label = result.category ? CANCELLATION_LABEL[result.category as CancellationCategory].toLowerCase() : "";
      showToast(`Booking cancelled${label ? ` — ${label}` : ""}.`);
      setCancelBookingTarget(null);
    } else {
      showToast(result.error ?? "Could not cancel this booking.");
    }
  }

  function handleProviderNoShow(b: Booking) {
    const result = reportNoShow(b.id, ownerId, false);
    showToast(result.ok ? "No-show reported — the mother has been notified." : result.error ?? "Could not report no-show.");
  }

  const activeServices = services.filter((s) => s.status === "Active").length;

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return (filter === "all" ? appointments : appointments.filter((a) => a.status === filter)).filter(
      (a) => !q || a.name.toLowerCase().includes(q) || a.service.toLowerCase().includes(q),
    );
  }, [appointments, filter, apptSearch]);

  function setStatus(id: number, status: AppointmentStatus) {
    setAppointments((current) => current.map((a) => (a.id === id ? { ...a, status } : a)));
    showToast(`Booking ${APPT_STATUS_LABEL[status].toLowerCase()}.`);
  }

  function toggleService(id: number) {
    setServices((current) =>
      current.map((s) => (s.id === id ? { ...s, status: s.status === "Active" ? "Paused" : "Active" } : s)),
    );
    showToast("Service status updated.");
  }

  function openServiceModal(service: Service | null) {
    serviceForm.reset(service ? { name: service.name, category: service.category, price: service.price, description: "" } : { name: "", category: "", price: "", description: "" });
    setServiceModal({ open: true, editing: service });
  }

  function saveService() {
    if (serviceModal.editing) {
      setServices((current) =>
        current.map((s) => (s.id === serviceModal.editing!.id ? { ...s, name: svcForm.name, category: svcForm.category, price: svcForm.price, description: svcForm.description } : s)),
      );
      showToast("Service updated.");
    } else {
      setServices((current) => [
        ...current,
        { id: Date.now(), name: svcForm.name, category: svcForm.category, price: svcForm.price, status: "Active", description: svcForm.description },
      ]);
      showToast("Service added — pending admin review before going live.");
    }
    setServiceModal({ open: false, editing: null });
  }

  function toggleDay(day: string) {
    availabilityForm.setValue("days", ( (current: string[]) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]))(availabilityForm.getValues("days")), { shouldDirty: true });
  }

  function toggleSlot(time: string) {
    availabilityForm.setValue("slots", ( (current: string[]) => (current.includes(time) ? current.filter((t) => t !== time) : [...current, time]))(availabilityForm.getValues("slots")), { shouldDirty: true });
  }

  function toggleBlockedDate(date: string) {
    availabilityForm.setValue("blockedDates", ( (current: string[]) => (current.includes(date) ? current.filter((d) => d !== date) : [...current, date]))(availabilityForm.getValues("blockedDates")), { shouldDirty: true });
  }

  /* ---------------- Overview ---------------- */

  const overviewPage = (
    <div className="mc-page">
      <section className="mc-hero-panel">
        <div className="mc-hero-copy">
          <p className="mc-eyebrow">{business ? "Business workspace" : "Professional workspace"}</p>
          <h1>Welcome back, {person.split(" ")[0]}</h1>
          <p>
            {business
              ? "Manage your services, bookings, and availability — everything families see starts here."
              : "Manage your practice, bookings, and availability — everything families see starts here."}
          </p>
          <div className="mc-hero-actions">
            <Button onClick={() => onNavigate("Services")}>Add a service</Button>
            <Button variant="secondary" onClick={() => onNavigate("Appointments")}>View bookings</Button>
          </div>
        </div>
      </section>

      <div className="mc-stat-grid">
        <div className="mc-stat"><span>Services</span><b>{services.length}</b><small>{activeServices} active</small></div>
        <div className="mc-stat"><span>Pending bookings</span><b>{pendingCount}</b><small>awaiting your response</small></div>
        <div className="mc-stat"><span>Confirmed</span><b>{confirmedCount}</b><small>upcoming visits</small></div>
        <div className="mc-stat"><span>Completed</span><b>{appointments.filter((a) => a.status === "Completed").length}</b><small>all time</small></div>
      </div>

      <div className="mc-grid-2">
        <Panel title="Recent booking requests" action={<Button variant="ghost" onClick={() => onNavigate("Appointments")}>View all</Button>}>
          {pendingCount === 0 ? (
            <EmptyState title="All caught up" body="No pending booking requests right now." />
          ) : (
            <ul className="mc-list">
              {appointments.filter((a) => a.status === "Requested").slice(0, 3).map((a) => (
                <li key={a.id}>
                  <div className="mc-appointment-main">
                    <b>{a.name}</b>
                    <p>{a.service} · {a.date} · {a.time}</p>
                  </div>
                  <div className="mc-appointment-actions">
                    <StatusPill tone="gold">Pending</StatusPill>
                    <Button variant="secondary" onClick={() => setStatus(a.id, "Confirmed")}>Accept</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Quick actions">
          <ul className="mc-list">
            <li>
              <div className="mc-appointment-main"><b>Add a new service</b><p>Describe what you offer and set your price.</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => openServiceModal(null)}>New service</Button></div>
            </li>
            <li>
              <div className="mc-appointment-main"><b>Update availability</b><p>Set your working days, hours, and blocked dates.</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Availability")}>Availability</Button></div>
            </li>
            <li>
              <div className="mc-appointment-main"><b>Edit business profile</b><p>Name, contact details, location, and photos.</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Profile")}>Profile</Button></div>
            </li>
          </ul>
        </Panel>
      </div>

      <Panel title="Your services" action={<Button variant="ghost" onClick={() => onNavigate("Services")}>Manage</Button>}>
        {services.length === 0 ? (
          <EmptyState title="No services yet" body="Add your first service so families can find and book you." action={<Button onClick={() => openServiceModal(null)}>Add service</Button>} />
        ) : (
          <ul className="mc-list">
            {services.slice(0, 4).map((s) => (
              <li key={s.id}>
                <div className="mc-appointment-main">
                  <b>{s.name}</b>
                  <p>{s.category} · {s.price}</p>
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone={s.status === "Active" ? "sage" : "neutral"}>{s.status === "Active" ? "Active" : "Paused"}</StatusPill>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );

  /* ---------------- Bookings ---------------- */

  const appointmentsPage = (
    <div className="mc-page">
      <SectionHeading
        eyebrow="BOOKING MANAGEMENT"
        title="Bookings"
        description="Review requests, confirm visits, and keep track of every family appointment."
      />
      <div className="mc-stat-grid">
        <div className="mc-stat"><span>Pending</span><b>{appointments.filter((a) => a.status === "Requested").length}</b></div>
        <div className="mc-stat"><span>Confirmed</span><b>{confirmedCount}</b></div>
        <div className="mc-stat"><span>Completed</span><b>{appointments.filter((a) => a.status === "Completed").length}</b></div>
        <div className="mc-stat"><span>Rejected</span><b>{appointments.filter((a) => a.status === "Declined").length}</b></div>
      </div>
      <Panel>
        <div className="mc-filter-row">
          {(["all", "Requested", "Confirmed", "Completed", "Declined"] as const).map((f) => (
            <button key={f} className={`mc-pill ${filter === f ? "mc-pill-active" : "mc-pill-neutral"}`} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : APPT_STATUS_LABEL[f]}
            </button>
          ))}
          <input
            className="mc-search-input"
            type="search"
            placeholder="Search by name or service…"
            value={apptSearch}
            onChange={(e) => setApptSearch(e.target.value)}
          />
        </div>
        {filteredAppointments.length === 0 ? (
          <EmptyState title="No bookings here" body="Try a different filter — new requests will appear here." />
        ) : (
          <ul className="mc-list">
            {filteredAppointments.map((a) => (
              <li key={a.id}>
                <div className="mc-appointment-main">
                  <b>{a.name}</b>
                  <p>{a.service} · {a.kind}</p>
                  <small>{a.date} · {a.time}</small>
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone={a.status === "Requested" ? "gold" : a.status === "Confirmed" ? "sage" : a.status === "Completed" ? "neutral" : "rose"}>
                    {APPT_STATUS_LABEL[a.status]}
                  </StatusPill>
                  {a.status === "Requested" && (
                    <>
                      <Button variant="secondary" onClick={() => setStatus(a.id, "Confirmed")}>Accept</Button>
                      <Button variant="ghost" onClick={() => setStatus(a.id, "Declined")}>Decline</Button>
                    </>
                  )}
                  {a.status === "Confirmed" && (
                    <>
                      <Button variant="secondary" onClick={() => setStatus(a.id, "Completed")}>Mark done</Button>
                      <Button variant="ghost" onClick={() => setStatus(a.id, "Declined")}>Cancel</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Online booking requests" action={<Button variant="ghost" onClick={() => onNavigate("Availability")}>Manage availability</Button>}>
        {providerBookings.length === 0 ? (
          <EmptyState title="No online bookings yet" body="When families book your services from Find support, requests will appear here." />
        ) : (
          <ul className="mc-list">
            {providerBookings.map((b) => (
              <li key={b.id}>
                <div className="mc-appointment-main">
                  <b>{b.serviceName}</b>
                  <p>{b.providerName} · {b.date} · {b.time}</p>
                  {b.notes && <small>“{b.notes}”</small>}
                  {b.status === "reschedule_requested" && b.proposedDate && b.proposedTime && (
                    <small style={{ color: "var(--mc-blue, #2563EB)", fontWeight: 700 }}>You proposed {b.proposedDate} at {b.proposedTime} — awaiting mother</small>
                  )}
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone={b.status === "confirmed" ? "sage" : b.status === "pending" ? "gold" : b.status === "reschedule_requested" ? "blue" : b.status === "completed" ? "neutral" : "rose"}>
                    {BOOKING_STATUS_LABEL[b.status]}
                  </StatusPill>
                  {b.status === "pending" && (
                    <>
                      <Button variant="secondary" onClick={() => setBookingStatus(b.id, "confirmed", ownerId)}>Accept</Button>
                      <Button variant="ghost" onClick={() => setBookingStatus(b.id, "rejected", ownerId)}>Decline</Button>
                      <Button variant="ghost" onClick={() => { setRescheduleFor(rescheduleFor === b.id ? null : b.id); proposalForm.reset(); }}>Propose time</Button>
                    </>
                  )}
                  {b.status === "confirmed" && (
                    <>
                      <Button variant="secondary" onClick={() => setBookingStatus(b.id, "completed", ownerId)}>Mark done</Button>
                      <Button variant="ghost" onClick={() => handleProviderCancel(b)}>Cancel</Button>
                    </>
                  )}
                  {isNoShowEligible(b) && !b.noShowReportedBy && (
                    <Button variant="ghost" onClick={() => handleProviderNoShow(b)}>Report no-show</Button>
                  )}
                </div>
                {rescheduleFor === b.id && (
                  <form className="mc-reschedule-row" onSubmit={proposalForm.handleSubmit(({ date, time }) => {
                    setBookingStatus(b.id, "reschedule_requested", ownerId, "Provider proposed a new time", { date, time });
                    setRescheduleFor(null);
                    showToast("New time proposed to the mother.");
                  })}>
                    <input type="date" className="mc-search-input" style={{ minWidth: 0, flex: "1 1 140px" }} value={propDate} onChange={(e) => setPropDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
                    <input type="time" className="mc-search-input" style={{ minWidth: 0, flex: "0 1 110px" }} value={propTime} onChange={(e) => setPropTime(e.target.value)} />
                    <Button type="submit" variant="secondary">Send proposal</Button>
                    <FormErrors errors={proposalForm.formState.errors} />
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Notice tone="info">You only see the family name and booking details needed to fulfill the visit — private health information stays with MomCare.</Notice>

      {cancelBookingTarget && (
        <div className="mc-modal-backdrop" onClick={() => setCancelBookingTarget(null)}>
          <div className="mc-modal mc-booking-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Cancel booking">
            <div className="mc-modal-head">
              <div>
                <h3>Cancel booking</h3>
                <p>{cancelBookingTarget.serviceName} · {cancelBookingTarget.date} at {cancelBookingTarget.time}</p>
              </div>
              <button type="button" className="mc-modal-close" onClick={() => setCancelBookingTarget(null)} aria-label="Close">✕</button>
            </div>
            <form className="mc-booking-form" onSubmit={cancellationForm.handleSubmit(confirmProviderCancel)}>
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
                  <b>Healthcare emergency</b>
                  <small>Emergencies are handled sensitively — no penalty applies.</small>
                </span>
              </label>
              <Notice tone="info">Cancelling frees the slot for other families. Late and last-minute cancellations are recorded for fairness.</Notice>
              <div className="mc-form-actions">
                <Button type="button" variant="ghost" onClick={() => setCancelBookingTarget(null)}>Keep booking</Button>
                <Button type="submit">Confirm cancellation</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  /* ---------------- Services ---------------- */

  const servicesPage = (
    <div className="mc-page">
      <SectionHeading
        eyebrow="YOUR OFFERINGS"
        title="My services"
        description="Services you add are reviewed by MomCare before they appear to families."
        action={<Button onClick={() => openServiceModal(null)}>Add service</Button>}
      />
      {services.length === 0 ? (
        <Panel>
          <EmptyState
            title="No services listed yet"
            body="Add your first service — describe what you offer, set a price, and MomCare will review it."
            action={<Button onClick={() => openServiceModal(null)}>Add service</Button>}
          />
        </Panel>
      ) : (
        <div className="mc-service-grid">
          {services.map((s) => (
            <Panel key={s.id} className="mc-service-card">
              <div className="mc-service-card-head">
                <StatusPill tone={s.status === "Active" ? "sage" : "neutral"}>{s.status === "Active" ? "Active" : "Paused"}</StatusPill>
                <StatusPill tone="neutral">Approved</StatusPill>
              </div>
              <h3>{s.name}</h3>
              <p className="mc-service-meta">{s.category} · {s.price}</p>
              <p className="mc-service-desc">{s.description || "A compassionate, professional service for mothers and families."}</p>
              <div className="mc-service-actions">
                <Button variant="secondary" onClick={() => openServiceModal(s)}>Edit</Button>
                <Button variant="ghost" onClick={() => toggleService(s.id)}>{s.status === "Active" ? "Pause" : "Activate"}</Button>
              </div>
            </Panel>
          ))}
        </div>
      )}
      <Notice tone="info">Only administrator-approved, active listings are eligible to appear publicly in MomCare.</Notice>

      {serviceModal.open && (
        <FormModal onClose={() => setServiceModal({ open: false, editing: null })} title={serviceModal.editing ? "Edit service" : "Add a service"}>
          <form className="mc-form" onSubmit={serviceForm.handleSubmit(saveService)}>
            <FormErrors errors={serviceForm.formState.errors} />
            <div className="mc-form-grid">
              <Field label="Service name" name="name" value={svcForm.name} onChange={(e) => serviceForm.setValue("name", e.target.value, { shouldDirty: true })} required placeholder="e.g. Postnatal home visit" />
              <Field label="Category" name="category" value={svcForm.category} onChange={(e) => serviceForm.setValue("category", e.target.value, { shouldDirty: true })} required placeholder="e.g. Maternal care" />
              <Field label="Price" name="price" value={svcForm.price} onChange={(e) => serviceForm.setValue("price", e.target.value, { shouldDirty: true })} required placeholder="e.g. ETB 850" />
            </div>
            <TextArea label="Description" name="description" value={svcForm.description} onChange={(e) => serviceForm.setValue("description", e.target.value, { shouldDirty: true })} placeholder="What does this service include? Who is it for?" rows={4} />
            <div className="mc-form-actions">
              <Button type="submit">{serviceModal.editing ? "Save changes" : "Submit for review"}</Button>
              <Button variant="secondary" onClick={() => setServiceModal({ open: false, editing: null })}>Cancel</Button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  );

  /* ---------------- Availability ---------------- */

  const availabilityPage = (
    <div className="mc-page">
      <SectionHeading
        eyebrow="YOUR WORKING RHYTHM"
        title="Availability"
        description="Set the times families can request. You stay in control of your calendar."
      />
      <div className="mc-grid-2">
        <Panel title="Working days">
          <p className="mc-page-intro">Select the days you usually welcome appointments or bookings.</p>
          <div className="mc-day-list">
            {dayOptions.map((day) => (
              <button type="button" key={day} className={`mc-day-chip ${days.includes(day) ? "is-on" : ""}`} onClick={() => toggleDay(day)}>
                {day.slice(0, 3)}
                <small>{days.includes(day) ? "Available" : "Off"}</small>
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Available times">
          <p className="mc-page-intro">Families can request a time that you have marked available.</p>
          <div className="mc-time-grid">
            {[...timeOptions, ...slots.filter((s) => !timeOptions.includes(s))].map((time) => (
              <button type="button" key={time} className={`mc-time-chip ${slots.includes(time) ? "is-on" : ""}`} onClick={() => toggleSlot(time)}>
                {time}
              </button>
            ))}
          </div>
          <div className="mc-form-actions" style={{ marginTop: 16 }}>
            <Button onClick={() => void availabilityForm.handleSubmit(() => showToast("Availability saved."))()}>Save availability</Button>
          </div>
        </Panel>
      </div>
      <Panel title="Blocked dates">
        <p className="mc-page-intro">Tap a day to block it — use this for leave, holidays, or a full day away.</p>
        <div className="mc-calendar-wrap">
          <DateCalendar selectedDates={blockedDates} onSelectDate={toggleBlockedDate} accent="#B94F78" weekStartsOn={1} />
        </div>
        {blockedDates.length > 0 && (
          <div className="mc-blocked-list">
            {blockedDates.map((d) => (
              <button type="button" key={d} className="mc-pill mc-pill-neutral" onClick={() => toggleBlockedDate(d)}>
                {new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · unblock
              </button>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );

  /* ---------------- Profile ---------------- */

  const profilePage = (
    <div className="mc-page">
      <SectionHeading
        eyebrow={business ? "BUSINESS IDENTITY" : "PROFESSIONAL IDENTITY"}
        title={business ? "Business profile" : "Professional profile"}
        description="A clear, trusted profile helps families know who they are connecting with."
        action={<StatusPill tone="sage">{verification}</StatusPill>}
      />
      {profileSaved && <Notice tone="success">Profile changes saved.</Notice>}
      <form
        className="mc-grid-2"
        onSubmit={profileForm.handleSubmit(() => {
          setProfileSaved(true);
          showToast("Profile saved.");
        })}
      >
        <FormErrors errors={profileForm.formState.errors} />
        <Panel title="Photo">
          <div className="mc-profile-banner">
            <span className="mc-profile-avatar">{person.split(" ").map((p) => p[0]).join("")}</span>
            <div>
              <StatusPill tone="sage">{verification}</StatusPill>
              <h2>{person}</h2>
              <p>{organization}</p>
            </div>
          </div>
          <label className="mc-upload">
            {business ? "Business logo or cover image" : "Profile photo"}
            <input type="file" accept="image/*" />
            <small>Choose an image · local preview only</small>
          </label>
          <Notice tone="info">
            <MiniIcon name="shield" size={14} /> Private by design — personal family records and requests are never shown on your public profile.
          </Notice>
        </Panel>
        <Panel title={business ? "Business information" : "Professional information"}>
          <div className="mc-form-grid">
            <Field label={business ? "Business name" : "Full name"} name="name" value={profileValues.name} onChange={(e) => profileForm.setValue("name", e.currentTarget.value, { shouldDirty: true })} required placeholder={business ? "Nurture Home Support" : "Dr. Meron Alem"} />
            <Field label="Contact email" name="email" type="email" value={profileValues.email} onChange={(e) => profileForm.setValue("email", e.currentTarget.value, { shouldDirty: true })} required placeholder="you@example.com" />
            <Field label="Phone number" name="phone" type="tel" value={profileValues.phone} onChange={(e) => profileForm.setValue("phone", e.currentTarget.value, { shouldDirty: true })} required placeholder="+251 911 000 000" />
            <Field label={business ? "Business category" : "Specialization"} name="category" value={profileValues.category} onChange={(e) => profileForm.setValue("category", e.currentTarget.value, { shouldDirty: true })} required placeholder={business ? "Maternal & infant care" : "Maternal health"} />
          </div>
          <div style={{ marginTop: 14 }}>
            <Field label={business ? "Business location" : "Workplace / facility"} name="location" value={profileValues.location} onChange={(e) => profileForm.setValue("location", e.currentTarget.value, { shouldDirty: true })} required placeholder="Addis Ababa, Ethiopia" />
          </div>
          <div style={{ marginTop: 14 }}>
            <TextArea
              label={business ? "About the business" : "Professional biography"}
              name="bio"
              value={profileValues.bio}
              onChange={(e) => profileForm.setValue("bio", e.currentTarget.value, { shouldDirty: true })}
              placeholder={business ? "Tell families what makes your business special…" : "Tell families about your experience and approach…"}
              rows={4}
            />
          </div>
          <div className="mc-form-actions" style={{ marginTop: 14 }}>
            <Button type="submit">Save profile</Button>
          </div>
        </Panel>
      </form>
    </div>
  );

  /* ---------------- Notifications ---------------- */

  const notificationsPage = (
    <div className="mc-page">
      <SectionHeading
        eyebrow="STAY IN THE LOOP"
        title="Notifications"
        description="Requests, reminders, and account updates gathered in one place."
        action={<Button variant="secondary" onClick={() => setReadAll(true)}>Mark all as read</Button>}
      />
      <Panel title="Recent activity">
        <ul className="mc-notification-list">
          {[
            ["New booking request", "Hana T. requested a postnatal check-in.", "8 min ago", "calendar"],
            ["Profile verification", "Your professional profile is approved and visible to families.", "Yesterday", "shield"],
            ["Upcoming reminder", "You have a family visit tomorrow at 9:00 AM.", "Yesterday", "clock"],
            ["Service update", "Lactation consultation is currently paused.", "10 Jun", "file"],
          ].map(([title, body, time, icon], index) => (
            <li key={title} className={!readAll && index < 3 ? "is-unread" : ""}>
              <span className="mc-notification-icon"><MiniIcon name={icon as "calendar" | "shield" | "clock" | "file"} size={17} /></span>
              <div className="mc-appointment-main">
                <b>{title}</b>
                <p>{body}</p>
                <small>{time}</small>
              </div>
              {!readAll && index < 3 && <i className="mc-unread-dot" aria-label="Unread" />}
            </li>
          ))}
        </ul>
      </Panel>
      <Notice tone="info">Notifications are a local preview — real email, SMS, and push delivery need backend integration.</Notice>
    </div>
  );

  /* ---------------- Settings ---------------- */

  const settingsPage = (
    <div className="mc-page">
      <SectionHeading eyebrow="ACCOUNT & ACCESS" title="Workspace settings" description="Manage your MomCare provider workspace and sign-in preferences." />
      <div className="mc-grid-2">
        <Panel title="Verification">
          <StatusPill tone="sage">{verification}</StatusPill>
          <p className="mc-page-intro" style={{ marginTop: 10 }}>
            Your workspace is marked approved. In production, only MomCare administrators can approve, reject, or suspend provider accounts.
          </p>
        </Panel>
        <Panel title="Reminders">
          <label className="mc-toggle-row">
            <span><b>Appointment reminders</b><small>Email reminders before confirmed visits.</small></span>
            <input type="checkbox" defaultChecked />
          </label>
          <label className="mc-toggle-row">
            <span><b>New request alerts</b><small>Know when a family asks to book.</small></span>
            <input type="checkbox" defaultChecked />
          </label>
        </Panel>
      </div>
      <Panel title="Sign out">
        <p className="mc-page-intro">Sign out of this workspace and return to the MomCare landing page.</p>
        <div className="mc-form-actions" style={{ marginTop: 14 }}>
          <Button variant="danger" onClick={onLogout}>Sign out</Button>
        </div>
      </Panel>
    </div>
  );

  const pageContent: Record<ProviderPage, ReactNode> = {
    Overview: overviewPage,
    Appointments: appointmentsPage,
    Services: servicesPage,
    Availability: availabilityPage,
    Profile: profilePage,
    Notifications: notificationsPage,
    Settings: settingsPage,
  };

  return (
    <>
      {pageContent[page]}
      {toast && <div className="mc-toast" role="status"><MiniIcon name="check" size={16} />{toast}</div>}
    </>
  );
}

const PROVIDER_NAV: [ProviderPage, string][] = [
  ["Overview", "home"],
  ["Appointments", "clock"],
  ["Services", "file"],
  ["Availability", "chart"],
  ["Profile", "users"],
  ["Settings", "settings"],
];

export function ProviderWorkspacePage({ providerType, section }: { providerType: ProviderType; section: string }) {
  const router = useRouter();
  const page = (section in PAGE_TITLES ? section : "Overview") as ProviderPage;
  const business = providerType === "business";
  const profileName = business ? "Meron Alem" : "Dr. Meron Alem";
  const profileDetail = business ? "Nurture Home Support · Business owner" : "Tikur Anbessa · Healthcare professional";

  const navGroups: ShellNavGroup[] = [{
    label: business ? "Business studio" : "Professional studio",
    items: PROVIDER_NAV.map(([label, icon]) => ({
      label,
      slug: label.toLowerCase().replaceAll(" ", "-"),
      icon,
      href: workspacePath("provider", "pregnancy", label, providerType),
    })),
  }];

  const typeSwitcher = (
    <div className="journey-switcher">
      <div className="journey-orbit" aria-hidden="true"><span /><i /></div>
      <label className="relative flex items-center gap-2 text-[8px] font-bold uppercase tracking-[.18em] text-[#b8bdca]">
        <MiniIcon name="users" size={12} /> Managing as
      </label>
      <select
        value={providerType}
        onChange={(event) => router.push(workspacePath("provider", "pregnancy", page, event.target.value as ProviderType))}
        className="relative mt-2 w-full bg-transparent text-[11px] font-bold text-white outline-none"
      >
        <option className="text-[#352F38]" value="professional">Healthcare professional</option>
        <option className="text-[#352F38]" value="business">Business owner</option>
      </select>
    </div>
  );

  return (
    <WorkspaceShell
      eyebrow={business ? "Business workspace" : "Provider workspace"}
      navGroups={navGroups}
      activeSlug={page.toLowerCase().replaceAll(" ", "-")}
      pageTitle={page === "Overview" ? (business ? "Business overview" : "Practice overview") : PAGE_TITLES[page]}
      topbarContext={business ? "Addis Ababa · Business workspace" : "Addis Ababa · Professional practice"}
      profileName={profileName}
      profileDetail={profileDetail}
      notificationsHref={workspacePath("provider", "pregnancy", "Notifications", providerType)}
      unreadCount={3}
      onSignOut={() => router.push("/auth/login")}
      sidebarExtra={typeSwitcher}
      scrollKey="mc-sidebar-scroll-provider"
    >
      <ProviderWorkspace
        page={page}
        providerType={providerType}
        onNavigate={(section) => router.push(workspacePath("provider", "pregnancy", section, providerType))}
        onProviderTypeChange={(next) => router.push(workspacePath("provider", "pregnancy", page, next))}
        onLogout={() => router.push("/auth/login")}
      />
    </WorkspaceShell>
  );
}
