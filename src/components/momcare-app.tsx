"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import type { StaticImageData } from "next/image";
import { useRouter } from "next/navigation";
import { workspacePath, type ProviderType } from "../lib/app-routes";
import ProviderWorkspace from "./provider/provider-workspace";
import WordmarkCardHero from "./ui/wordmark-card-hero";
import DateCalendar from "./ui/date-calendar";
import childVaccination from "../assets/child-vaccination.png";
import ethiopianMotherAndBaby from "../assets/ethiopian-mother-and-baby.jpg";
import infantCare from "../assets/infant-care.png";
import infantFeeding from "../assets/infant-feeding.png";
import infantPortrait from "../assets/infant-portrait.png";
import motherAndChildOutdoors from "../assets/mother-and-child-outdoors.png";
import motherCarryingChild from "../assets/mother-carrying-child.png";
import pregnancyRest from "../assets/pregnancy-rest.png";
import week28Baby from "../assets/week-28-baby.png";

type Role = "caregiver" | "provider" | "admin";
type CareStage = "pregnancy" | "postpartum" | "loss";
type IconName =
  | "home"
  | "pregnancy"
  | "heart"
  | "baby"
  | "spark"
  | "map"
  | "book"
  | "bell"
  | "plus"
  | "arrow"
  | "clock"
  | "shield"
  | "search"
  | "users"
  | "file"
  | "check"
  | "settings"
  | "menu"
  | "close"
  | "send"
  | "drop"
  | "moon"
  | "feed"
  | "chart";

const iconPaths: Record<IconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-7h6v7"/></>,
  pregnancy: <><circle cx="12" cy="7" r="3"/><path d="M9 11c-2 2-2 7 1 10M14 11c3 2 3 7 1 10M8 14h8"/></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
  baby: <><circle cx="12" cy="12" r="8"/><path d="M9 9h.01M15 9h.01M9.5 15c1.4 1.2 3.6 1.2 5 0M12 4c0-2 2-2.7 3-1.5"/></>,
  spark: <><path d="m12 3 1.3 4.2L17.5 9l-4.2 1.7L12 15l-1.3-4.3L6.5 9l4.2-1.8L12 3Z"/><path d="m5 14 .7 2.3L8 17l-2.3.7L5 20l-.7-2.3L2 17l2.3-.7L5 14ZM19 13l.6 1.8 1.9.7-1.9.6L19 18l-.6-1.9-1.9-.6 1.9-.7L19 13Z"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></>,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z"/><path d="M8 8h8M8 12h6"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  shield: <><path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
  file: <><path d="M6 2h9l4 4v16H6V2Z"/><path d="M14 2v5h5M9 13h6M9 17h6"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  drop: <path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>,
  feed: <><path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M17 3v18M17 3c3 3 3 7 0 9"/></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
};

function Icon({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

const caregiverNav: Record<CareStage, [string, IconName][]> = {
  pregnancy: [["Today", "home"], ["Pregnancy", "pregnancy"], ["Ask Nurture AI", "spark"], ["Find support", "map"], ["Library", "book"]],
  postpartum: [["Today", "home"], ["Postpartum", "heart"], ["Baby care", "baby"], ["Ask Nurture AI", "spark"], ["Find support", "map"], ["Library", "book"]],
  loss: [["Today", "home"], ["Loss support", "heart"], ["Find support", "map"], ["Library", "book"]],
};
const providerNav = [["Overview", "home"], ["Appointments", "clock"], ["Services", "file"], ["Availability", "chart"], ["Profile", "users"], ["Notifications", "bell"], ["Settings", "settings"]] as [string, IconName][];
const adminNav = [["Overview", "home"], ["Approvals", "check"], ["Source register", "book"], ["Facilities", "map"], ["Users & roles", "users"], ["Audit trail", "shield"]] as [string, IconName][];

const roleConfig = {
  caregiver: { label: "Mother / Caregiver", name: "Liya Tesfaye", detail: "Week 28 · Hana, 8 months" },
  provider: { label: "Service Provider", name: "Meron Alem", detail: "Nurture Home Support" },
  admin: { label: "Administrator", name: "Sara Bekele", detail: "Content & safety admin" },
};

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className="brand-mark relative grid h-10 w-10 place-items-center rounded-[14px] bg-[#DB2777] text-[#F43F8E]">
      <span className="absolute h-4 w-4 rounded-full border-[1.5px] border-current"/>
      <span className="absolute translate-x-[5px] translate-y-[5px] h-2.5 w-2.5 rounded-full bg-[#F43F8E]"/>
    </div>
    {!compact && <div><div className="font-display text-[21px] leading-none text-[#3A1430]">momcare</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.19em] text-muted-foreground">Care, held together</div></div>}
  </div>;
}

function Pill({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "gold" | "berry" | "ink" }) {
  const colors = { sage: "bg-secondary text-[#BE185D]", gold: "bg-[#DBEAFE] text-[#1D4ED8]", berry: "bg-[#FBCFE8] text-[#BE185D]", ink: "bg-[#3A1430] text-white" };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.09em] ${colors[tone]}`}>{children}</span>;
}

function Sidebar({ role, setRole, stage, setStage, page, setPage, open, setOpen, providerType }: { role: Role; setRole: (r: Role) => void; stage: CareStage; setStage: (s: CareStage) => void; page: string; setPage: (p: string) => void; open: boolean; setOpen: (v: boolean) => void; providerType: ProviderType }) {
  const nav = role === "caregiver" ? caregiverNav[stage] : role === "provider" ? providerNav : adminNav;
  const profile = role === "provider" && providerType === "professional"
    ? { label: "Healthcare Professional", name: "Dr. Meron Alem", detail: "Maternal health practice" }
    : roleConfig[role];
  return <>
    {open && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-[#3A1430]/35 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}
    <aside data-role={role} className={`app-sidebar fixed inset-y-0 left-0 z-50 flex w-[292px] flex-col overflow-hidden px-5 py-6 transition-transform duration-500 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="sidebar-aurora" aria-hidden="true"><span/><span/></div>
      <div className="relative flex items-center justify-between px-2"><Logo/><button aria-label="Close menu" className="sidebar-close lg:hidden" onClick={() => setOpen(false)}><Icon name="close" size={17}/></button></div>
      <div className="role-switcher">
        <div className="flex items-center justify-between px-1">
          <label className="text-[8px] font-bold uppercase tracking-[.2em] text-muted-foreground">Workspace</label>
          <span className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[.12em] text-muted-foreground"><i className="role-signal"/> Live</span>
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="mt-2 w-full cursor-pointer bg-transparent text-[12px] font-bold text-[#3A1430] outline-none">
          <option value="caregiver">Mother / Caregiver</option><option value="provider">Service Provider</option><option value="admin">Administrator</option>
        </select>
      </div>
      {role === "caregiver" && <div className="journey-switcher">
        <div className="journey-orbit" aria-hidden="true"><span/><i/></div>
        <label className="relative flex items-center gap-2 text-[8px] font-bold uppercase tracking-[.18em] text-[#b8bdca]"><Icon name="spark" size={12}/> Your care journey</label>
        <select value={stage} onChange={(e) => setStage(e.target.value as CareStage)} className="relative mt-2 w-full bg-transparent text-[11px] font-bold text-white outline-none">
          <option className="text-[#3A1430]" value="pregnancy">Pregnancy · week 28</option>
          <option className="text-[#3A1430]" value="postpartum">After birth · 12 days</option>
          <option className="text-[#3A1430]" value="loss">Pregnancy loss support</option>
        </select>
        <div className="relative mt-3 flex items-center gap-1.5" aria-hidden="true"><span className="journey-step done"/><span className="journey-step done"/><span className="journey-step current"/><span className="journey-step"/><small className="ml-1 text-[8px] font-semibold text-[#adb2be]">28 of 40 weeks</small></div>
      </div>}
      <div className="mt-6 flex items-center gap-3 px-3"><span className="text-[8px] font-bold uppercase tracking-[.2em] text-[#a88893]">{role === "caregiver" ? "Your care path" : role === "provider" ? "Your studio" : "Governance"}</span><span className="h-px flex-1 bg-[#dfd8da]"/></div>
      <nav key={`${role}-${stage}`} className="sidebar-nav mt-3 flex-1">
        {nav.map(([label, icon], index) => <button key={label} style={{ "--nav-order": index } as CSSProperties} onClick={() => { setPage(label); setOpen(false); }} className={`nav-item ${page === label ? "nav-active" : ""}`}>
          <span className="nav-icon"><Icon name={icon} size={16}/></span><span className="nav-label">{label}</span>{label === "Approvals" && <span className="nav-count">7</span>}<span className="nav-arrow"><Icon name="arrow" size={13}/></span>
        </button>)}
      </nav>
      <div className="privacy-note">
        <span className="privacy-seal"><Icon name="shield" size={14}/></span>
        <div><div className="text-[9px] font-bold uppercase tracking-[.11em] text-[#4f5363]">Private by design</div><p className="mt-1 text-[9px] leading-relaxed text-[#906976]">Your personal logs stay yours, always.</p></div>
      </div>
      <div className="profile-dock">
        <div className="profile-avatar">{profile.name.split(" ").map(n => n[0]).join("")}<span/></div>
        <div className="min-w-0"><div className="truncate text-xs font-bold text-[#3A1430]">{profile.name}</div><div className="truncate text-[10px] text-[#956d7a]">{profile.detail}</div></div>
        <button aria-label="Profile settings" className="profile-settings"><Icon name="settings" size={15}/></button>
      </div>
    </aside>
  </>;
}

function Topbar({ role, setOpen, providerType }: { role: Role; setOpen: (v: boolean) => void; providerType: ProviderType }) {
  const context = role === "caregiver" ? "Addis Ababa · Ethiopia" : role === "provider" ? providerType === "business" ? "Addis Ababa · Business workspace" : "Addis Ababa · Professional practice" : "National content workspace";
  const label = role === "provider" ? providerType === "business" ? "Business Owner" : "Healthcare Professional" : roleConfig[role].label;
  const title = role === "caregiver" ? "Your care space" : role === "provider" ? providerType === "business" ? "Business workspace" : "Professional workspace" : "MomCare control room";
  return <header className="app-topbar sticky top-0 z-30 flex h-[78px] items-center justify-between px-5 sm:px-8">
    <div className="flex items-center gap-3"><button aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-xl border border-[#dfd7da] bg-white lg:hidden" onClick={() => setOpen(true)}><Icon name="menu"/></button><div><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#9c7783]"><span className="topbar-knot"/>{label}</div><div className="font-display text-lg text-[#242837]">{title}</div></div></div>
    <div className="topbar-thread" aria-hidden="true"><i/><span/><i/></div>
    <div className="flex items-center gap-2">
      <div className="topbar-status hidden items-center gap-2 px-3 py-2 text-[10px] font-semibold text-[#795863] sm:flex"><Icon name="map" size={13}/>{context}</div>
      <button aria-label="Notifications" className="notification-button relative grid h-10 w-10 place-items-center text-[#424754]"><Icon name="bell" size={18}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#d8606c] ring-2 ring-[#f2ebee]"/></button>
    </div>
  </header>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return createPortal(
    <div className="mc-modal-backdrop" onClick={onClose}>
      <div className="mc-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="mc-modal-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        {children}
      </div>
    </div>,
    document.body
  );
}

const stageCopy = {
  pregnancy: { pill: "Pregnancy · Third trimester", title: "Good morning, Liya.", accent: "You’re at week 28.", body: "One calm place for appointments, questions, and the small moments you want to remember." },
  postpartum: { pill: "Postpartum · Day 12", title: "Welcome back, Liya.", accent: "Today can be gentle.", body: "Your recovery and your baby’s care are held together—without asking you to do everything at once." },
  loss: { pill: "A gentler space", title: "We’re here with you, Liya.", accent: "There is no right pace.", body: "This space has changed to offer practical, emotional, and remembrance support without pregnancy or baby-tracking prompts." },
};

function CareRibbon({ stage }: { stage: CareStage }) {
  const copy = stageCopy[stage];
  return <section className={`care-orbit overflow-hidden rounded-[30px] text-white ${stage === "loss" ? "loss" : stage === "postpartum" ? "postpartum" : ""}`}>
    <div className="relative px-6 py-6 sm:px-8 sm:py-7">
      <div className="orbit-ring orbit-one"/><div className="orbit-ring orbit-two"/><div className="orbit-dot"/>
      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <Pill tone="gold">{copy.pill}</Pill>
          <h1 className="mt-4 max-w-xl font-display text-[36px] leading-[1.02] sm:text-[46px]">{copy.title}<br/><span className="text-[#F43F8E]">{copy.accent}</span></h1>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-[#c5c7d0]">{copy.body}</p>
        </div>
        <div className="stage-token flex min-w-[250px] items-center gap-4 rounded-2xl bg-white/8 p-4 ring-1 ring-white/10">
          <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full border-[5px] border-[#F43F8E] font-display text-xl">{stage === "pregnancy" ? "28" : stage === "postpartum" ? "12" : <Icon name="heart"/>}</div>
          <div><div className="text-[10px] font-bold uppercase tracking-[.12em] text-[#adb2be]">{stage === "pregnancy" ? "Estimated due date" : stage === "postpartum" ? "Your recovery" : "Right now"}</div><div className="mt-1 font-display text-xl">{stage === "pregnancy" ? "September 18" : stage === "postpartum" ? "Day by day" : "Only what feels helpful"}</div><div className="mt-1 text-[10px] text-[#FBCFE8]">{stage === "pregnancy" ? "12 weeks to go" : stage === "postpartum" ? "Rest counts as care" : "You are in control"}</div></div>
        </div>
      </div>
      {stage === "pregnancy" && <div className="relative mt-7">
        <div className="h-[2px] bg-white/15"/><div className="absolute left-0 top-0 h-[2px] w-[70%] bg-[#F43F8E]"/>
        <div className="mt-3 flex justify-between text-[9px] font-bold uppercase tracking-[.08em] text-[#b1949e]"><span>Trimester 1</span><span>Trimester 2</span><span className="text-[#F43F8E]">Trimester 3</span><span>Birth</span></div>
      </div>}
    </div>
  </section>;
}

function TodayPage({ openLog, stage }: { openLog: (type: string) => void; stage: CareStage }) {
  if (stage === "loss") return <LossToday/>;
  return <div className="space-y-5">
    {stage === "pregnancy" ? <BabySizeStory week={28}/> : <CareRibbon stage={stage}/>}
    <section className="grid gap-4 md:grid-cols-3">
      <div className="metric-card md:col-span-2">
        <div className="flex items-start justify-between"><div><Pill tone="berry">Next care moment</Pill><h2 className="mt-3 font-display text-2xl text-[#262a39]">{stage === "pregnancy" ? "Antenatal visit" : "Postnatal check-in"}</h2><p className="mt-1 text-xs text-[#8f6774]">Tikur Anbessa Specialized Hospital</p></div><div className="calendar-tile"><span>JUL</span><b>{stage === "pregnancy" ? "12" : "04"}</b></div></div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#dee2e4] pt-4"><span className="flex items-center gap-2 text-xs font-semibold text-[#6b4d57]"><Icon name="clock" size={16}/> Friday · 9:30 AM</span><button onClick={() => openLog("appointment")} className="text-button">View appointment <Icon name="arrow" size={15}/></button></div>
      </div>
      <div className="metric-card bg-[#f3e5e6]">
        <div className="flex items-center justify-between"><Pill tone="berry">A quiet check-in</Pill><Icon name="heart" size={18} className="text-[#9c4e57]"/></div>
        <p className="mt-4 font-display text-xl leading-tight text-[#53343a]">How are you arriving today?</p>
        <div className="mt-4 flex gap-2">{["Low", "Steady", "Bright"].map(x => <button key={x} onClick={() => openLog("wellbeing")} className="flex-1 rounded-xl bg-white/65 py-2 text-[10px] font-bold text-[#754c52] transition hover:bg-white">{x}</button>)}</div>
        <p className="mt-3 text-[9px] leading-relaxed text-[#87686c]">Private reflection only. No score or diagnosis is created.</p>
      </div>
    </section>
    {stage === "postpartum" ? <PostpartumToday openLog={openLog}/> : <PregnancyToday openLog={openLog}/>}
    <SafetyNote/>
  </div>;
}

function PostpartumToday({ openLog }: { openLog: (type: string) => void }) {
  return <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <div className="panel">
        <div className="section-head"><div><p className="eyebrow">Today’s rhythm</p><h2>Hana’s care, at a glance</h2></div><button onClick={() => openLog("baby")} className="primary-small"><Icon name="plus" size={15}/> Add a log</button></div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[["feed","Feeds","5","Last · 10:24"],["moon","Sleep","8h 20m","Last · 11:10"],["drop","Diapers","4","Last · 12:05"]].map(([icon,label,value,sub]) => <div className="rounded-2xl bg-[#f3edf0] p-3 sm:p-4" key={label}><Icon name={icon as IconName} size={18} className="text-[#646a7d]"/><div className="mt-5 font-display text-xl text-[#3A1430] sm:text-2xl">{value}</div><div className="text-[10px] font-bold text-[#684c55]">{label}</div><div className="mt-1 hidden text-[9px] text-[#a17d89] sm:block">{sub}</div></div>)}
        </div>
        <div className="mt-5 space-y-0">
          {[["12:05","Diaper change","Wet"],["11:10","Nap started","1h 25m"],["10:24","Breastfeeding","18 minutes"]].map(([time,event,detail], i) => <div key={event} className="timeline-row"><span className={`timeline-dot ${i === 0 ? "active" : ""}`}/><span className="w-12 text-[10px] font-bold text-[#a17e8a]">{time}</span><span className="flex-1 text-xs font-semibold text-[#343847]">{event}</span><span className="text-[10px] text-[#9d7784]">{detail}</span></div>)}
        </div>
      </div>
      <div className="panel overflow-hidden bg-[#f5e7e8]">
        <div className="flex items-center justify-between"><div><p className="eyebrow">Recovery, your way</p><h2 className="font-display text-2xl text-[#54383d]">One thing is enough</h2></div><div className="grid h-12 w-12 place-items-center rounded-full bg-white/70 text-[#9c4e57]"><Icon name="heart"/></div></div>
        <p className="mt-4 text-xs leading-6 text-[#725b60]">Hydrate, eat something nourishing, or ask someone to take one task. Small acts are real care.</p>
        <button onClick={() => openLog("wellbeing")} className="mt-5 text-button">Make a private note <Icon name="arrow" size={15}/></button>
      </div>
    </section>;
}

function PregnancyToday({ openLog }: { openLog: (type: string) => void }) {
  return <div className="space-y-5">
    <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <div className="panel">
        <div className="section-head"><div><p className="eyebrow">This week</p><h2>Things to remember</h2></div><button onClick={() => openLog("pregnancy")} className="primary-small"><Icon name="plus" size={15}/> Add note</button></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[["01","Notice","Write down questions as they come."],["02","Prepare","Keep your appointment details close."],["03","Connect","Choose one person you can call."]].map((item) => <div key={item[0]} className="journey-card"><span>{item[0]}</span><b>{item[1]}</b><p>{item[2]}</p></div>)}
        </div>
      </div>
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between"><div><p className="eyebrow">Week 28 guide</p><h2 className="font-display text-2xl text-[#3A1430]">Voices may sound familiar</h2></div><div className="grid h-12 w-12 place-items-center rounded-full bg-[#fec8d8] text-[#8a1939]"><Icon name="book"/></div></div>
        <p className="mt-4 text-xs leading-6 text-[#7d5a66]">Your baby may now recognize familiar voices. Gentle talking, reading, or singing can become part of a calming daily ritual.</p>
        <div className="mt-5 rounded-2xl border border-[#e3dcdf] bg-[#faf4f6] p-4"><div className="flex items-center gap-2 text-[10px] font-bold text-[#6B3A58]"><Icon name="shield" size={14}/> Source checked</div><p className="mt-2 text-[10px] leading-relaxed text-[#946b79]">WHO Recommendations on Antenatal Care · Reviewed 14 Nov 2026</p></div>
      </div>
    </section>
  </div>;
}

const pregnancySizes: Record<number, { comparison: string; length: string; weight: string; note: string }> = {
  24: { comparison: "an ear of corn", length: "about 30 cm", weight: "about 600 g", note: "Small details are becoming more defined." },
  28: { comparison: "an eggplant", length: "about 37.6 cm", weight: "about 1 kg", note: "Growing, listening, and making more room." },
  32: { comparison: "a squash", length: "about 42.4 cm", weight: "about 1.7 kg", note: "Practicing the rhythms needed after birth." },
  36: { comparison: "a papaya", length: "about 47.4 cm", weight: "about 2.6 kg", note: "Building strength for the journey ahead." },
  40: { comparison: "a small pumpkin", length: "about 50.8 cm", weight: "about 3.4 kg", note: "Ready in their own time." },
};

function BabySizeStory({ week }: { week: number }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const size = pregnancySizes[week] ?? pregnancySizes[28];
  return <section className="size-story">
    <div className="tibeb-edge" aria-hidden="true"><span/><span/><span/><span/><span/><span/><span/><span/></div>
    <div className="baby-portrait">
      <img className="size-story-image" src={week28Baby.src} alt={`Natural prenatal visualization representing a developing baby at week ${week} with an umbilical cord`}/>
      <div className="baby-image-label"><span>Week {week}</span><b>Prenatal visualization</b></div>
      <div className={`week-detail ${detailsOpen ? "visible" : ""}`} aria-live="polite"><p>Your baby may begin to recognize familiar voices. Talking, reading, or singing can be a simple way to spend time together.</p><small>General educational information · WHO source reviewed</small></div>
    </div>
    <div className="size-story-content">
      <div className="flex flex-wrap items-center gap-3"><Pill tone="gold">Pregnancy · week {week}</Pill><span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#896370]">Third trimester</span></div>
      <h1 className="mt-5 font-display text-[38px] leading-[1.02] text-[#3A1430] sm:text-[48px]">Good morning,<br/>Liya.</h1>
      <p className="mt-4 max-w-sm text-xs leading-6 text-[#7e5c67]">Your next antenatal visit is Friday, July 12. You have one note saved for your appointment.</p>
      <div className="week-progress"><span style={{ width: `${week / 40 * 100}%` }}/><i>Week {week}</i><small>40 weeks</small></div>
      <div className="mt-6 flex flex-wrap gap-3">
        <div className="size-stat"><span>Head to heel</span><b>{size.length}</b></div>
        <div className="size-stat"><span>Approx. weight</span><b>{size.weight}</b></div>
      </div>
      <button className="week-detail-button" onClick={() => setDetailsOpen(open => !open)} aria-expanded={detailsOpen}><Icon name={detailsOpen ? "close" : "book"} size={14}/>{detailsOpen ? "Close week detail" : "What is happening this week?"}</button>
      <p className="mt-4 flex items-center gap-2 text-[9px] leading-4 text-[#9d7784]"><Icon name="shield" size={13}/> General averages only. Every pregnancy is different.</p>
    </div>
  </section>;
}

function LossToday() {
  return <div className="space-y-5">
    <CareRibbon stage="loss"/>
    <section className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
      <div className="panel">
        <p className="eyebrow">Choose what you need today</p>
        <h2 className="mt-2 font-display text-3xl text-[#3A1430]">Support without a timeline</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[["heart","Emotional support","Find grief-informed support and people who can listen."],["map","Practical next steps","Keep questions, contacts, and appointment notes together."],["book","Understanding loss","Read clear, carefully worded information at your pace."],["spark","Remembering","Create a private note or memory only if you want to."]].map(([icon,title,body]) => <button key={title} className="support-tile"><Icon name={icon as IconName}/><span><b>{title}</b><small>{body}</small></span><Icon name="arrow" size={16}/></button>)}
        </div>
      </div>
      <div className="panel bg-[#ebdfe2]">
        <Pill tone="ink">For trusted people</Pill>
        <h2 className="mt-5 font-display text-2xl text-[#48343b]">“I don’t need you to fix this.”</h2>
        <p className="mt-3 text-xs leading-6 text-muted-foreground">A simple shareable guide can help family and friends offer presence, practical help, and language that does not minimize your loss.</p>
        <button className="mt-6 text-button">Open the supporter guide <Icon name="arrow" size={15}/></button>
      </div>
    </section>
    <SafetyNote/>
  </div>;
}

function SafetyNote() {
  return <div className="flex gap-3 rounded-2xl border border-[#ecb2c3] bg-[#fee7ed] p-4 text-[#6c2137]"><Icon name="shield" size={19} className="shrink-0"/><p className="text-[10px] leading-relaxed"><b>MomCare supports organization and learning—not clinical decisions.</b> If you notice urgent warning signs or feel unsafe, contact a qualified healthcare professional or local emergency service immediately.</p></div>;
}

const pages: Record<string, { title: string; eyebrow: string }> = {
  Pregnancy: { title: "Your pregnancy story", eyebrow: "Week 28 of 40" },
  Postpartum: { title: "Recovery, at your pace", eyebrow: "Private wellbeing space" },
  "Baby care": { title: "Hana’s everyday rhythms", eyebrow: "8 months · 12 days" },
  "Loss support": { title: "Support without a timeline", eyebrow: "A private, gentler space" },
  "Find support": { title: "Care, close to home", eyebrow: "Addis Ababa · Curated directory" },
  Library: { title: "A library you can trace", eyebrow: "Approved educational sources" },
};

function FeaturePage({ page, openLog }: { page: string; openLog: (type: string) => void }) {
  const meta = pages[page];
  if (page === "Ask Nurture AI") return <AIPage/>;
  if (page === "Find support") return <DirectoryPage/>;
  return <div className="space-y-5">
    <section className="page-intro"><div><p className="eyebrow">{meta.eyebrow}</p><h1>{meta.title}</h1><p>{page === "Pregnancy" ? "A continuous, personal record of appointments, notes, and stage-aware learning." : page === "Postpartum" ? "Non-scored reflection, recovery notes, and support information—kept private." : page === "Baby care" ? "Feeding, sleep, diaper, growth, vaccination, and milestone histories in one place." : "Every article shows where it came from and when it was last reviewed."}</p></div><button onClick={() => openLog(page.toLowerCase())} className="primary-button"><Icon name="plus" size={17}/> {page === "Library" ? "Browse sources" : "Add new entry"}</button></section>
    {page === "Pregnancy" && <PregnancyContent/>}
    {page === "Postpartum" && <PostpartumContent openLog={openLog}/>}
    {page === "Baby care" && <BabyContent openLog={openLog}/>}
    {page === "Loss support" && <LossSupportContent/>}
    {page === "Library" && <LibraryContent/>}
  </div>;
}

function LossSupportContent() {
  return <><div className="grid gap-5 md:grid-cols-3">{[["Making room for grief","There is no expected order, pace, or correct way to feel."],["Questions for care","Keep a private list for your next conversation with a qualified professional."],["Supporting your body","Rest, nourishment, and follow-up care can be approached one small step at a time."]].map(([title,body], i)=><div className="panel" key={title}><span className="font-display text-4xl text-[#c2677c]">0{i+1}</span><h2 className="mt-5 font-display text-xl text-[#373b47]">{title}</h2><p className="mt-3 text-xs leading-6 text-[#8e6673]">{body}</p></div>)}</div><SafetyNote/></>;
}

function PregnancyContent() {
  return <><div className="grid gap-5 lg:grid-cols-[1fr_.72fr]"><div className="panel"><div className="section-head"><div><p className="eyebrow">Care timeline</p><h2>Appointments & reminders</h2></div><Pill tone="sage">3 upcoming</Pill></div><div className="mt-5 space-y-3">{[["12 Jul","ANC follow-up","Tikur Anbessa · 9:30 AM","Upcoming"],["14 Jun","Routine antenatal visit","Completed · Personal record","Done"],["18 May","Antenatal appointment","Completed · Personal record","Done"]].map((x,i) => <div className="record-row" key={x[0]}><div className={`date-block ${i ? "" : "current"}`}>{x[0]}</div><div className="flex-1"><b>{x[1]}</b><span>{x[2]}</span></div><Pill tone={i ? "sage" : "gold"}>{x[3]}</Pill></div>)}</div></div><div className="panel"><p className="eyebrow">Personal history</p><h2 className="font-display text-2xl text-[#3A1430]">Weight notes</h2><div className="chart mt-6">{[38,44,48,53,58,62,68,72].map((h,i)=><span key={i} style={{height:`${h}%`}}/> )}</div><div className="mt-3 flex justify-between text-[9px] text-[#9f7a86]"><span>Week 12</span><span>Week 28</span></div><p className="mt-4 text-[9px] leading-relaxed text-[#97707d]">Personal historical entries only. MomCare does not interpret measurements clinically.</p></div></div><SafetyNote/></>;
}

function PostpartumContent({ openLog }: { openLog: (x:string)=>void }) {
  return <><div className="grid gap-5 lg:grid-cols-3"><div className="panel lg:col-span-2"><div className="section-head"><div><p className="eyebrow">Reflection journal</p><h2>Your recent check-ins</h2></div><button className="primary-small" onClick={()=>openLog("wellbeing")}><Icon name="plus" size={15}/> Reflect</button></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{[["Today · 8:10 AM","Steady","Slept in short stretches, but feeling supported this morning."],["Yesterday · 7:40 PM","Tender","A slower day. Took a walk and asked for help with dinner."]].map(x=><div className="rounded-2xl border border-[#e4dfe1] bg-[#faf5f7] p-4" key={x[0]}><div className="flex justify-between text-[9px] font-bold uppercase tracking-wider text-[#a07c88]"><span>{x[0]}</span><span className="text-[#9b5159]">{x[1]}</span></div><p className="mt-3 text-xs leading-6 text-[#6f515b]">{x[2]}</p></div>)}</div></div><div className="panel bg-[#e6e8ec]"><Icon name="heart" className="text-[#575e71]"/><h2 className="mt-5 font-display text-2xl text-[#2a2f41]">Your journal doesn’t score you.</h2><p className="mt-3 text-[11px] leading-5 text-[#7a5863]">It is a private place to notice patterns in your own words. No diagnosis or risk classification is created.</p><button className="mt-5 text-button">View support options <Icon name="arrow" size={14}/></button></div></div><SafetyNote/></>;
}

function BabyContent({ openLog }: { openLog: (x:string)=>void }) {
  return <><div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]"><div className="panel"><div className="section-head"><div><p className="eyebrow">Daily care history</p><h2>Today’s log</h2></div><button onClick={()=>openLog("baby")} className="primary-small"><Icon name="plus" size={15}/> Add log</button></div><div className="mt-5 grid grid-cols-3 gap-3">{[["feed","Feeding","5 entries"],["moon","Sleep","8h 20m"],["drop","Diapers","4 entries"]].map(x=><div className="rounded-2xl bg-[#f3edf0] p-4" key={x[1]}><Icon name={x[0] as IconName}/><b className="mt-4 block text-xs text-[#333848]">{x[1]}</b><span className="text-[10px] text-[#956d7a]">{x[2]}</span></div>)}</div><div className="mt-5"><div className="timeline-row"><span className="timeline-dot active"/><b className="w-16 text-[10px]">12:05</b><span className="flex-1 text-xs">Wet diaper</span><Pill tone="sage">Logged</Pill></div><div className="timeline-row"><span className="timeline-dot"/><b className="w-16 text-[10px]">11:10</b><span className="flex-1 text-xs">Nap · 1h 25m</span><Pill tone="sage">Logged</Pill></div></div></div><div className="panel"><p className="eyebrow">Reference schedule</p><h2 className="font-display text-2xl text-[#3A1430]">Vaccination notes</h2><div className="mt-5 space-y-3">{[["Penta 3","Recorded 6 Mar"],["PCV 3","Recorded 6 Mar"],["Measles 1","Reference at 9 months"]].map((x,i)=><div className="flex items-center gap-3" key={x[0]}><div className={`grid h-8 w-8 place-items-center rounded-full ${i<2?"bg-[#dbe0ea] text-[#4f5871]":"border border-dashed border-[#c8b2b9] text-[#9c7683]"}`}><Icon name={i<2?"check":"clock"} size={14}/></div><div><b className="block text-xs text-[#3c404d]">{x[0]}</b><span className="text-[9px] text-[#9d7784]">{x[1]}</span></div></div>)}</div><p className="mt-5 border-t border-[#e3dddf] pt-4 text-[9px] leading-relaxed text-[#97707d]">Personal organization only. MomCare cannot certify vaccination status. Source: WHO · reviewed 14 Nov 2026.</p></div></div></>;
}

function LibraryContent() {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[["Pregnancy","Antenatal care for a positive pregnancy experience","WHO · 2016","14 Nov 2026"],["Postpartum","Maternal and newborn care for a positive postnatal experience","WHO · 2022","14 Nov 2026"],["Infant growth","Child Growth Standards: Questions and Answers","WHO · 2025","14 Nov 2026"]].map((x,i)=><div className="panel group" key={x[1]}><div className="flex justify-between"><Pill tone={i===0?"gold":i===1?"berry":"sage"}>{x[0]}</Pill><Icon name="arrow" size={17} className="text-[#9f7a86] transition group-hover:translate-x-1"/></div><h3 className="mt-5 font-display text-xl leading-tight text-[#3A1430]">{x[1]}</h3><p className="mt-4 text-[10px] font-semibold text-[#7d5b66]">{x[2]}</p><p className="mt-1 text-[9px] text-[#a27e8a]">Last reviewed {x[3]}</p></div>)}</div>;
}

function AIPage() {
  const [messages, setMessages] = useState([{ from: "ai", text: "Hello Liya. I can help explain general pregnancy, postpartum, and infant-care information from MomCare’s approved sources. I don’t use your private logs." }]);
  const [input,setInput]=useState("");
  const submit=(e:FormEvent)=>{e.preventDefault(); if(!input.trim())return; const q=input; setMessages(m=>[...m,{from:"user",text:q},{from:"ai",text:"From the approved WHO antenatal guidance, gentle everyday movement is generally discussed as part of a positive pregnancy experience. Your own needs can differ, so a qualified healthcare professional is the right person for personalized advice. [1]"}]);setInput("");};
  return <div className="mx-auto max-w-4xl space-y-4">
    <section className="rounded-[28px] bg-[#DB2777] p-6 text-white sm:p-8"><div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F43F8E] text-[#3A1430]"><Icon name="spark"/></div><div><Pill tone="gold">Source-grounded companion</Pill><h1 className="mt-3 font-display text-3xl">Ask Nurture AI</h1><p className="mt-2 max-w-xl text-xs leading-5 text-[#c5c7d0]">Educational answers grounded only in administrator-approved public health sources. No diagnosis, scoring, triage, prescriptions, or treatment plans.</p></div></div></section>
    <div className="panel min-h-[420px]">
      <div className="space-y-4">{messages.map((m,i)=><div key={i} className={`max-w-[85%] rounded-2xl p-4 text-xs leading-6 ${m.from==="ai"?"bg-[#e9edf0] text-[#454958]":"ml-auto bg-[#DB2777] text-white"}`}>{m.text}{m.from==="ai"&&i>0&&<div className="mt-3 border-t border-[#dcd5d7] pt-3 text-[9px]"><b>[1] WHO Recommendations on Antenatal Care</b><br/>Reviewed 14 Nov 2026 · Public source</div>}</div>)}</div>
      <div className="mt-5 flex flex-wrap gap-2">{["What changes around week 28?","Explain responsive feeding","How can families support recovery?"].map(q=><button onClick={()=>setInput(q)} key={q} className="rounded-full border border-[#e1dbdd] bg-white px-3 py-2 text-[10px] font-semibold text-[#6B3A58] hover:bg-[#f3edf0]">{q}</button>)}</div>
      <form onSubmit={submit} className="mt-5 flex gap-2 rounded-2xl border border-[#ded6d9] bg-white p-2"><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask a general care question…" className="min-w-0 flex-1 bg-transparent px-3 text-xs outline-none"/><button className="grid h-10 w-10 place-items-center rounded-xl bg-[#DB2777] text-white"><Icon name="send" size={17}/></button></form>
      <p className="mt-3 text-center text-[9px] text-[#a07b87]">Do not include names, journal entries, or other personal health details.</p>
    </div>
  </div>;
}

function DirectoryPage() {
  const [filter,setFilter]=useState("All");
  const services=[["St. Paul’s Hospital Millennium Medical College","Hospital","Gulele · 3.2 km","Maternal care · Pediatrics"],["Bloom Lactation Support","Lactation","Bole · 4.8 km","Home visits · Education"],["Selam Family Support","Home help","Kirkos · 2.7 km","Household help · Childcare"]];
  return <div className="space-y-5"><section className="page-intro"><div><p className="eyebrow">Addis Ababa · Curated directory</p><h1>Care, close to home</h1><p>Find informational facility contacts and administrator-reviewed postpartum support listings.</p></div></section><div className="panel"><div className="flex flex-col gap-3 sm:flex-row"><label className="flex flex-1 items-center gap-2 rounded-xl bg-secondary px-4"><Icon name="search" size={16}/><input className="w-full bg-transparent py-3 text-xs outline-none" placeholder="Search by name or service…"/></label><div className="flex gap-2">{["All","Hospital","Support"].map(x=><button onClick={()=>setFilter(x)} className={`rounded-xl px-4 text-[10px] font-bold ${filter===x?"bg-[#DB2777] text-white":"bg-[#f1e9ec] text-[#6B3A58]"}`} key={x}>{x}</button>)}</div></div></div><div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]"><div className="space-y-3">{services.map((s,i)=><button key={s[0]} className="panel w-full text-left transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex justify-between"><Pill tone={i===0?"berry":"sage"}>{s[1]}</Pill><span className="text-[9px] text-[#9f7a86]">{s[2]}</span></div><h3 className="mt-3 font-display text-lg text-[#2d3241]">{s[0]}</h3><p className="mt-1 text-[10px] text-[#8e6673]">{s[3]}</p></button>)}</div><div className="map-surface min-h-[420px] overflow-hidden rounded-[26px] border border-[#e0dadc] bg-[#dde1e6]"><div className="map-grid"/><div className="map-road road-a"/><div className="map-road road-b"/><div className="map-road road-c"/>{services.map((_,i)=><div key={i} className={`map-pin pin-${i+1}`}><Icon name={i===0?"heart":"map"} size={16}/></div>)}<div className="absolute bottom-4 left-4 rounded-xl bg-white/90 p-3 text-[9px] leading-relaxed text-[#7e5b67] shadow-lg backdrop-blur"><b>Informational listings only</b><br/>No real-time availability or quality rating.</div></div></div></div>;
}

function ProviderDashboard({ page, providerType, onNavigate, onProviderTypeChange, onLogout }: { page: string; providerType: ProviderType; onNavigate: (section: string) => void; onProviderTypeChange: (providerType: ProviderType) => void; onLogout: () => void }) {
  return <ProviderWorkspace page={page} providerType={providerType} onNavigate={onNavigate} onProviderTypeChange={onProviderTypeChange} onLogout={onLogout}/>;
}

export function AdminDashboard({ page }: { page:string }) {
  const title=page==="Overview"?"Good morning, Sara":page;
  return <div className="space-y-5"><section className="page-intro"><div><p className="eyebrow">Safety & governance</p><h1>{title}</h1><p>Maintain trusted sources, moderated directories, role boundaries, and a traceable system history.</p></div><div className="flex items-center gap-2 rounded-xl border border-[#FBCFE8] bg-secondary px-4 py-3 text-[10px] font-bold text-[#6B3A58]"><span className="h-2 w-2 rounded-full bg-accent"/> No critical alerts</div></section><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Pending approvals","7","check","gold"],["Approved sources","24","book","sage"],["Active users","1,284","users","sage"],["Audit events today","46","shield","ink"]].map(x=><div className="panel" key={x[0]}><div className="flex justify-between"><Pill tone={x[3] as "gold"|"sage"|"ink"}>{x[0]}</Pill><Icon name={x[2] as IconName} size={17}/></div><div className="mt-5 font-display text-4xl text-[#3A1430]">{x[1]}</div></div>)}</div><div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]"><div className="panel"><div className="section-head"><div><p className="eyebrow">Needs attention</p><h2>Moderation queue</h2></div><button className="text-button">View all <Icon name="arrow" size={14}/></button></div><div className="mt-5 space-y-3">{[["Provider listing","Weekend Family Assistance","Meron Alem · 2 days ago"],["Source review","WHO Postnatal Care Guidance","Review date approaching"],["Facility update","Yekatit 12 Hospital","Phone number changed"]].map((x,i)=><div className="record-row" key={x[1]}><div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary"><Icon name={i===0?"file":i===1?"book":"map"} size={17}/></div><div className="flex-1"><span className="!text-[9px] !font-bold uppercase tracking-wider text-muted-foreground">{x[0]}</span><b>{x[1]}</b><span>{x[2]}</span></div><Icon name="arrow" size={16}/></div>)}</div></div><div className="panel bg-[#DB2777] text-white"><div className="flex justify-between"><div><p className="eyebrow !text-[#FBCFE8]">AI guardrails</p><h2 className="font-display text-2xl">Safety pulse</h2></div><Icon name="shield" className="text-[#F43F8E]"/></div><div className="mt-6 space-y-4">{[["Approved-source citation rate","100%"],["Prohibited requests safely handled","98.7%"],["External prompts containing PII","0"]].map(x=><div key={x[0]}><div className="flex justify-between text-[10px]"><span className="text-[#FBCFE8]">{x[0]}</span><b>{x[1]}</b></div><div className="mt-2 h-1 rounded-full bg-white/10"><div className="h-full w-[98%] rounded-full bg-[#F43F8E]"/></div></div>)}</div><p className="mt-6 text-[9px] leading-relaxed text-[#FBCFE8]">Prototype metrics generated from synthetic safety-test prompts.</p></div></div></div>;
}

function RealPhotoPlaceholder({ className = "", brief, position, src, alt }: { className?: string; brief: string; position: string; src?: string | StaticImageData; alt?: string }) {
  return <div className={`real-photo ${src ? "has-image" : ""} ${className}`} role={src ? undefined : "img"} aria-label={src ? undefined : `Photography placeholder: ${brief}`}>
    {src && <img src={typeof src === "string" ? src : src.src} alt={alt ?? brief}/>}
    <span className="real-photo-index">{position}</span>
    {!src && <div><Icon name="file" size={15}/><small>Licensed photography placeholder</small><b>{brief}</b><p>Replace only with a verified, permissioned photograph and retain required attribution.</p></div>}
  </div>;
}

function StoryTurn({ chapter, line }: { chapter: string; line: string }) {
  return <div className="story-turn" aria-hidden="true"><span/><p>{chapter}</p><i/><b>{line}</b><span/></div>;
}

function TaglineReveal() {
  const words = "One private place for the questions, records, and care that change with every chapter.".split(" ");
  return <section className="tagline-reveal landing-reveal" aria-label="MomCare promise">
    <p>{words.map((word,index)=><span key={`${word}-${index}`} style={{ "--word-order": index } as CSSProperties}>{word} </span>)}</p>
  </section>;
}

const milestoneStories = [
  { age: "Newborn", label: "Feeding & bonding", src: ethiopianMotherAndBaby, alt: "Mother holding her newborn close", note: "The earliest days can be quiet, demanding, and new. Keep feeding notes and questions close without turning them into a score." },
  { age: "6 months", label: "Nutrition begins", src: infantFeeding, alt: "Baby beginning complementary feeding", note: "As complementary feeding begins, follow age-based guidance while keeping milk feeds and your baby’s individual needs in view." },
  { age: "9 months", label: "Vaccination reminder", src: childVaccination, alt: "Child receiving a routine vaccination from a healthcare professional", note: "Keep personal vaccination notes and reference schedules together, then confirm timing with a qualified healthcare professional." },
  { age: "12 months", label: "Movement & language", src: infantPortrait, alt: "Alert baby looking toward the camera", note: "Notice new gestures, sounds, and movement in your own words. Development unfolds differently for every child." },
  { age: "24 months", label: "Everyday care", src: infantCare, alt: "Caregiver gently caring for a baby during a diaper change", note: "Daily routines become part of the family story—from meals and sleep to play, comfort, and growing independence." },
];

function MilestoneBook() {
  const [page, setPage] = useState(0);
  const [turn, setTurn] = useState<{ target: number; direction: "next" | "previous" } | null>(null);
  const story = milestoneStories[page];
  const turnPage = (nextPage: number) => {
    if (nextPage === page || turn) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPage(nextPage);
      return;
    }
    setTurn({ target: nextPage, direction: nextPage > page ? "next" : "previous" });
  };
  const finishTurn = () => {
    if (!turn) return;
    setPage(turn.target);
    setTurn(null);
  };
  const targetStory = turn ? milestoneStories[turn.target] : null;

  return <div className="milestone-book landing-reveal">
    <div className="book-stage">
      <span className="book-cover" aria-hidden="true"/>
      <article className="book-spread-sheet">
        <div className="book-leaf book-leaf-left">
          <RealPhotoPlaceholder position={String(page + 1).padStart(2,"0")} brief={story.label} src={story.src} alt={story.alt}/>
          <span className="page-number">{page * 2 + 1}</span>
        </div>
        <div className="book-leaf book-leaf-right">
          <div className="book-sheet-copy">
          <small>Chapter {page + 1} of {milestoneStories.length}</small>
          <span>{story.age}</span>
          <h3>{story.label}</h3>
          <p>{story.note}</p>
          <button onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1}>Turn the page <Icon name="arrow" size={15}/></button>
          </div>
          <button className="page-corner-turn" onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1} aria-label="Turn to the next milestone"/>
          <span className="page-number">{page * 2 + 2}</span>
        </div>
      </article>
      {turn && targetStory && <div className={`turning-leaf turning-${turn.direction}`} onAnimationEnd={finishTurn} aria-hidden="true">
        <div className="turn-face turn-front">
          {turn.direction === "next"
            ? <div className="turn-face-copy"><small>{story.age}</small><h3>{story.label}</h3><p>{story.note}</p></div>
            : <RealPhotoPlaceholder position="" brief={story.label} src={story.src} alt=""/>}
        </div>
        <div className="turn-face turn-back">
          {turn.direction === "next"
            ? <RealPhotoPlaceholder position="" brief={targetStory.label} src={targetStory.src} alt=""/>
            : <div className="turn-face-copy"><small>{targetStory.age}</small><h3>{targetStory.label}</h3><p>{targetStory.note}</p></div>}
        </div>
      </div>}
      <span className="book-gutter" aria-hidden="true"/>
    </div>
    <div className="book-controls">
      <button onClick={() => turnPage(Math.max(page - 1, 0))} disabled={page === 0 || !!turn} aria-label="Previous milestone"><Icon name="arrow" size={16}/></button>
      <div><span style={{ width: `${((page + 1) / milestoneStories.length) * 100}%` }}/></div>
      <b>{String(page + 1).padStart(2,"0")} / {String(milestoneStories.length).padStart(2,"0")}</b>
      <button onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1 || !!turn} aria-label="Next milestone"><Icon name="arrow" size={16}/></button>
    </div>
  </div>;
}

function LandingPage({ onEnter, onSignIn, onSignUp }: { onEnter: () => void; onSignIn: () => void; onSignUp: () => void }) {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    let scrollFrame = 0;
    const handleScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        setHeaderScrolled(window.scrollY > 36);
        scrollFrame = 0;
      });
    };
    const elements = document.querySelectorAll(".landing-reveal, .story-turn");
    const sections = document.querySelectorAll("#home, #journey, #services, #baby-care, #about");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: "-32% 0px -58% 0px", threshold: 0 });

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    elements.forEach((element) => observer.observe(element));
    sections.forEach((section) => sectionObserver.observe(section));
    return () => {
      observer.disconnect();
      sectionObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return <div className="editorial-landing">
    <header className={`editorial-nav ${headerScrolled ? "is-scrolled" : ""}`}>
      <a href="#home" aria-label="MomCare home"><Logo/></a>
      <nav aria-label="Landing page sections">
        {[["home","Home"],["journey","Care journey"],["services","What we do"],["baby-care","Baby care"],["about","Find support"]].map(([id,label])=><a key={id} className={activeSection===id?"active":""} href={`#${id}`}>{label}</a>)}
      </nav>
      <div><button onClick={onSignIn} className="nav-signin">Sign In</button><button onClick={onSignUp} className="nav-start">Get Started <Icon name="arrow" size={13}/></button></div>
    </header>

    <main>
      <WordmarkCardHero
        word="MOMCARE"
        lines={["MOM", "CARE"]}
        note="Pregnancy planning, recovery notes, infant care logs, and trusted local support kept together in one private care space."
        ctaLabel="Enter your care space"
        ctaHref="#journey"
        onCtaClick={onEnter}
        cards={[
          { name: "Pregnancy", role: "Stage-aware care", place: "Before birth", photo: pregnancyRest },
          { name: "Postpartum", role: "Recovery & wellbeing", place: "After birth", photo: ethiopianMotherAndBaby },
          { name: "Baby care", role: "Little milestones", place: "Birth to age 2", photo: motherAndChildOutdoors },
          { name: "Local support", role: "Care close to home", place: "Addis Ababa", photo: motherCarryingChild },
        ]}
        field="#FDF4F8"
        type="#DB2777"
        height="100svh"
      />

      <StoryTurn chapter="Chapter one" line="Before you meet"/>
      <section id="journey" className="flow-journey">
        <header className="flow-heading landing-reveal"><p>01 · The motherhood journey</p><h2>Care that changes<br/><i>as life changes.</i></h2><span>Three seasons, connected by one continuous thread of trusted support.</span></header>
        <div className="textile-path" aria-hidden="true"><span/><i/><i/><i/></div>
        <article className="flow-stage pregnancy-stage landing-reveal"><RealPhotoPlaceholder position="03" brief="Pregnant woman resting at home" src={pregnancyRest} alt="Pregnant woman resting at home during pregnancy"/><div><small>Pregnancy · Week by week</small><h3>Growing together<br/>before you meet</h3><p>Pregnancy information, baby development, maternal health education, and appointment preparation held in one calm place.</p><button onClick={onEnter}>Follow your pregnancy <Icon name="arrow" size={15}/></button></div></article>
        <article className="flow-stage postpartum-stage landing-reveal"><div><small>Postpartum · Recovery</small><h3>Care for the mother<br/>who has just arrived, too.</h3><p>Recovery guidance, emotional wellness support, and maternal care resources that make room for your needs alongside your baby’s.</p><button onClick={onEnter}>Explore recovery support <Icon name="arrow" size={15}/></button></div><RealPhotoPlaceholder position="04" brief="Mother holding her newborn at home" src={ethiopianMotherAndBaby} alt="Ethiopian mother holding her newborn close in a sunlit home"/></article>
        <article className="flow-stage baby-stage landing-reveal"><RealPhotoPlaceholder position="05" brief="Mother carrying her baby outdoors" src={motherAndChildOutdoors} alt="Mother smiling while carrying her baby close in a colorful wrap"/><div><small>Birth to 24 months</small><h3>Little days become<br/>a lifetime of firsts.</h3><p>Age-based development, vaccination reminders, nutrition information, and gentle infant-care guidance for the first two years.</p><button onClick={onEnter}>See baby care <Icon name="arrow" size={15}/></button></div></article>
      </section>

      <StoryTurn chapter="Chapter two" line="Care becomes a daily rhythm"/>
      <section id="services" className="feature-editorial">
        <header className="feature-title landing-reveal"><p>02 · What MomCare helps you do</p><h2>Keep the practical parts of care<br/><i>clear and close.</i></h2></header>
        <div className="feature-collage">
          <article className="feature-lead landing-reveal"><span>Your care space</span><Icon name="pregnancy" size={27}/><h3>See what matters at your stage—without searching through everything else.</h3><p>Appointments, personal notes, week-based pregnancy information, recovery reflections, and infant-care history stay connected.</p></article>
          <article className="feature-photo-block landing-reveal"><RealPhotoPlaceholder position="06" brief="Mother carrying her child through an open landscape" src={motherCarryingChild} alt="Mother carrying her child while walking through a green rural landscape"/></article>
          <article className="feature-type tall landing-reveal"><Icon name="pregnancy"/><small>Track</small><h3>Pregnancy & postpartum</h3><p>Keep appointments, notes, and stage-aware information connected.</p></article>
          <article className="feature-type rust landing-reveal"><Icon name="heart"/><small>Notice</small><h3>Emotional wellness</h3><p>Private mood check-ins in your own words, never reduced to a score.</p></article>
          <article className="feature-type wide landing-reveal"><div><Icon name="bell"/><small>Remember</small><h3>Appointments & vaccinations</h3></div><p>Gentle reminders for the moments that matter, timed to your care journey.</p></article>
          <article className="feature-type resource landing-reveal"><Icon name="book"/><small>Learn</small><h3>Clear, traceable resources</h3><p>See where health information came from and when it was reviewed.</p></article>
        </div>
      </section>

      <TaglineReveal/>

      <section className="companion-section">
        <RealPhotoPlaceholder className="companion-photo" position="07" brief="Baby being gently fed" src={infantFeeding} alt="Caregiver gently feeding a baby with a spoon"/>
        <div className="companion-copy landing-reveal"><p>03 · Clear information for everyday care</p><h2>Questions arrive<br/><i>in ordinary moments.</i></h2><span>MomCare explains general maternal and infant-care information in plain language, with the source and review date always visible.</span>
          <div className="conversation-flow"><div className="question">How do I begin complementary feeding?</div><div className="answer"><Icon name="book" size={15}/><p>Start with age-appropriate foods and textures while continuing milk feeds. A qualified professional can help with your baby’s individual needs.<small><Icon name="shield" size={11}/> WHO infant feeding guidance · source visible</small></p></div></div>
          <button onClick={onEnter}>Browse trusted guidance <Icon name="arrow" size={15}/></button>
        </div>
      </section>

      <section className="wellbeing-section">
        <div className="wellbeing-copy landing-reveal"><p>04 · Your well-being matters</p><h2>The mother’s heart<br/>belongs in the story.</h2><span>Take a private moment to notice how you are arriving today. MomCare supports reflection and helps you find professional support when you need it.</span>
          <div className="mood-line">{["Steady","Tender","Tired","Hopeful","Bright","Quiet","Supported"].map((mood,index)=><button key={mood} className={index===4?"active":""}><i/>{mood}<small>{12+index} Jun</small></button>)}</div>
        </div>
        <RealPhotoPlaceholder position="08" brief="Mother and baby sharing a quiet outdoor moment" src={motherAndChildOutdoors} alt="Mother holding her baby close outdoors"/>
      </section>

      <StoryTurn chapter="Chapter three" line="Small moments become milestones"/>
      <section id="baby-care" className="milestones-section">
        <header className="milestone-title landing-reveal"><p>05 · Little milestones, big moments</p><h2>Growing is a journey,<br/><i>not a race.</i></h2><span>Follow age-based care information from the first weeks to the second birthday.</span></header>
        <MilestoneBook/>
      </section>

      <StoryTurn chapter="Chapter four" line="The circle of care grows wider"/>
      <section id="about" className="community-section">
        <div className="support-directory landing-reveal">
          <div className="support-directory-head"><div><small>Addis Ababa</small><h3>Care near home</h3></div><Icon name="map" size={22}/></div>
          {[
            ["Hospital","St. Paul’s Hospital Millennium Medical College","Gulele · Maternal care and pediatrics","map"],
            ["Lactation support","Bloom Lactation Support","Bole · Education and home visits","heart"],
            ["Family support","Selam Family Support","Kirkos · Household help and childcare","users"],
          ].map(([type,name,detail,icon])=><article key={name}><span><Icon name={icon as IconName} size={16}/></span><div><small>{type}</small><b>{name}</b><p>{detail}</p></div><Icon name="arrow" size={15}/></article>)}
          <p className="directory-note"><Icon name="shield" size={13}/> Listings are reviewed by MomCare administrators. Availability is confirmed directly with each provider.</p>
        </div>
        <div className="community-copy landing-reveal"><p>06 · A community that supports you</p><h2>Care is stronger<br/><i>when it is connected.</i></h2><span>Find verified professionals, facilities, and maternal services close to home—without exposing your private journal or baby-care logs.</span><RealPhotoPlaceholder position="14" brief="A child receiving preventive care" src={childVaccination} alt="Healthcare professional giving a child a routine vaccination"/><button onClick={onEnter}>Find care near you <Icon name="arrow" size={15}/></button></div>
      </section>

      <section className="faq-section" aria-labelledby="faq-title">
        <header className="faq-heading landing-reveal"><p>Questions before you begin</p><h2 id="faq-title">What families usually want to know</h2></header>
        <div className="faq-list landing-reveal">
          {[
            ["Is MomCare a medical service?","No. MomCare supports education and personal organization. It does not diagnose, prescribe, or replace care from a qualified healthcare professional."],
            ["Who can use the private care space?","Mothers and caregivers can use stage aware pregnancy, postpartum, infant care, and pregnancy loss support experiences."],
            ["Are personal notes shared with providers?","No. Personal journals and care logs remain private. Directory providers do not receive access to them."],
            ["Where does the health information come from?","Educational guidance shows its source and review date so you can understand where the information came from."],
            ["Can I change the care stage later?","Yes. The care space can adapt as needs change, without mixing irrelevant prompts into a more sensitive stage."],
            ["What should I do in an emergency?","Contact a qualified healthcare professional or local emergency service. MomCare is not an emergency or clinical decision service."],
          ].map(([question,answer])=><details key={question}><summary>{question}<Icon name="plus" size={18}/></summary><p>{answer}</p></details>)}
        </div>
      </section>

      <section className="closing-section">
        <RealPhotoPlaceholder position="15" brief="Mother carrying her child through a green landscape" src={motherCarryingChild} alt="Mother carrying her child while walking through a sunlit green landscape"/>
        <div><p>Begin where you are</p><h2>Because Every Mother<br/>Deserves to Feel <i>Supported.</i></h2><span>Begin your motherhood journey with a companion that cares for you and your little one.</span><button onClick={onEnter}>Join MomCare <Icon name="arrow" size={17}/></button></div>
      </section>
    </main>
    <footer className="editorial-footer">
      <div><Logo/><p>Care, held together.</p></div>
      <nav><b>Explore</b><a href="#journey">Motherhood journey</a><a href="#services">Services</a><a href="#about">About MomCare</a></nav>
      <nav><b>Support</b><a href="#services">Find care</a><a href="#about">Safety & trust</a><a href="mailto:hello@momcare.example">Contact</a></nav>
      <div id="privacy" className="footer-note"><Icon name="shield" size={15}/><p>MomCare supports education and organization. It does not replace qualified clinical care.</p><span>Addis Ababa · Ethiopia · Privacy first</span></div>
    </footer>
  </div>;
}

type MomCareAppProps = {
  role?: Role;
  stage?: CareStage;
  page?: string;
  providerType?: ProviderType;
};

export default function App({ role: routeRole, stage: routeStage, page: routePage, providerType: routeProviderType }: MomCareAppProps = {}) {
  const router = useRouter();
  const role = routeRole ?? "caregiver";
  const stage = routeStage ?? "pregnancy";
  const page = routePage ?? "Today";
  const providerType = routeProviderType ?? "professional";
  const [navOpen,setNavOpen]=useState(false);
  const [modal,setModal]=useState<string|null>(null);
  const [modalDate,setModalDate]=useState("2027-07-12");
  const modalTitle=useMemo(()=>modal==="appointment"?"Antenatal appointment":modal==="wellbeing"?"A quiet check-in":modal==="baby"?"Add a baby care log":"Add a personal entry",[modal]);
  const setRole = (nextRole: Role) => router.push(workspacePath(nextRole, stage, nextRole === "caregiver" ? "Today" : "Overview", "professional"));
  const setStage = (nextStage: CareStage) => router.push(workspacePath("caregiver", nextStage, "Today"));
  const setPage = (nextPage: string) => router.push(workspacePath(role, stage, nextPage, providerType));
  const setProviderType = (nextType: ProviderType) => router.push(workspacePath("provider", stage, page, nextType));

  if(!routeRole) return <LandingPage onEnter={()=>router.push("/auth/signup")} onSignIn={()=>router.push("/auth/login")} onSignUp={()=>router.push("/auth/signup")}/>;
  return <div data-role={role} className="app-canvas min-h-screen text-[#3A1430]">
    <div className="canvas-weave" aria-hidden="true"/>
    <div className="cultural-rail" aria-hidden="true">{Array.from({ length: 18 }).map((_, index) => <i key={index}/>)}</div>
    <Sidebar role={role} setRole={setRole} stage={stage} setStage={setStage} page={page} setPage={setPage} open={navOpen} setOpen={setNavOpen} providerType={providerType}/>
    <div className="relative lg:pl-[292px]"><Topbar role={role} setOpen={setNavOpen} providerType={providerType}/><main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8"><div key={`${role}-${page}-${stage}-${providerType}`} className="page-reveal">{role==="caregiver"?(page==="Today"?<TodayPage openLog={setModal} stage={stage}/>:<FeaturePage page={page} openLog={setModal}/>):role==="provider"?<ProviderDashboard page={page} providerType={providerType} onNavigate={setPage} onProviderTypeChange={setProviderType} onLogout={()=>router.push("/")}/>:<AdminDashboard page={page}/>}</div></main></div>
    {modal&&<Modal title={modalTitle} onClose={()=>setModal(null)}><form onSubmit={e=>{e.preventDefault();setModal(null)}} className="mt-6 space-y-4">
      {modal==="wellbeing"?<><div><label className="field-label">Choose words that fit today</label><div className="mt-2 flex flex-wrap gap-2">{["Steady","Tender","Rested","Tired","Hopeful"].map(x=><button type="button" key={x} className="choice-chip">{x}</button>)}</div></div><label className="block"><span className="field-label">A private note</span><textarea className="field h-28 resize-none" placeholder="Write in your own words…"/></label><p className="text-[9px] leading-relaxed text-[#98717e]">This reflection is private and non-scored. MomCare does not diagnose or classify your wellbeing.</p></>:modal==="baby"?<><div><label className="field-label">Log type</label><div className="mt-2 grid grid-cols-3 gap-2">{["Feeding","Sleep","Diaper"].map(x=><button type="button" className="choice-chip !rounded-xl !py-3" key={x}>{x}</button>)}</div></div><label className="block"><span className="field-label">Time</span><input className="field" type="time" defaultValue="12:05"/></label><label className="block"><span className="field-label">Optional note</span><input className="field" placeholder="Add a short detail"/></label></>:<><label className="block"><span className="field-label">Date</span><DateCalendar selectedDates={[modalDate]} onSelectDate={setModalDate} accent="#5d637b" weekStartsOn={1} compact className="mt-2"/></label><label className="block"><span className="field-label">Personal note</span><textarea className="field h-24 resize-none" placeholder="What would you like to remember?"/></label></>}
      </form><button className="primary-button w-full justify-center" onClick={() => setModal(null)}>Save entry <Icon name="check" size={17}/></button>
    </Modal>}
  </div>;
}
