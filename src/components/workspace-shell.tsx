"use client";

// Shared workspace shell for provider and admin roles.
// Mirrors the mother-care workspace chrome: cloudscape sky, collapsible
// sidebar, topbar with profile dock, intro overlay, and entrance motion.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import Cloudscape from "@/components/ui/cloudscape";
import { usePreserveScroll } from "@/lib/use-preserve-scroll";

export type ShellNavItem = {
  label: string;
  slug: string;
  icon: string;
  href: string;
  badge?: number;
};

export type ShellNavGroup = {
  label: string;
  items: ShellNavItem[];
};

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
  arrow: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  bell: <><path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6s-2.8-2-2.8-8.5" /><path d="M13.7 20a2 2 0 0 1-3.4 0" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6" /></>,
  sliders: <><path d="M4 7.5h9M17.5 7.5H20M4 16.5h3M11.5 16.5H20" /><circle cx="15.5" cy="7.5" r="2" /><circle cx="9.5" cy="16.5" r="2" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  file: <><path d="M6 2h9l4 4v16H6V2Z" /><path d="M14 2v5h5M9 13h6M9 17h6" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15M15 6v15" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></>,
  feed: <><path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M17 3v18M17 3c3 3 3 7 0 9" /></>,
  drop: <path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z" />,
};

export function ShellIcon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="mc-nav-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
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

export default function WorkspaceShell({
  eyebrow,
  navGroups,
  activeSlug,
  pageTitle,
  topbarContext,
  profileName,
  profileDetail,
  notificationsHref,
  unreadCount = 0,
  onSignOut,
  sidebarExtra,
  scrollKey = "mc-sidebar-scroll",
  children,
}: {
  eyebrow: string;
  navGroups: ShellNavGroup[];
  activeSlug: string;
  pageTitle: string;
  topbarContext: string;
  profileName: string;
  profileDetail: string;
  notificationsHref?: string;
  unreadCount?: number;
  onSignOut: () => void;
  sidebarExtra?: ReactNode;
  scrollKey?: string;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [navAnimate] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("mc-nav-animate") !== "1";
  });
  const [intro, setIntro] = useState<"idle" | "show" | "leave" | "done">("idle");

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

  const sidebarNavRef = usePreserveScroll(scrollKey);

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem("mc-sidebar-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  }

  const initials = profileName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const ready = intro === "done" || intro === "idle";
  let navOrder = 0;

  return (
    <div className={`mc-workspace ${collapsed ? "is-collapsed" : ""} ${ready ? "is-ready" : ""}`}>
      {intro !== "done" && intro !== "idle" && (
        <IntroOverlay leaving={intro === "leave"} onDone={() => setIntro("done")} />
      )}
      <div className="mc-workspace-sky" aria-hidden="true">
        <Cloudscape
          className="absolute inset-0"
          height="100%"
          speed={0.3}
          colorBottom="#F9A8D4"
          colorMid="#F4ECE8"
          colorTop="#F8E5EC"
          colorBottom2="#93C5FD"
          colorMid2="#E5F2F9"
          colorTop2="#F5F9FF"
          split={0.5}
          style={{ background: "linear-gradient(180deg, #fbd0e4 0%, #e8f0fd 55%, #fdf3f6 100%)" }}
        />
      </div>
      <aside className={`mc-sidebar app-sidebar overflow-hidden px-5 pb-5 pt-2 ${mobileOpen ? "is-open" : ""} ${navAnimate ? "mc-nav-animate" : ""}`}>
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
              <ShellIcon name="close" size={17} />
            </button>
          )}
        </div>
        {sidebarExtra}
        <div className="mt-6 flex items-center gap-3 px-3"><span className="text-[8px] font-bold uppercase tracking-[.2em] text-[#a88893]">{eyebrow}</span><span className="h-px flex-1 bg-[#dfd8da]"/></div>
        <nav className="sidebar-nav" ref={sidebarNavRef}>
          {navGroups.map((group) => (
            <div key={group.label} className="mc-nav-group">
              <p className="mc-nav-group-label">{group.label}</p>
              {group.items.map((item) => (
                <Link
                  key={item.slug}
                  href={item.href}
                  className={`nav-item ${activeSlug === item.slug ? "nav-active" : ""}`}
                  style={{ "--nav-order": navOrder++ } as CSSProperties}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="nav-icon"><ShellIcon name={item.icon} size={16} /></span>
                  <span className="nav-label">{item.label}</span>
                  {item.badge ? <span className="nav-count">{item.badge}</span> : null}
                  <span className="nav-arrow"><ShellIcon name="arrow" size={13} /></span>
                </Link>
              ))}
            </div>
          ))}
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
            <p>{topbarContext} · {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <div className="profile-dock mc-topbar-profile">
            <div className="profile-avatar">{initials}<span /></div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#B94F78]">{profileName}</div>
              <div className="truncate text-[10px] text-[#956d7a]">{profileDetail}</div>
            </div>
            {notificationsHref && (
              <Link className="profile-settings mc-bell" href={notificationsHref} aria-label="Notifications">
                <ShellIcon name="bell" size={15} />
                {unreadCount > 0 && <span className="mc-bell-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </Link>
            )}
            <button type="button" className="profile-settings" onClick={onSignOut} aria-label="Sign out">
              <ShellIcon name="logout" size={15} />
            </button>
          </div>
        </header>
        <div className="mc-page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
