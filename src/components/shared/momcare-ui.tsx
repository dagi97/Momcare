import type { ReactNode } from "react";

export type IconName =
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

export const iconPaths: Record<IconName, ReactNode> = {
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

export function Icon({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className="brand-mark relative grid h-10 w-10 place-items-center rounded-[14px] bg-[#B94F78] text-[#C9829B]">
      <span className="absolute h-4 w-4 rounded-full border-[1.5px] border-current"/>
      <span className="absolute translate-x-[5px] translate-y-[5px] h-2.5 w-2.5 rounded-full bg-[#C9829B]"/>
    </div>
    {!compact && <div><div className="font-display text-[21px] leading-none text-[#352F38]">momcare</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[.19em] text-muted-foreground">Care, held together</div></div>}
  </div>;
}

export function Pill({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "gold" | "berry" | "ink" }) {
  const colors = { sage: "bg-secondary text-[#853653]", gold: "bg-[#E5F2F9] text-[#245477]", berry: "bg-[#EAE3E3] text-[#853653]", ink: "bg-[#352F38] text-white" };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.09em] ${colors[tone]}`}>{children}</span>;
}
