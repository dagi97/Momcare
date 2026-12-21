"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { sharedMilestoneSchema } from "@/lib/validations/care.schema";
import { FormErrors } from "@/components/care/ui";

// MomCare Together — partner dashboard.
// Dedicated workspace for connected partners. All data comes from
// getSharedProfile(), which is permission-filtered server-side (service layer).
// Private maternal data (journal, check-ins, AI chats, notes) is never exposed.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMomCareDb, useSessionUserId, setSessionUserId } from "@/lib/momcare/store";
import { getSharedProfile, partnerCompleteReminder, partnerAddMilestone, activeCollaboratorFor } from "@/lib/momcare/collaboration";
import type { SharedProfileView } from "@/lib/momcare/collaboration";
import { formatDate, todayIso } from "@/lib/momcare/dates";
import { Panel, Button, Notice, EmptyState, Field, FormModal, ArticleCard, ArticleModal } from "@/components/care/ui";
import Cloudscape from "@/components/ui/cloudscape";
import { usePreserveScroll } from "@/lib/use-preserve-scroll";

type PartnerSection = "overview" | "appointments" | "baby" | "reminders" | "learning";

const NAV: { slug: PartnerSection; label: string; icon: string }[] = [
  { slug: "overview", label: "Journey overview", icon: "home" },
  { slug: "appointments", label: "Appointments", icon: "calendar-check" },
  { slug: "baby", label: "Baby development", icon: "baby" },
  { slug: "reminders", label: "Reminders", icon: "bell" },
  { slug: "learning", label: "Learning center", icon: "book-open" },
];

const ICON_PATHS: Record<string, ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>,
  "calendar-check": <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18" /><path d="M8 3v4M16 3v4" /><path d="m9.5 15.5 2 2 3.5-4" /></>,
  baby: <><circle cx="12" cy="7.5" r="3.5" /><path d="M6 21c0-3.8 2.7-5.8 6-5.8s6 2 6 5.8" /></>,
  bell: <><path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6s-2.8-2-2.8-8.5" /><path d="M13.7 20a2 2 0 0 1-3.4 0" /></>,
  "book-open": <><path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" /><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  heart: <path d="M12 20.5s-7.5-4.6-9.8-9.2A5.4 5.4 0 0 1 12 6.6a5.4 5.4 0 0 1 9.8 4.7c-2.3 4.6-9.8 9.2-9.8 9.2z" />,
};

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="mc-nav-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

/** Resolve the shared journey's theme from the mother's baby gender. */
function sharedTheme(view: SharedProfileView | null): "girl" | "boy" | "mixed" {
  if (!view) return "mixed";
  const bg = view.pregnancy?.babyGender;
  if (bg === "female") return "girl";
  if (bg === "male") return "boy";
  const genders = new Set(view.infants.map((i) => i.gender).filter(Boolean));
  if (genders.size === 1) return genders.has("female") ? "girl" : "boy";
  return "mixed";
}

function PermNotice({ view }: { view: SharedProfileView }) {
  const off: string[] = [];
  if (!view.permissions.pregnancyProgress) off.push("pregnancy progress");
  if (!view.permissions.appointments) off.push("appointments");
  if (!view.permissions.babyDevelopment) off.push("baby development");
  if (!view.permissions.vaccinations) off.push("vaccinations");
  if (!view.permissions.reminders) off.push("reminders");
  if (!view.permissions.babyCare) off.push("baby care details");
  if (off.length === 0) return null;
  return <Notice tone="info">{view.motherName} isn't sharing {off.join(", ")} with you right now. They can change this anytime in their settings.</Notice>;
}

function OverviewPage({ view }: { view: SharedProfileView }) {
  const journey = view.journey;
  const pregnancies = view.pregnancies.length > 0 ? view.pregnancies : (view.pregnancy ? [view.pregnancy] : []);
  return (
    <div className="mc-page">
      <PermNotice view={view} />
      {pregnancies.length > 0 && view.permissions.pregnancyProgress && (
        pregnancies.map((p) => (
          <Panel key={p.id} title={`${view.motherName}'s pregnancy`}>
            <div className="mc-stat-grid">
              <div className="mc-stat"><span>Stage</span><b>{p.stageLabel}</b></div>
              {p.gestational && <div className="mc-stat"><span>Week</span><b>{p.gestational.weeks + 1}</b><small>{p.gestational.days} days</small></div>}
              <div className="mc-stat"><span>Due date</span><b>{formatDate(p.dueDate)}</b></div>
              {p.gestational && <div className="mc-stat"><span>Days remaining</span><b>{p.gestational.daysRemaining}</b></div>}
            </div>
            {p.gestational && <div className="mc-progress-bar"><div style={{ width: `${p.gestational.progressPct}%` }} /></div>}
            {p.gestational && <p className="mc-page-intro">Trimester {p.gestational.trimester} · {p.gestational.progressPct}% of the way there.</p>}
          </Panel>
        ))
      )}
      {pregnancies.length === 0 && view.permissions.pregnancyProgress && (
        <Panel title={`${view.motherName}'s journey`}>
          <p className="mc-page-intro">
            {journey.primaryStage === "postpartum" ? " postpartum recovery" : journey.primaryStage === "infant" ? " baby care" : ""} is underway.
            {view.infants.length > 0 && ` ${view.infants.map((i) => `${i.name} (${i.ageLabel})`).join(" and ")}.`}
          </p>
        </Panel>
      )}
      {view.permissions.pregnancyProgress && pregnancies.length === 0 && view.infants.length === 0 && (
        <Panel title={`${view.motherName}'s journey`}>
          <p className="mc-page-intro">{view.motherName} is on a pregnancy-loss support pathway. MomCare shares only what they've chosen — check the Learning center for ways to support them.</p>
        </Panel>
      )}
      {view.appointments.length > 0 && (
        <Panel title="Coming up" action={<Link href="/partner/appointments" className="mc-pill mc-pill-neutral">View all</Link>}>
          <ul className="mc-list">
            {view.appointments.slice(0, 3).map((a) => (
              <li key={a.id}>
                <div className="mc-appointment-main">
                  <b>{a.title}</b>
                  <p>{formatDate(a.date)}{a.time ? ` · ${a.time}` : ""}{a.facility ? ` · ${a.facility}` : ""}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {view.reminders.filter((r) => !r.done).slice(0, 3).map((r) => (
        <Panel key={r.id} title="Reminder">
          <p className="mc-page-intro">{r.label} — {formatDate(r.dueAt.slice(0, 10))}</p>
        </Panel>
      ))}
    </div>
  );
}

function AppointmentsPage({ view }: { view: SharedProfileView }) {
  if (!view.permissions.appointments) return <EmptyState title="Not shared" body={`${view.motherName} hasn't shared appointment information with you.`} />;
  if (view.appointments.length === 0) return <EmptyState title="No upcoming appointments" body="When ${view.motherName} has appointments scheduled, they'll appear here." />;
  return (
    <div className="mc-page">
      <PermNotice view={view} />
      <Panel title={`${view.motherName}'s appointments`}>
        <ul className="mc-list">
          {view.appointments.map((a) => (
            <li key={a.id}>
              <div className="mc-appointment-main">
                <b>{a.title}</b>
                <p>{formatDate(a.date)}{a.time ? ` at ${a.time}` : ""}{a.facility ? ` · ${a.facility}` : ""}{a.providerName ? ` · ${a.providerName}` : ""}</p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function BabyPage({ view }: { view: SharedProfileView }) {
  const [article, setArticle] = useState<SharedProfileView["articles"][number] | null>(null);
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const form = useForm<z.infer<typeof sharedMilestoneSchema>>({
    resolver: zodResolver(sharedMilestoneSchema),
    defaultValues: { infantId: "", title: "", category: "other", observedDate: todayIso(), notes: "" },
  });
  const draft = form.watch();
  const [notice, setNotice] = useState("");
  const userId = useSessionUserId();

  if (!view.permissions.babyDevelopment && !view.permissions.vaccinations && !view.permissions.babyCare) {
    return <EmptyState title="Not shared" body={`${view.motherName} hasn't shared baby development information with you.`} />;
  }

  function addMilestone() {
    if (!userId) return;
    const res = partnerAddMilestone(userId, { infantId: draft.infantId, title: draft.title, category: draft.category, observedDate: draft.observedDate, notes: draft.notes });
    if (res.ok) {
      setMilestoneOpen(false);
      form.reset({ infantId: "", title: "", category: "other", observedDate: todayIso(), notes: "" });
      setNotice("Milestone added — thank you for marking this moment.");
    } else {
      setNotice(res.error ?? "Could not add the milestone.");
    }
  }

  const babyArticles = view.articles.filter((a) => a.category === "milestones" || a.category === "infant_care" || a.category === "vaccination");

  return (
    <div className="mc-page">
      <PermNotice view={view} />
      {notice && <Notice tone="success">{notice}</Notice>}
      {view.infants.length > 0 && (
        <Panel title="Baby">
          {view.infants.map((i) => (
            <div className="mc-infant-main" key={i.id}>
              <b>{i.name}</b>
              <p>{i.ageLabel}{i.gender ? ` · ${i.gender}` : ""}</p>
            </div>
          ))}
        </Panel>
      )}
      {view.permissions.babyDevelopment && view.milestones.length > 0 && (
        <Panel title="Milestones" action={view.infants.length > 0 ? <Button variant="secondary" onClick={() => setMilestoneOpen(true)}>Add milestone</Button> : undefined}>
          <ul className="mc-list">
            {view.milestones.map((m) => (
              <li key={m.id}>
                <div className="mc-appointment-main"><b>{m.title}</b><p>{m.category} · {formatDate(m.observedDate)}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {view.permissions.vaccinations && view.vaccinations.length > 0 && (
        <Panel title="Vaccinations">
          <ul className="mc-list">
            {view.vaccinations.map((v) => (
              <li key={v.id}>
                <div className="mc-appointment-main"><b>{v.vaccineName}{v.doseNumber ? ` · dose ${v.doseNumber}` : ""}</b><p>{formatDate(v.dateAdministered)}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {view.permissions.babyCare && (
        <Panel title="Recent care activity">
          {view.babyCare.feedingLogs.length + view.babyCare.sleepLogs.length + view.babyCare.diaperLogs.length === 0 && (
            <p className="mc-page-intro">No recent logs shared.</p>
          )}
          <ul className="mc-list">
            {view.babyCare.feedingLogs.slice(-3).map((f) => (
              <li key={f.id}><div className="mc-appointment-main"><b>Feeding</b><p>{f.type}{f.durationMinutes ? ` · ${f.durationMinutes} min` : ""} · {formatDate(f.dateTime.slice(0, 10))}</p></div></li>
            ))}
            {view.babyCare.sleepLogs.slice(-3).map((s) => (
              <li key={s.id}><div className="mc-appointment-main"><b>{s.isNap ? "Nap" : "Sleep"}</b><p>{formatDate(s.date)} · from {s.startTime}{s.endTime ? ` to ${s.endTime}` : ""}</p></div></li>
            ))}
            {view.babyCare.diaperLogs.slice(-3).map((d) => (
              <li key={d.id}><div className="mc-appointment-main"><b>Diaper</b><p>{d.type} · {formatDate(d.dateTime.slice(0, 10))}</p></div></li>
            ))}
          </ul>
        </Panel>
      )}
      {babyArticles.length > 0 && (
        <Panel title="Baby development resources">
          <div className="mc-article-grid">
            {babyArticles.map((a) => <ArticleCard key={a.id} article={a} onOpen={() => setArticle(a)} />)}
          </div>
        </Panel>
      )}
      {milestoneOpen && (
        <FormModal title="Add a milestone" onClose={() => setMilestoneOpen(false)}>
          <form onSubmit={form.handleSubmit(addMilestone)} className="mc-form">
            <FormErrors errors={form.formState.errors} />
            <Field label="Baby" name="infantId" value={draft.infantId} onChange={(e) => form.setValue("infantId", e.currentTarget.value, { shouldDirty: true })} required options={view.infants.map((i) => ({ value: i.id, label: i.name }))} />
            <Field label="Milestone" name="title" value={draft.title} onChange={(e) => form.setValue("title", e.currentTarget.value, { shouldDirty: true })} placeholder="e.g. First smile" required />
            <Field label="Category" name="category" value={draft.category} onChange={(e) => form.setValue("category", e.currentTarget.value as z.infer<typeof sharedMilestoneSchema>["category"], { shouldDirty: true })} options={[{ value: "motor", label: "Motor" }, { value: "language", label: "Language" }, { value: "social", label: "Social" }, { value: "cognitive", label: "Cognitive" }, { value: "other", label: "Other" }]} />
            <Field label="Date observed" name="observedDate" type="date" value={draft.observedDate} onChange={(e) => form.setValue("observedDate", e.currentTarget.value, { shouldDirty: true })} required />
            <Field label="Notes (optional)" name="notes" value={draft.notes} onChange={(e) => form.setValue("notes", e.currentTarget.value, { shouldDirty: true })} />
            <div className="mc-form-actions"><Button type="submit">Add milestone</Button></div>
          </form>
        </FormModal>
      )}
      <ArticleModal article={article} onClose={() => setArticle(null)} />
    </div>
  );
}

function RemindersPage({ view }: { view: SharedProfileView }) {
  const userId = useSessionUserId();
  const [, force] = useState(0);
  const [notice, setNotice] = useState("");

  if (!view.permissions.reminders) return <EmptyState title="Not shared" body={`${view.motherName} hasn't shared reminders with you.`} />;

  const open = view.reminders.filter((r) => !r.done);
  const done = view.reminders.filter((r) => r.done);

  function complete(id: string) {
    if (!userId) return;
    const res = partnerCompleteReminder(userId, id);
    if (res.ok) { setNotice("Marked as done — nicely helped."); force((n) => n + 1); }
    else setNotice(res.error ?? "Could not update.");
  }

  return (
    <div className="mc-page">
      <PermNotice view={view} />
      {notice && <Notice tone="success">{notice}</Notice>}
      <Panel title="Shared reminders">
        {open.length === 0 && done.length === 0 && <EmptyState title="Nothing shared" body="When your partner shares reminders, they'll show up here." />}
        <ul className="mc-list">
          {open.map((r) => (
            <li key={r.id}>
              <div className="mc-appointment-main"><b>{r.label}</b><p>Due {formatDate(r.dueAt.slice(0, 10))} · {r.kind}</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => complete(r.id)}>Mark done</Button></div>
            </li>
          ))}
          {done.map((r) => (
            <li key={r.id} className="is-done">
              <div className="mc-appointment-main"><b>{r.label}</b><p>Completed</p></div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

const LEARNING_ARTICLES = [
  { id: "learn-support-pregnancy", title: "How to support her during pregnancy", description: "Practical ways partners can help — appointments, meals, rest, and emotional presence.", category: "wellbeing" as const, content: "Support during pregnancy is mostly practical and emotional. Offer to attend appointments, help with household tasks, and listen without trying to fix. Ask what she needs rather than guessing. Small consistent help — a meal, a ride, a walk together — often matters more than grand gestures. If she's anxious or low, encourage her to talk to her provider; your steady presence is part of her care team.", sourceName: "MomCare Together guide", lastReviewed: "2026-01-01", stages: ["pregnancy" as const] },
  { id: "learn-postpartum", title: "Postpartum recovery: what partners should know", description: "Physical and emotional recovery after birth, and how to help without overstepping.", category: "postpartum" as const, content: "Recovery takes weeks to months. She may bleed for several weeks, feel exhausted, and experience big mood swings — all common. Help by taking on night feeds or chores so she can rest, watching for signs she needs more support (persistent low mood, withdrawal, overwhelming anxiety), and reminding her that asking for help is strength, not failure. Partners who learn about postpartum depression can spot warning signs early.", sourceName: "MomCare Together guide", lastReviewed: "2026-01-01", stages: ["postpartum" as const] },
  { id: "learn-newborn", title: "Newborn care basics for partners", description: "Feeding cues, safe sleep, diapering, and soothing — the essentials.", category: "infant_care" as const, content: "Newborns feed 8–12 times a day — watch for rooting and hand-to-mouth cues. Safe sleep means back-sleeping on a firm flat surface with nothing loose in the crib. Diaper changes, gentle burping after feeds, and skin-to-skin contact all help. You don't need to be an expert — being calm, present, and willing to learn is what babies need most.", sourceName: "MomCare Together guide", lastReviewed: "2026-01-01", stages: ["infant" as const] },
  { id: "learn-emotional", title: "Emotional support that actually helps", description: "How to be present for her — listening, validating, and knowing when to seek help.", category: "wellbeing" as const, content: "The best support is often simple: listen without judgment, validate her feelings, and avoid minimizing ('everyone goes through this'). Ask open questions and follow her lead. If she seems persistently sad, anxious, or talks about harming herself, gently encourage professional help — postpartum depression and anxiety are common and treatable. Your role isn't to fix everything; it's to make sure she doesn't carry it alone.", sourceName: "MomCare Together guide", lastReviewed: "2026-01-01", stages: ["pregnancy" as const, "postpartum" as const] },
];

function LearningPage({ view }: { view: SharedProfileView }) {
  const [article, setArticle] = useState<{
    id: string; title: string; description: string; category: string;
    content: string; sourceName: string; sourceUrl?: string; lastReviewed: string;
  } | null>(null);
  const shared = view.articles.filter((a) => a.category === "pregnancy" || a.category === "postpartum" || a.category === "wellbeing").slice(0, 3);
  return (
    <div className="mc-page">
      <Panel title="How to support her">
        <div className="mc-article-grid">
          {LEARNING_ARTICLES.map((a) => <ArticleCard key={a.id} article={a} onOpen={() => setArticle(a)} />)}
        </div>
      </Panel>
      {shared.length > 0 && (
        <Panel title="From MomCare's library">
          <div className="mc-article-grid">
            {shared.map((a) => <ArticleCard key={a.id} article={a} onOpen={() => setArticle(a)} />)}
          </div>
        </Panel>
      )}
      <ArticleModal article={article} onClose={() => setArticle(null)} />
    </div>
  );
}

function pageFor(section: PartnerSection, view: SharedProfileView): ReactNode {
  switch (section) {
    case "overview": return <OverviewPage view={view} />;
    case "appointments": return <AppointmentsPage view={view} />;
    case "baby": return <BabyPage view={view} />;
    case "reminders": return <RemindersPage view={view} />;
    case "learning": return <LearningPage view={view} />;
  }
}

export default function PartnerWorkspace({ section }: { section: string }) {
  const router = useRouter();
  const db = useMomCareDb();
  const userId = useSessionUserId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  const collab = userId ? activeCollaboratorFor(db, userId) : undefined;
  const view = userId ? getSharedProfile(db, userId) : null;
  const theme = sharedTheme(view);

  useEffect(() => {
    if (!userId) { router.replace("/auth/login"); return; }
    const user = db.users.find((u) => u.id === userId);
    if (!user) { setSessionUserId(null); router.replace("/auth/login"); }
  }, [userId, db.users, router]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 901px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const sidebarNavRef = usePreserveScroll("mc-sidebar-scroll-partner");

  if (!userId || !view) {
    return (
      <div className="mc-workspace" data-theme={theme}>
        <main className="mc-main">
          <div className="mc-page">
            {collab === undefined && userId
              ? <EmptyState title="No shared journey" body="You're not connected to a MomCare journey yet. If someone invited you, open their invitation link to connect." action={<Link href="/auth/login" className="mc-btn mc-btn-primary">Sign in</Link>} />
              : <p className="mc-page-intro">Loading…</p>}
          </div>
        </main>
      </div>
    );
  }

  const user = db.users.find((u) => u.id === userId);
  const current: PartnerSection = (["overview", "appointments", "baby", "reminders", "learning"] as const).includes(section as PartnerSection) ? (section as PartnerSection) : "overview";
  const pageTitle = NAV.find((n) => n.slug === current)?.label ?? "Journey overview";
  const initials = (user?.fullName ?? "P").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  function signOut() {
    setSessionUserId(null);
    router.push("/auth/login");
  }

  return (
    <div className={`mc-workspace partner-workspace ${mobileOpen ? "is-open" : ""}`} data-theme={theme}>
      <div className="mc-workspace-sky" aria-hidden="true">
        <Cloudscape
          className="absolute inset-0"
          height="100%"
          speed={0.3}
          colorBottom={theme === "boy" ? "#93C5FD" : "#F9A8D4"}
          colorMid={theme === "boy" ? "#E5F2F9" : "#F4ECE8"}
          colorTop={theme === "boy" ? "#F5F9FF" : "#F8E5EC"}
          colorBottom2={theme === "mixed" ? "#93C5FD" : undefined}
          colorMid2={theme === "mixed" ? "#E5F2F9" : undefined}
          colorTop2={theme === "mixed" ? "#F5F9FF" : undefined}
          split={theme === "mixed" ? 0.5 : undefined}
          style={{ background: "linear-gradient(180deg, #fbd0e4 0%, #e8f0fd 55%, #fdf3f6 100%)" }}
        />
      </div>
      <aside data-role="partner" className={`mc-sidebar app-sidebar overflow-hidden px-5 pb-5 pt-2 ${mobileOpen ? "is-open" : ""}`}>
        <div className="sidebar-aurora" aria-hidden="true"><span /><span /></div>
        <div className="mc-sidebar-head relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="brand-mark relative grid h-10 w-10 place-items-center rounded-[14px] bg-[#B94F78] text-[#C9829B]">
              <span className="absolute h-4 w-4 rounded-full border-[1.5px] border-current" />
              <span className="absolute translate-x-[5px] translate-y-[5px] h-2.5 w-2.5 rounded-full bg-[#C9829B]" />
            </div>
            <div className="mc-brand-text">
              <div className="font-display text-[21px] leading-none text-[#352F38]">momcare</div>
              <div className="mt-1 text-[9px] font-bold uppercase tracking-[.19em] text-[#817780]">Together</div>
            </div>
          </div>
          {!isDesktop && (
            <button className="sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><Icon name="close" size={17} /></button>
          )}
        </div>
        <div className="journey-switcher">
          <div className="journey-orbit" aria-hidden="true"><span /><i /></div>
          <label className="relative flex items-center gap-2 text-[8px] font-bold uppercase tracking-[.18em] text-[#b8bdca]">
            <Icon name="heart" size={12} /> Supporting {view.motherName}
          </label>
          <p className="mc-partner-note">You see only what {view.motherName.split(" ")[0]} has chosen to share.</p>
        </div>
        <nav className="sidebar-nav" ref={sidebarNavRef}>
          <div className="mc-nav-group">
            <p className="mc-nav-group-label">Shared journey</p>
            {NAV.map((item, i) => (
              <Link
                key={item.slug}
                href={`/partner/${item.slug}`}
                className={`nav-item ${current === item.slug ? "nav-active" : ""}`}
                style={{ "--nav-order": i } as CSSProperties}
                onClick={() => setMobileOpen(false)}
              >
                <span className="nav-icon"><Icon name={item.icon} size={16} /></span>
                <span className="nav-label">{item.label}</span>
                <span className="nav-arrow"><Icon name="arrow" size={13} /></span>
              </Link>
            ))}
          </div>
        </nav>
      </aside>
      <div className="mc-sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      <main className="mc-main">
        <header className="mc-topbar">
          {!isDesktop && (
            <button className="mc-menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
          )}
          <div className="mc-topbar-title">
            <h1>{pageTitle}</h1>
            <p>MomCare Together · {view.motherName}</p>
          </div>
          <div className="profile-dock mc-topbar-profile">
            <div className="profile-avatar">{initials}<span /></div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#B94F78]">{user?.fullName}</div>
              <div className="truncate text-[10px] text-[#956d7a]">Partner · MomCare Together</div>
            </div>
            <button type="button" className="profile-settings" onClick={signOut} aria-label="Sign out"><Icon name="logout" size={15} /></button>
          </div>
        </header>
        <div className="mc-page-content" key={current}>{pageFor(current, view)}</div>
      </main>
    </div>
  );
}
