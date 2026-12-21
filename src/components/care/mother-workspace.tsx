"use client";

// Mother-side workspace shell: stage-aware sidebar + page router.
// Reads the mother's journey from the store and shows only relevant sections.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMomCareDb, useSessionUserId, setSessionUserId } from "@/lib/momcare/store";
import { getMotherJourney } from "@/lib/momcare/stage";
import { useMomCareTheme } from "@/lib/momcare/theme";
import { setDemoStage, DEMO_EMAIL } from "@/lib/momcare/demo";
import type { JourneyStage } from "@/lib/momcare/types";
import PregnancyDashboard from "./pregnancy-dashboard";
import PregnancyTimeline from "./pregnancy-timeline";
import AppointmentsPage from "./appointments-page";
import HealthLogsPage from "./health-logs-page";
import PostpartumDashboard from "./postpartum-dashboard";
import JournalPage from "./journal-page";
import CheckInsPage from "./checkins-page";
import SelfCarePage from "./selfcare-page";
import LossSupportPage from "./loss-support-page";
import BabyDashboard from "./baby-dashboard";
import JourneysPage from "./journeys-page";
import InfantProfilePage from "./infant-profile-page";
import FeedingPage from "./feeding-page";
import SleepPage from "./sleep-page";
import DiaperPage from "./diaper-page";
import GrowthPage from "./growth-page";
import VaccinationPage from "./vaccination-page";
import MilestonesPage from "./milestones-page";
import AICompanionPage from "./ai-companion-page";
import SupportDirectoryPage from "./support-directory-page";
import FacilitiesDirectoryPage from "./facilities-directory-page";
import MyBookingsPage from "./my-bookings-page";
import LearnPage from "./learn-page";
import NotificationsPage from "./notifications-page";
import ProfilePage from "./profile-page";
import SettingsPage from "./settings-page";
import Cloudscape from "@/components/ui/cloudscape";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MotherDashboardHero from "./mother-dashboard-hero";
import JourneyOverviewPanel from "./journey-overview-panel";
import MomCareGuide from "@/components/guide/MomCareGuide";
import { usePreserveScroll } from "@/lib/use-preserve-scroll";

type NavItem = { label: string; slug: string; icon: string };
type NavGroup = { label: string; items: NavItem[] };

const NAV: Record<JourneyStage, NavGroup> = {
  pregnancy: {
    label: "Pregnancy",
    items: [
      { label: "Dashboard", slug: "today", icon: "home" },
      { label: "Pregnancy timeline", slug: "pregnancy", icon: "calendar" },
      { label: "Appointments", slug: "appointments", icon: "calendar-check" },
      { label: "Health logs", slug: "health-logs", icon: "activity" },
    ],
  },
  postpartum: {
    label: "Postpartum",
    items: [
      { label: "Dashboard", slug: "today", icon: "home" },
      { label: "Wellbeing journal", slug: "journal", icon: "pen" },
      { label: "Check-ins", slug: "checkins", icon: "check-circle" },
      { label: "Self-care", slug: "selfcare", icon: "leaf" },
    ],
  },
  infant: {
    label: "Baby care",
    items: [
      { label: "Baby dashboard", slug: "baby", icon: "baby" },
      { label: "Feeding", slug: "feeding", icon: "bottle" },
      { label: "Sleep", slug: "sleep", icon: "moon" },
      { label: "Diapers", slug: "diapers", icon: "droplet" },
      { label: "Growth", slug: "growth", icon: "trending" },
      { label: "Vaccinations", slug: "vaccinations", icon: "shield" },
      { label: "Milestones", slug: "milestones", icon: "flag" },
      { label: "Baby profile", slug: "baby-profile", icon: "user" },
    ],
  },
  loss_support: {
    label: "Support",
    items: [
      { label: "Support space", slug: "loss-support", icon: "heart" },
      { label: "Wellbeing journal", slug: "journal", icon: "pen" },
    ],
  },
};

const BABY_NAV: NavItem[] = [
  { label: "Baby dashboard", slug: "baby", icon: "baby" },
  { label: "Feeding", slug: "feeding", icon: "bottle" },
  { label: "Sleep", slug: "sleep", icon: "moon" },
  { label: "Diapers", slug: "diapers", icon: "droplet" },
  { label: "Growth", slug: "growth", icon: "trending" },
  { label: "Vaccinations", slug: "vaccinations", icon: "shield" },
  { label: "Milestones", slug: "milestones", icon: "flag" },
  { label: "Baby profile", slug: "baby-profile", icon: "user" },
];

const BABY_SLUGS = new Set(BABY_NAV.map((n) => n.slug));

const EXPLORE_NAV: NavItem[] = [
  { label: "My journeys", slug: "journeys", icon: "heart" },
  { label: "AI companion", slug: "ask-nurture-ai", icon: "sparkles" },
  { label: "Learn & explore", slug: "library", icon: "book-open" },
];

const FIND_SUPPORT_NAV: NavItem[] = [
  { label: "Healthcare facilities", slug: "find-facilities", icon: "pin" },
  { label: "Healthcare professionals", slug: "find-professionals", icon: "users" },
  { label: "Maternal services", slug: "find-maternal-services", icon: "heart" },
  { label: "Baby & child services", slug: "find-baby-services", icon: "baby" },
  { label: "My bookings", slug: "my-bookings", icon: "calendar-check" },
];

const ACCOUNT_NAV: NavItem[] = [
  { label: "Settings", slug: "profile", icon: "user" },
];

const STAGE_ORDER: JourneyStage[] = ["pregnancy", "postpartum", "infant", "loss_support"];

function stageSlug(stage: JourneyStage): string {
  return stage === "loss_support" ? "loss" : stage === "infant" ? "postpartum" : stage;
}

function stageLabel(stage: JourneyStage): string {
  return stage === "pregnancy" ? "Pregnancy" : stage === "postpartum" ? "Postpartum" : stage === "infant" ? "Baby care" : "Support";
}

const ICON_PATHS: Record<string, ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18" /><path d="M8 3v4M16 3v4" /></>,
  "calendar-check": <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18" /><path d="M8 3v4M16 3v4" /><path d="m9.5 15.5 2 2 3.5-4" /></>,
  activity: <path d="M3 12h4l2.5-7 4 14 2.5-7H21" />,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
  "book-open": <><path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" /><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" /></>,
  pen: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
  "check-circle": <><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  leaf: <><path d="M5 19C5 9 12 4 20 4c0 8-5 15-15 15z" /><path d="M5 19c3-5 7-8 11-9" /></>,
  heart: <path d="M12 20.5s-7.5-4.6-9.8-9.2A5.4 5.4 0 0 1 12 6.6a5.4 5.4 0 0 1 9.8 4.7c-2.3 4.6-9.8 9.2-9.8 9.2z" />,
  baby: <><circle cx="12" cy="7.5" r="3.5" /><path d="M6 21c0-3.8 2.7-5.8 6-5.8s6 2 6 5.8" /></>,
  bottle: <><path d="M9 3h6v3.5l1.8 3.2v9.8a2 2 0 0 1-2 2H9.2a2 2 0 0 1-2-2v-9.8L9 6.5z" /><path d="M7.5 13h9" /><path d="M10 3v2.5M14 3v2.5" /></>,
  moon: <path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" />,
  droplet: <path d="M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" />,
  trending: <><path d="m3.5 17 6-6 4 4 7-7.5" /><path d="M15.5 7.5H21V13" /></>,
  shield: <><path d="M12 3 4.5 6v5.2c0 4.9 3.2 8.3 7.5 9.8 4.3-1.5 7.5-4.9 7.5-9.8V6z" /><path d="m9 11.8 2.2 2.2 4-4.4" /></>,
  flag: <><path d="M5.5 21V4" /><path d="M5.5 4.5h11.8l-2.6 4 2.6 4H5.5" /></>,
  sparkles: <><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1" /></>,
  pin: <><path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  arrow: <><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></>,
  bell: <><path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6s-2.8-2-2.8-8.5" /><path d="M13.7 20a2 2 0 0 1-3.4 0" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6" /></>,
  sliders: <><path d="M4 7.5h9M17.5 7.5H20M4 16.5h3M11.5 16.5H20" /><circle cx="15.5" cy="7.5" r="2" /><circle cx="9.5" cy="16.5" r="2" /></>,
};

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="mc-nav-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

function pageFor(stage: JourneyStage, slug: string): ReactNode {
  switch (slug) {
    case "today": return <div className="mc-page"><JourneyOverviewPanel /><MotherDashboardHero /></div>;
    case "pregnancy": return <PregnancyTimeline />;
    case "appointments": return <AppointmentsPage />;
    case "health-logs": return <HealthLogsPage />;
    case "journal": return <JournalPage />;
    case "checkins": return <CheckInsPage />;
    case "selfcare": return <SelfCarePage />;
    case "loss-support": return <LossSupportPage />;
    case "baby": return <BabyDashboard />;
    case "feeding": return <FeedingPage />;
    case "sleep": return <SleepPage />;
    case "diapers": return <DiaperPage />;
    case "growth": return <GrowthPage />;
    case "vaccinations": return <VaccinationPage />;
    case "milestones": return <MilestonesPage />;
    case "baby-profile": return <InfantProfilePage />;
    case "journeys": return <JourneysPage />;
    case "ask-nurture-ai": return <AICompanionPage />;
    case "find-support":
    case "find-facilities": return <FacilitiesDirectoryPage />;
    case "find-professionals": return <SupportDirectoryPage kind="professional" />;
    case "find-maternal-services": return <SupportDirectoryPage kind="maternal_service" />;
    case "find-baby-services": return <SupportDirectoryPage kind="baby_service" />;
    case "my-bookings": return <MyBookingsPage />;
    case "library": return <LearnPage />;
    case "notifications": return <NotificationsPage />;
    case "profile":
    case "settings": return <div className="mc-page"><ProfilePage /><SettingsPage /></div>;
    default: return <PregnancyDashboard />;
  }
}

function IntroOverlay({ leaving, onDone }: { leaving: boolean; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className={`mc-intro ${leaving ? "is-leaving" : ""}`} aria-hidden="true">
      <div className="mc-intro-inner">
        <div className="mc-intro-mark">
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" opacity=".25" />
            <path d="M24 12c-5 0-9 3.6-9 8.2 0 3 1.6 5.4 3.4 7.1.9.8 1.4 1.9 1.4 3.1V34h8.4v-3.6c0-1.2.5-2.3 1.4-3.1 1.8-1.7 3.4-4.1 3.4-7.1 0-4.6-4-8.2-9-8.2z" fill="currentColor" opacity=".9" />
            <path d="M20 36h8" stroke="#fbf5f7" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="mc-intro-word">MomCare</h1>
        <p className="mc-intro-tag">Care for every stage of motherhood</p>
        <div className="mc-intro-line"><span /></div>
      </div>
    </div>
  );
}

export default function MotherWorkspace({ stage: routeStage, section }: { stage: string; section: string }) {
  const router = useRouter();
  const db = useMomCareDb();
  const theme = useMomCareTheme();
  const userId = useSessionUserId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [navView, setNavView] = useState<"postpartum" | "baby" | "both">(() => {
    if (typeof window === "undefined") return "both";
    const saved = sessionStorage.getItem("mc-nav-view");
    return saved === "postpartum" || saved === "baby" ? saved : "both";
  });
  const [navAnimate] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("mc-nav-animate") !== "1";
  });
  const [intro, setIntro] = useState<"idle" | "show" | "leave" | "done">("idle");

  useEffect(() => {
    if (!userId) {
      router.replace("/auth/login");
      return;
    }
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      setSessionUserId(null);
      router.replace("/auth/login");
    }
  }, [userId, db.users, router]);

  // Intro shows once per login (flag set by auth flows), never on refresh/navigation.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("mc-intro") === "1") {
      sessionStorage.removeItem("mc-intro");
      setIntro("show");
    } else {
      setIntro("done");
    }
  }, []);

  useEffect(() => {
    if (intro !== "show") return;
    const t = setTimeout(() => setIntro("leave"), 1500);
    return () => clearTimeout(t);
  }, [intro]);

  useEffect(() => {
    try {
      sessionStorage.setItem("mc-nav-animate", "1");
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 901px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("mc-sidebar-collapsed") === "1");
    } catch { /* ignore */ }
  }, []);

  const sidebarNavRef = usePreserveScroll("mc-sidebar-scroll-care");

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem("mc-sidebar-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  }

  if (!userId) return null;
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;

  const journey = getMotherJourney(db, userId);
  const displayName = db.motherProfiles.find((p) => p.userId === userId)?.displayName || user.fullName;

  const visibleStages = STAGE_ORDER.filter((s) => journey.stages.includes(s));
  const stageNav = visibleStages.map((s) => NAV[s]);
  const allNavItems = [...stageNav.flatMap((g) => g.items), ...EXPLORE_NAV, ...FIND_SUPPORT_NAV, ...ACCOUNT_NAV];

  const currentSlug = section;
  const isShared = [...EXPLORE_NAV, ...FIND_SUPPORT_NAV, ...ACCOUNT_NAV].some((n) => n.slug === currentSlug);
  const stageForPage: JourneyStage = isShared
    ? journey.primaryStage
    : (visibleStages.find((s) => NAV[s].items.some((n) => n.slug === currentSlug)) ?? journey.primaryStage);

  const unreadCount = db.notifications.filter((n) => n.userId === userId && !n.read).length;
  const pageTitle = allNavItems.find((n) => n.slug === currentSlug)?.label ?? "Dashboard";
  const stageIndex = Math.max(0, visibleStages.indexOf(journey.primaryStage));
  const initials = displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  function signOut() {
    setSessionUserId(null);
    sessionStorage.removeItem("mc-intro");
    router.push("/auth/login");
  }

  function navLink(item: NavItem, stage: JourneyStage, keyPrefix: string, order: number) {
    const badge = item.slug === "notifications" && unreadCount > 0 ? unreadCount : 0;
    return (
      <Link
        key={`${keyPrefix}-${item.slug}`}
        href={`/care/${stageSlug(stage)}/${item.slug}`}
        className={`nav-item ${currentSlug === item.slug ? "nav-active" : ""}`}
        style={{ "--nav-order": order } as CSSProperties}
        onClick={() => setMobileOpen(false)}
      >
        <span className="nav-icon"><Icon name={item.icon} size={16} /></span>
        <span className="nav-label">{item.label}</span>
        {badge > 0 && <span className="nav-count">{badge}</span>}
        <span className="nav-arrow"><Icon name="arrow" size={13} /></span>
      </Link>
    );
  }

  const ready = intro === "done" || intro === "idle";
  let navOrder = 0;
  return (
    <div className={`mc-workspace ${collapsed ? "is-collapsed" : ""} ${ready ? "is-ready" : ""}`} data-theme={theme}>
      {intro !== "done" && intro !== "idle" && (
        <IntroOverlay leaving={intro === "leave"} onDone={() => setIntro("done")} />
      )}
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
      <aside data-role="caregiver" className={`mc-sidebar app-sidebar overflow-hidden px-5 pb-5 pt-2 ${mobileOpen ? "is-open" : ""} ${navAnimate ? "mc-nav-animate" : ""}`}>
        <div className="sidebar-aurora" aria-hidden="true"><span /><span /></div>
        <div className="mc-sidebar-head relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="brand-mark relative grid h-10 w-10 place-items-center rounded-[14px] bg-[#B94F78] text-[#C9829B]">
              <span className="absolute h-4 w-4 rounded-full border-[1.5px] border-current" />
              <span className="absolute translate-x-[5px] translate-y-[5px] h-2.5 w-2.5 rounded-full bg-[#C9829B]" />
            </div>
            <div className="mc-brand-text">
              <div className="font-display text-[21px] leading-none text-[#352F38]">momcare</div>
              <div className="mt-1 text-[9px] font-bold uppercase tracking-[.19em] text-[#817780]">Care, held together</div>
            </div>
          </div>
          {!isDesktop && (
            <button className="sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <Icon name="close" size={17} />
            </button>
          )}
        </div>
        <div className="journey-switcher">
          <div className="journey-orbit" aria-hidden="true"><span /><i /></div>
          <label className="relative flex items-center gap-2 text-[8px] font-bold uppercase tracking-[.18em] text-[#b8bdca]">
            <Icon name="sparkles" size={12} /> Your care journey
          </label>
          {visibleStages.includes("postpartum") && (
            <>
              <label className="relative mt-3 flex items-center gap-2 text-[8px] font-bold uppercase tracking-[.18em] text-[#b8bdca]">
                Show
              </label>
              <div className="journey-select-wrap">
                <Select value={navView} onValueChange={(v) => {
                  const view = v as "postpartum" | "baby" | "both";
                  setNavView(view);
                  try { sessionStorage.setItem("mc-nav-view", view); } catch { /* ignore */ }
                  if (view === "baby") router.push("/care/postpartum/baby");
                  else if (view === "postpartum") router.push("/care/postpartum/today");
                }}>
                  <SelectTrigger className="journey-view-select" aria-label="Choose which sections to show">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="postpartum">Postpartum</SelectItem>
                    <SelectItem value="baby">Baby care</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          <div className="relative mt-3 flex items-center gap-1.5" aria-hidden="true">
            {visibleStages.map((s, i) => (
              <span key={s} className={`journey-step ${i < stageIndex ? "done" : i === stageIndex ? "current" : ""}`} />
            ))}
            <small className="ml-1 text-[8px] font-semibold text-[#adb2be]">{stageLabel(journey.primaryStage)}</small>
          </div>
        </div>
        <nav className="sidebar-nav" ref={sidebarNavRef}>
          {stageNav.map((group, gi) => {
            const stage = visibleStages[gi];
            if (stage === "postpartum" && navView === "baby") return null;
            if (stage === "infant" && navView === "postpartum") return null;
            return (
              <div key={group.label} className="mc-nav-group">
                <p className="mc-nav-group-label">{group.label}</p>
                {group.items.map((item) => navLink(item, stage, group.label, navOrder++))}
              </div>
            );
          })}
          {visibleStages.includes("postpartum") && !visibleStages.includes("infant") && navView !== "postpartum" && (
            <div className="mc-nav-group">
              <p className="mc-nav-group-label">Baby care</p>
              {BABY_NAV.map((item) => navLink(item, "postpartum", "baby", navOrder++))}
            </div>
          )}
          <div className="mc-nav-group">
            <p className="mc-nav-group-label">Explore</p>
            {EXPLORE_NAV.map((item) => navLink(item, journey.primaryStage, "explore", navOrder++))}
          </div>
          <div className="mc-nav-group">
            <p className="mc-nav-group-label">Find support</p>
            {FIND_SUPPORT_NAV.map((item) => navLink(item, journey.primaryStage, "support", navOrder++))}
          </div>
          <div className="mc-nav-group">
            <p className="mc-nav-group-label">Account</p>
            {ACCOUNT_NAV.map((item) => navLink(item, journey.primaryStage, "account", navOrder++))}
          </div>
        </nav>
        {user.email === DEMO_EMAIL && (
          <div className="mc-demo-stage">
            <span>Demo stage</span>
            <div className="mc-demo-stage-btns">
              {(["pregnancy", "postpartum", "loss"] as const).map((s) => (
                <button
                  key={s}
                  className={journey.primaryStage === (s === "loss" ? "loss_support" : s === "postpartum" && journey.stages.includes("infant") ? "infant" : s) ? "is-active" : ""}
                  onClick={() => {
                    setDemoStage(userId, s);
                    const target = s === "pregnancy" ? "/care/pregnancy/today" : s === "postpartum" ? "/care/postpartum/today" : "/care/loss/loss-support";
                    router.push(target);
                  }}
                >
                  {s === "pregnancy" ? "Pregnant" : s === "postpartum" ? "Postpartum" : "Loss"}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
      <div className="mc-sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      <main className="mc-main">
        <header className="mc-topbar">
          {!isDesktop && (
            <button className="mc-menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
          )}
          <button className="mc-collapse-toggle" onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" />
              {collapsed
                ? <path d="m11.5 9.5 2.5 2.5-2.5 2.5" />
                : <path d="m14.5 9.5-2.5 2.5 2.5 2.5" />}
            </svg>
          </button>
          <div className="mc-topbar-title">
            <h1>{pageTitle}</h1>
            <p>{stageLabel(journey.primaryStage)} · {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <div className="profile-dock mc-topbar-profile">
            <div className="profile-avatar">{initials}<span /></div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#B94F78]">{displayName}</div>
              <div className="truncate text-[10px] text-[#956d7a]">{stageLabel(journey.primaryStage)} · MomCare</div>
            </div>
            <Link className="profile-settings mc-bell" href={`/care/${stageSlug(journey.primaryStage)}/notifications`} aria-label="Notifications">
              <Icon name="bell" size={15} />
              {unreadCount > 0 && <span className="mc-bell-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </Link>
            <button type="button" className="profile-settings" onClick={signOut} aria-label="Sign out">
              <Icon name="logout" size={15} />
            </button>
          </div>
        </header>
        <div className="mc-page-content" key={`${currentSlug}-${ready ? "r" : "p"}`}>
          {pageFor(stageForPage, currentSlug)}
        </div>
      <MomCareGuide section={currentSlug} stage={journey.primaryStage} />
      </main>
    </div>
  );
}
