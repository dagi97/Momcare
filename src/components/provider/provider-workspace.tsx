"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { workspacePath, type ProviderType } from "@/lib/app-routes";
import WorkspaceShell, { type ShellNavGroup } from "@/components/workspace-shell";
import DateCalendar from "@/components/ui/date-calendar";
import TimePicker from "@/components/ui/time-picker";
import { FormModal } from "@/components/care/ui";

type ProviderPage = "Overview" | "Appointments" | "Services" | "Availability" | "Profile" | "Notifications" | "Settings";
type AppointmentStatus = "Requested" | "Confirmed" | "Completed" | "Declined";
type Appointment = { id: number; name: string; service: string; date: string; time: string; kind: string; status: AppointmentStatus };
type Service = { id: number; name: string; category: string; price: string; status: "Active" | "Paused" };

const initialAppointments: Appointment[] = [
  { id: 1, name: "Hana T.", service: "Postnatal check-in", date: "Today · 11 Jun", time: "10:30 AM", kind: "In person", status: "Requested" },
  { id: 2, name: "Sara M.", service: "Lactation consultation", date: "Today · 11 Jun", time: "1:00 PM", kind: "Video call", status: "Requested" },
  { id: 3, name: "Mimi A.", service: "Pregnancy wellness visit", date: "Tomorrow · 12 Jun", time: "9:00 AM", kind: "In person", status: "Confirmed" },
  { id: 4, name: "Liya T.", service: "New-parent support", date: "Fri · 14 Jun", time: "2:30 PM", kind: "In person", status: "Confirmed" },
];

const initialServices: Service[] = [
  { id: 1, name: "Postnatal home visit", category: "Maternal care", price: "ETB 850", status: "Active" },
  { id: 2, name: "New-parent support session", category: "Family support", price: "ETB 500", status: "Active" },
  { id: 3, name: "Lactation consultation", category: "Infant feeding", price: "ETB 650", status: "Paused" },
];

const dayOptions = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const timeOptions = ["08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"];

function MiniIcon({ name, size = 18 }: { name: "arrow" | "clock" | "check" | "pin" | "plus" | "calendar" | "shield" | "spark" | "bell" | "users" | "edit" | "trash" | "heart" | "file"; size?: number }) {
  const paths = {
    arrow: <><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    plus: <><path d="M12 5v14"/><path d="M5 12h14"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    shield: <><path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></>,
    spark: <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L17 19l2.3-.7L19 16Z"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    file: <><path d="M6 2h9l4 4v16H6V2Z"/><path d="M14 2v5h5M9 13h6M9 17h6"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Status({ children, tone = "sage" }: { children: string; tone?: "sage" | "gold" | "berry" | "ink" }) {
  return <span className={`provider-status ${tone}`}>{children}</span>;
}

function SectionHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="provider-section-heading"><div><p>{eyebrow}</p><h1>{title}</h1>{description && <span>{description}</span>}</div>{action}</div>;
}

function AppointmentRow({ appointment, onAction, compact = false }: { appointment: Appointment; onAction: (id: number, status: AppointmentStatus) => void; compact?: boolean }) {
  const tone = appointment.status === "Requested" ? "gold" : appointment.status === "Declined" ? "berry" : appointment.status === "Completed" ? "ink" : "sage";
  return (
    <article className={`provider-appointment ${compact ? "compact" : ""}`}>
      <div className="provider-appt-date"><b>{appointment.date.split(" · ")[0]}</b><span>{appointment.date.split(" · ")[1] ?? ""}</span></div>
      <div className="provider-appt-person"><span className="provider-avatar">{appointment.name.split(" ").map((part) => part[0]).join("")}</span><div><b>{appointment.name}</b><small>{appointment.service}</small></div></div>
      <div className="provider-appt-time"><MiniIcon name="clock" size={14}/><span>{appointment.time}</span><small>{appointment.kind}</small></div>
      <div className="provider-appt-actions"><Status tone={tone}>{appointment.status}</Status>{appointment.status === "Requested" && <div><button className="provider-icon-button accept" onClick={() => onAction(appointment.id, "Confirmed")} aria-label={`Accept ${appointment.name}'s request`}><MiniIcon name="check" size={15}/></button><button className="provider-icon-button decline" onClick={() => onAction(appointment.id, "Declined")} aria-label={`Decline ${appointment.name}'s request`}><MiniIcon name="trash" size={14}/></button></div>}</div>
    </article>
  );
}

export default function ProviderWorkspace({ page, providerType, onNavigate, onProviderTypeChange, onLogout }: { page: string; providerType: ProviderType; onNavigate: (section: string) => void; onProviderTypeChange: (providerType: ProviderType) => void; onLogout: () => void }) {
  const business = providerType === "business";
  const noun = business ? "bookings" : "appointments";
  const person = business ? "Meron Alem" : "Dr. Meron Alem";
  const organization = business ? "Nurture Home Support" : "Tikur Anbessa · Maternal health";
  const verification = "Approved";
  const [appointments, setAppointments] = useState(initialAppointments);
  const [services, setServices] = useState(initialServices);
  const [activeFilter, setActiveFilter] = useState<"All" | "Requests" | "Upcoming" | "History">("All");
  const [days, setDays] = useState(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [slots, setSlots] = useState(["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM"]);
  const [toast, setToast] = useState("");
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [readAll, setReadAll] = useState(false);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [customSlot, setCustomSlot] = useState("");
  const [newService, setNewService] = useState({ name: "", category: "Maternal care", price: "" });

  const requests = appointments.filter((item) => item.status === "Requested");
  const upcoming = appointments.filter((item) => item.status === "Confirmed");
  const completed = appointments.filter((item) => item.status === "Completed");
  const activeServices = services.filter((item) => item.status === "Active");
  const visibleAppointments = useMemo(() => appointments.filter((item) => {
    if (activeFilter === "Requests") return item.status === "Requested";
    if (activeFilter === "Upcoming") return item.status === "Confirmed";
    if (activeFilter === "History") return item.status === "Completed" || item.status === "Declined";
    return true;
  }), [appointments, activeFilter]);

  const toggleBlockedDate = (iso: string) => {
    setBlockedDates((current) => (current.includes(iso) ? current.filter((d) => d !== iso) : [...current, iso].sort()));
  };

  const addCustomSlot = () => {
    if (!customSlot) return;
    setSlots((current) => (current.includes(customSlot) ? current : [...current, customSlot]));
    setCustomSlot("");
    showToast("Time slot added.");
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const updateAppointment = (id: number, status: AppointmentStatus) => {
    setAppointments((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    showToast(status === "Confirmed" ? "Request accepted · confirmation is ready to send." : status === "Declined" ? "Request declined." : status === "Completed" ? "Appointment marked complete." : "Appointment updated.");
  };

  const saveService = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const service = { ...newService, id: Date.now(), status: "Active" as const, price: newService.price || "Price on request" };
    setServices((items) => [service, ...items]);
    setNewService({ name: "", category: "Maternal care", price: "" });
    setShowServiceForm(false);
    showToast("Service added to your workspace. Admin review may be required to publish.");
  };

  const toggleService = (id: number) => {
    setServices((items) => items.map((item) => item.id === id ? { ...item, status: item.status === "Active" ? "Paused" : "Active" } : item));
    showToast("Service availability updated.");
  };

  const saveAvailability = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    showToast("Availability saved for your workspace.");
  };

  const goAppointments = () => onNavigate("Appointments");
  const welcome = business ? "Your business, thoughtfully managed." : "Your practice, all in one place.";

  const overview = (
    <div className="provider-page-content mc-page">
      <section className="provider-welcome">
        <div className="provider-welcome-copy"><p className="provider-eyebrow">{business ? "BUSINESS OWNER WORKSPACE" : "HEALTHCARE PROFESSIONAL WORKSPACE"}</p><h1>{welcome.split(", ")[0]}<br/><em>{welcome.split(", ").slice(1).join(", ")}</em></h1><p>Good morning, {person.split(" ")[0]}. Your care work is making a difference in families’ days.</p><div className="provider-welcome-actions"><button className="provider-primary" onClick={() => onNavigate("Services")}><MiniIcon name="plus" size={16}/> Manage services</button><button className="provider-quiet-button" onClick={goAppointments}>Open schedule <MiniIcon name="arrow" size={15}/></button></div></div>
        <div className="provider-welcome-side"><div className="provider-approval-seal"><span><MiniIcon name="shield" size={19}/></span><small>ACCOUNT STATUS</small><b>{verification}</b><i>Visible to families</i></div><div className="provider-mini-profile"><span className="provider-avatar large">{person.split(" ").map((part) => part[0]).join("")}</span><div><b>{person}</b><small>{organization}</small></div><button aria-label="Edit profile" onClick={() => onNavigate("Profile")}><MiniIcon name="edit" size={16}/></button></div></div>
        <div className="provider-welcome-ornament" aria-hidden="true"><i/><i/><i/></div>
      </section>

      <section className="provider-type-strip"><div><span className="provider-live-dot"/><span>Workspace view</span></div><label><span>Managing as</span><select aria-label="Provider workspace type" value={providerType} onChange={(event) => onProviderTypeChange(event.target.value as ProviderType)}><option value="professional">Healthcare professional</option><option value="business">Business owner</option></select></label><p>Sample dashboard data · private family records are not shown here.</p></section>

      <section className={`provider-stat-grid ${business ? "business-stats" : ""}`} aria-label={`${business ? "Booking" : "Appointment"} summary`}>
        <article className="provider-stat-card"><span className="provider-stat-icon green"><MiniIcon name="calendar"/></span><div><small>Total {noun}</small><b>{business ? "148" : "96"}</b><span>+12% this month</span></div><i className="provider-stat-spark spark-green"/></article>
        <article className="provider-stat-card"><span className="provider-stat-icon gold"><MiniIcon name="clock"/></span><div><small>Upcoming</small><b>{upcoming.length + 6}</b><span>Next · Today, 10:30</span></div><i className="provider-stat-spark spark-gold"/></article>
        <article className="provider-stat-card"><span className="provider-stat-icon rose"><MiniIcon name="bell"/></span><div><small>Pending requests</small><b>{requests.length}</b><span>Needs your attention</span></div><span className="provider-stat-pulse"/></article>
        <article className="provider-stat-card"><span className="provider-stat-icon ink"><MiniIcon name="check"/></span><div><small>Completed</small><b>{completed.length + 82}</b><span>Families supported</span></div><i className="provider-stat-spark spark-ink"/></article>
        {business && <article className="provider-stat-card"><span className="provider-stat-icon sage"><MiniIcon name="users"/></span><div><small>Active services</small><b>{activeServices.length}</b><span>Listed on MomCare</span></div><i className="provider-stat-spark spark-green"/></article>}
      </section>

      <section className="provider-dashboard-grid">
        <div className="provider-panel provider-request-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">YOUR INBOX</p><h2>New {business ? "booking" : "appointment"} requests</h2></div><button className="provider-text-link" onClick={goAppointments}>View all <MiniIcon name="arrow" size={15}/></button></div>
          {requests.length ? <div className="provider-request-list">{requests.slice(0, 3).map((appointment) => <AppointmentRow key={appointment.id} appointment={appointment} onAction={updateAppointment} compact/>)}</div> : <div className="provider-empty-state"><span><MiniIcon name="check" size={18}/></span><b>All caught up</b><small>New requests will appear here.</small></div>}
        </div>
        <div className="provider-panel provider-agenda-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">UP NEXT</p><h2>Today’s rhythm</h2></div><button className="provider-date-button"><MiniIcon name="calendar" size={14}/> 11 Jun</button></div><div className="provider-agenda-track">{appointments.filter((item) => item.status === "Confirmed").slice(0, 3).map((item) => <div className="provider-agenda-item" key={item.id}><time>{item.time}</time><i/><div><b>{item.service}</b><small>{item.name} · {item.kind}</small></div><button aria-label={`Complete ${item.name}'s appointment`} onClick={() => updateAppointment(item.id, "Completed")}><MiniIcon name="check" size={14}/></button></div>)}</div><button className="provider-agenda-link" onClick={goAppointments}>Open full schedule <MiniIcon name="arrow" size={14}/></button></div>
      </section>

      <section className="provider-panel provider-services-preview"><div className="provider-panel-head"><div><p className="provider-eyebrow">YOUR OFFERINGS</p><h2>Services families can book</h2></div><button className="provider-text-link" onClick={() => onNavigate("Services")}>Manage services <MiniIcon name="arrow" size={15}/></button></div><div className="provider-service-grid">{activeServices.slice(0, 3).map((service, index) => <article className="provider-service-tile" key={service.id}><span className={`provider-service-art art-${index+1}`}><MiniIcon name={index === 0 ? "heart" : index === 1 ? "users" : "spark"} size={20}/></span><div><small>{service.category}</small><b>{service.name}</b><span>{service.price} <i>·</i> <Status tone="sage">{service.status}</Status></span></div><button aria-label={`Edit ${service.name}`} onClick={() => onNavigate("Services")}><MiniIcon name="edit" size={15}/></button></article>)}<button className="provider-add-service" onClick={() => { onNavigate("Services"); setShowServiceForm(true); }}><span><MiniIcon name="plus"/></span><b>Add a service</b><small>Grow your care offering</small></button></div></section>
      <div className="provider-sample-note"><MiniIcon name="shield" size={15}/><span>MomCare keeps provider workspaces separate from private mother and baby journals. Dashboard examples are sample data.</span></div>
    </div>
  );

  const appointmentsPage = (
    <div className="provider-page-content mc-page">
      <SectionHeading eyebrow={business ? "BOOKING DESK · ADDIS ABABA" : "CARE CALENDAR · ADDIS ABABA"} title={business ? "Bookings & visits" : "Appointments"} description={`Keep every family conversation ${business ? "and booking" : "clear, considerate, and on schedule"}.`} action={<button className="provider-primary" onClick={() => showToast("New appointment requests arrive through your MomCare listing.")}><MiniIcon name="plus" size={16}/> {business ? "Booking settings" : "Appointment settings"}</button>} />
      <section className="provider-stat-grid compact-stats"><article className="provider-stat-card"><div><small>Pending requests</small><b>{requests.length}</b><span>Respond when you can</span></div></article><article className="provider-stat-card"><div><small>Upcoming</small><b>{upcoming.length}</b><span>Confirmed in your calendar</span></div></article><article className="provider-stat-card"><div><small>Completed</small><b>{completed.length}</b><span>This care record</span></div></article></section>
      <section className="provider-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">BOOKING CALENDAR</p><h2>Month view</h2></div></div><DateCalendar accent="#DB2777" weekStartsOn={1} className="max-w-none!"/></section>
      <section className="provider-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">SCHEDULE MANAGEMENT</p><h2>Requests & {business ? "bookings" : "appointments"}</h2></div><div className="provider-filter-tabs">{(["All", "Requests", "Upcoming", "History"] as const).map((filter) => <button className={activeFilter === filter ? "active" : ""} key={filter} onClick={() => setActiveFilter(filter)}>{filter}{filter === "Requests" && <i>{requests.length}</i>}</button>)}</div></div><div className="provider-table-head"><span>FAMILY</span><span>DATE & TIME</span><span>STATUS / ACTION</span></div><div className="provider-request-list full">{visibleAppointments.length ? visibleAppointments.map((appointment) => <AppointmentRow key={appointment.id} appointment={appointment} onAction={updateAppointment}/>) : <div className="provider-empty-state"><span><MiniIcon name="calendar" size={18}/></span><b>No {activeFilter.toLowerCase()} items</b><small>Try another view or check back later.</small></div>}</div></section>
      <div className="provider-sample-note"><MiniIcon name="shield" size={15}/><span>Booking and appointment examples are synthetic. Secure scheduling and messaging require a connected backend.</span></div>
    </div>
  );

  const servicesPage = (
    <div className="provider-page-content mc-page">
      <SectionHeading eyebrow="CARE OFFERINGS" title="Services" description="Keep your listings useful, accurate, and easy for families to understand." action={<button className="provider-primary" onClick={() => setShowServiceForm(true)}><MiniIcon name="plus" size={16}/>Add a service</button>} />
      {showServiceForm && <FormModal title="Add a service" onClose={() => setShowServiceForm(false)}><form className="provider-service-form" onSubmit={saveService}><div><p className="provider-eyebrow">NEW LISTING</p><h2>Describe a service</h2></div><label>Service name<input value={newService.name} onChange={(event) => setNewService((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Postnatal home visit" required/></label><div className="provider-form-two"><label>Category<select value={newService.category} onChange={(event) => setNewService((current) => ({ ...current, category: event.target.value }))}><option>Maternal care</option><option>Infant care</option><option>Family support</option><option>Nutrition</option><option>Education</option></select></label><label>Price (ETB)<input value={newService.price} onChange={(event) => setNewService((current) => ({ ...current, price: event.target.value }))} placeholder="Optional" inputMode="decimal"/></label></div><label>Service description<textarea placeholder="What can families expect?" rows={3}/></label><label className="provider-upload">Service image or supporting document<input type="file" accept="image/*,.pdf"/><small>Local preview only. Files are not uploaded or saved.</small></label></form><div className="provider-form-actions"><span>New public listings may require administrator review.</span><button className="provider-primary" onClick={() => saveService()}>Save service <MiniIcon name="arrow" size={15}/></button><button className="provider-secondary-small" onClick={() => setShowServiceForm(false)}>Cancel</button></div></FormModal>}
      <section className="provider-service-list">{services.map((service, index) => <article className="provider-service-row" key={service.id}><span className={`provider-service-art art-${index % 3 + 1}`}><MiniIcon name={index % 2 ? "spark" : "heart"} size={21}/></span><div className="provider-service-info"><div><small>{service.category}</small><Status tone={service.status === "Active" ? "sage" : "gold"}>{service.status}</Status></div><h2>{service.name}</h2><p>{business ? "Family-focused service · Addis Ababa" : "Professional care · In person or video"}</p></div><b className="provider-service-price">{service.price}</b><div className="provider-service-actions"><button className="provider-secondary-small" onClick={() => showToast("Service editor opened in preview mode.")}><MiniIcon name="edit" size={14}/> Edit</button><button className="provider-secondary-small" onClick={() => toggleService(service.id)}>{service.status === "Active" ? "Pause" : "Activate"}</button></div></article>)}</section>
      <div className="provider-sample-note"><MiniIcon name="shield" size={15}/><span>Only administrator-approved, active listings are eligible to appear publicly in MomCare.</span></div>
    </div>
  );

  const availabilityPage = (
    <div className="provider-page-content mc-page">
      <SectionHeading eyebrow="YOUR WORKING RHYTHM" title="Availability" description="Set the times families can request. You stay in control of your calendar." />
      <form className="provider-availability-grid" onSubmit={saveAvailability}><section className="provider-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">WORKING DAYS</p><h2>Choose your days</h2></div><Status tone="sage">{`${days.length} days active`}</Status></div><p className="provider-supporting-copy">Select the days you usually welcome appointments or bookings.</p><div className="provider-day-list">{dayOptions.map((day) => <label className={days.includes(day) ? "selected" : ""} key={day}><input type="checkbox" checked={days.includes(day)} onChange={(event) => setDays((current) => event.target.checked ? [...current, day] : current.filter((item) => item !== day))}/><span>{day.slice(0, 3)}</span><i>{days.includes(day) ? "Available" : "Off"}</i></label>)}</div><div className="provider-date-field"><p className="provider-eyebrow">BLOCKED DATES</p><DateCalendar selectedDates={blockedDates} onSelectDate={toggleBlockedDate} accent="#DB2777" weekStartsOn={1} className="max-w-none!"/><small>Tap a day to block it — use this for leave, holidays, or a full day away.</small>{blockedDates.length > 0 && <div className="provider-blocked-list">{blockedDates.map((d) => <button type="button" key={d} onClick={() => toggleBlockedDate(d)}>{new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · unblock</button>)}</div>}</div></section><section className="provider-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">TIME WINDOWS</p><h2>Available slots</h2></div><span className="provider-timezone">EAT · Addis Ababa</span></div><p className="provider-supporting-copy">Families can request a time that you have marked available.</p><div className="provider-time-grid">{[...timeOptions, ...slots.filter((s) => !timeOptions.includes(s))].map((time) => <label className={slots.includes(time) ? "selected" : ""} key={time}><input type="checkbox" checked={slots.includes(time)} onChange={(event) => setSlots((current) => event.target.checked ? [...current, time] : current.filter((item) => item !== time))}/><MiniIcon name="clock" size={14}/>{time}</label>)}</div><div className="provider-custom-slot"><TimePicker value={customSlot} onChange={setCustomSlot} defaultToCurrent={false} showCurrentTimeButton={false}/><button type="button" className="provider-secondary-small" onClick={addCustomSlot} disabled={!customSlot}><MiniIcon name="plus" size={14}/> Add slot</button></div><div className="provider-slot-summary"><MiniIcon name="spark" size={16}/><span><b>{slots.length} time slots enabled</b><small>Changes apply to new requests only.</small></span></div></section><div className="provider-availability-submit"><p><MiniIcon name="shield" size={15}/> Your availability is only shared with families looking to book.</p><button className="provider-primary" type="submit">Save availability <MiniIcon name="arrow" size={15}/></button></div></form>
    </div>
  );

  const profilePage = (
    <div className="provider-page-content mc-page">
      <SectionHeading eyebrow={business ? "BUSINESS IDENTITY" : "PROFESSIONAL IDENTITY"} title={business ? "Business profile" : "Professional profile"} description="A clear, trusted profile helps families know who they are connecting with." action={<Status tone="sage">{`${verification} · verified`}</Status>} />
      <form className="provider-profile-grid" onSubmit={(event) => { event.preventDefault(); setProfileSaved(true); showToast("Profile changes saved in this preview."); }}><section className="provider-panel provider-profile-card"><div className="provider-profile-banner"><span className="provider-avatar xl">{person.split(" ").map((part) => part[0]).join("")}</span><div><Status tone="sage">{verification}</Status><h2>{person}</h2><p>{organization}</p></div></div><label className="provider-upload profile-upload">{business ? "Business logo or cover image" : "Profile photo"}<input type="file" accept="image/*"/><small>Choose an image · local preview only</small></label><div className="provider-profile-security"><MiniIcon name="shield" size={18}/><span><b>Private by design</b><small>Personal family records and requests are never shown on your public profile.</small></span></div></section><section className="provider-panel provider-profile-form"><div className="provider-panel-head"><div><p className="provider-eyebrow">PUBLIC PROFILE</p><h2>{business ? "Business information" : "Professional information"}</h2></div></div><div className="provider-form-two"><label>{business ? "Business name" : "Full name"}<input defaultValue={business ? "Nurture Home Support" : "Dr. Meron Alem"} required/></label><label>Contact email<input type="email" defaultValue="meron@example.com" required/></label><label>Phone number<input type="tel" defaultValue="+251 911 000 000" required/></label><label>{business ? "Business category" : "Specialization"}<input defaultValue={business ? "Maternal & infant care" : "Maternal health"} required/></label><label className="wide">{business ? "Business location" : "Workplace / facility"}<input defaultValue="Addis Ababa, Ethiopia" required/></label><label className="wide">{business ? "About the business" : "Professional biography"}<textarea rows={4} defaultValue={business ? "Practical, compassionate support for mothers and families through pregnancy, recovery, and a baby’s first years." : "Healthcare professional supporting mothers and families through pregnancy, postpartum recovery, and infant care."}/></label><label className="provider-upload wide">{business ? "Verification documents" : "Qualifications & credentials"}<input type="file" accept=".pdf,.png,.jpg,.jpeg" multiple/><small>Documents stay private and are reviewed by MomCare administrators.</small></label></div><div className="provider-form-actions"><span>{profileSaved ? "Your profile changes are saved in this preview." : "Last updated · 10 Jun 2026"}</span><button className="provider-primary" type="submit">Save profile <MiniIcon name="check" size={15}/></button></div></section></form>
    </div>
  );

  const notificationsPage = (
    <div className="provider-page-content mc-page"><SectionHeading eyebrow="STAY IN THE LOOP" title="Notifications" description="Requests, reminders, and account updates gathered in one place." action={<button className="provider-secondary-small" onClick={() => setReadAll(true)}>Mark all as read</button>} /><section className="provider-panel"><div className="provider-panel-head"><div><p className="provider-eyebrow">RECENT ACTIVITY</p><h2>Your updates</h2></div><Status tone="gold">{readAll ? "All caught up" : "3 new"}</Status></div><div className="provider-notification-list">{[["New appointment request","Hana T. requested a postnatal check-in.","8 min ago","calendar"],["Profile verification","Your professional profile is approved and visible to families.","Yesterday","shield"],["Upcoming reminder","You have a family visit tomorrow at 9:00 AM.","Yesterday","clock"],["Service update","Lactation consultation is currently paused.","10 Jun","file"]].map(([title,body,time,icon], index) => <article className={`provider-notification ${!readAll && index < 3 ? "unread" : ""}`} key={title}><span className={`provider-notification-icon icon-${index}`}><MiniIcon name={icon as "calendar" | "shield" | "clock" | "file"} size={17}/></span><div><b>{title}</b><p>{body}</p><small>{time}</small></div>{!readAll && index < 3 && <i aria-label="Unread"/>}</article>)}</div></section><div className="provider-sample-note"><MiniIcon name="bell" size={15}/><span>Notifications are a local UI preview. Real email, SMS, and push delivery need backend integration.</span></div></div>
  );

  const settingsPage = (
    <div className="provider-page-content mc-page"><SectionHeading eyebrow="ACCOUNT & ACCESS" title="Workspace settings" description="Manage your MomCare provider workspace and secure sign-in preferences."/><section className="provider-settings-grid"><article className="provider-panel"><span className="provider-stat-icon green"><MiniIcon name="shield"/></span><p className="provider-eyebrow">VERIFICATION</p><h2>Account in good standing</h2><p className="provider-supporting-copy">Your demo workspace is marked approved. In production, only MomCare administrators can approve, reject, or suspend provider accounts.</p><Status tone="sage">{verification}</Status></article><article className="provider-panel"><span className="provider-stat-icon gold"><MiniIcon name="bell"/></span><p className="provider-eyebrow">REMINDERS</p><h2>Keep your day in view</h2><label className="provider-setting-toggle"><span><b>Appointment reminders</b><small>Email reminders before confirmed visits.</small></span><input type="checkbox" defaultChecked/></label><label className="provider-setting-toggle"><span><b>New request alerts</b><small>Know when a family asks to book.</small></span><input type="checkbox" defaultChecked/></label></article></section><section className="provider-panel provider-logout-panel"><div><p className="provider-eyebrow">DONE FOR TODAY?</p><h2>Keep your workspace private</h2><p className="provider-supporting-copy">Sign out of this local demo and return to MomCare’s landing page.</p></div><button className="provider-logout-button" onClick={onLogout}>Sign out <MiniIcon name="arrow" size={15}/></button></section></div>
  );

  const pageContent: Record<ProviderPage, ReactNode> = { Overview: overview, Appointments: appointmentsPage, Services: servicesPage, Availability: availabilityPage, Profile: profilePage, Notifications: notificationsPage, Settings: settingsPage };
  return <>{pageContent[(page in pageContent ? page : "Overview") as ProviderPage]}{toast && <div className="provider-toast" role="status"><MiniIcon name="check" size={16}/>{toast}</div>}</>;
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
  const page = (section in { Overview: 1, Appointments: 1, Services: 1, Availability: 1, Profile: 1, Notifications: 1, Settings: 1 } ? section : "Overview") as ProviderPage;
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
        <option className="text-[#3A1430]" value="professional">Healthcare professional</option>
        <option className="text-[#3A1430]" value="business">Business owner</option>
      </select>
    </div>
  );

  return (
    <WorkspaceShell
      eyebrow={business ? "Business workspace" : "Provider workspace"}
      navGroups={navGroups}
      activeSlug={page.toLowerCase().replaceAll(" ", "-")}
      pageTitle={page === "Overview" ? (business ? "Business overview" : "Practice overview") : page}
      topbarContext={business ? "Addis Ababa · Business workspace" : "Addis Ababa · Professional practice"}
      profileName={profileName}
      profileDetail={profileDetail}
      onSignOut={() => router.push("/auth/login")}
      sidebarExtra={typeSwitcher}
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
