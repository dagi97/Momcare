"use client";

import * as React from "react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const keyOfDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

interface DayCell {
  key: string;
  day: number;
  weekday: number;
  inMonth: boolean;
}

function buildMonth(year: number, month: number, weekStartsOn: 0 | 1): DayCell[] {
  const lead = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - lead + i);
    return { key: keyOfDate(date), day: date.getDate(), weekday: date.getDay(), inMonth: date.getMonth() === month };
  });
}

function monthNames(locale: string) {
  const safe = (style: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(locale, style);
    } catch {
      return new Intl.DateTimeFormat("en-US", style);
    }
  };
  const long = safe({ month: "long" });
  const short = safe({ month: "short" });
  const weekday = safe({ weekday: "short" });
  return {
    monthsLong: Array.from({ length: 12 }, (_, i) => long.format(new Date(2024, i, 1))),
    monthsShort: Array.from({ length: 12 }, (_, i) => short.format(new Date(2024, i, 1))),
    weekdaysShort: Array.from({ length: 7 }, (_, i) => weekday.format(new Date(2024, 0, 7 + i))),
  };
}

export interface DateCalendarProps {
  /** ISO "YYYY-MM-DD" dates shown as selected */
  selectedDates?: string[];
  /** Called with the ISO date when a day is tapped */
  onSelectDate?: (iso: string) => void;
  /** Earliest selectable day, ISO "YYYY-MM-DD" */
  minDate?: string;
  /** Latest selectable day, ISO "YYYY-MM-DD" */
  maxDate?: string;
  /** Accent color for today marker and selected day */
  accent?: string;
  /** Any BCP 47 locale */
  locale?: string;
  /** 0 = Sunday, 1 = Monday */
  weekStartsOn?: 0 | 1;
  /** Month shown first; defaults to the current month */
  defaultMonth?: Date;
  /** Smaller, narrower calendar for tight spaces like form modals */
  compact?: boolean;
  className?: string;
}

const DC_STYLES = `
.dc-root{-webkit-font-smoothing:antialiased}
.dc-day{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:1;border:0;border-radius:999px;background:transparent;color:inherit;font:500 var(--dc-day-size,13px)/1 "Manrope",system-ui,sans-serif;font-variant-numeric:tabular-nums;cursor:pointer;outline:none;transition:background-color .15s ease,color .15s ease,transform .15s ease}
.dc-day:hover:not(:disabled){background:color-mix(in srgb,currentColor 8%,transparent)}
.dc-day:active:not(:disabled){transform:scale(.92)}
.dc-day:focus-visible{box-shadow:0 0 0 2px var(--dc-accent)}
.dc-day:disabled{cursor:default;opacity:.32}
.dc-day[data-out="true"]{opacity:.38}
.dc-day[data-today="true"]{box-shadow:inset 0 0 0 1.5px var(--dc-accent);font-weight:700}
.dc-day[data-selected="true"]{background:var(--dc-accent);color:#fff;font-weight:700;box-shadow:0 4px 10px -4px var(--dc-accent)}
.dc-nav{display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:999px;background:transparent;color:inherit;cursor:pointer;outline:none;transition:background-color .15s ease,transform .15s ease}
.dc-nav:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
.dc-nav:active{transform:scale(.92)}
.dc-nav:focus-visible{box-shadow:0 0 0 2px var(--dc-accent)}
`;

export function DateCalendar({
  selectedDates = [],
  onSelectDate,
  minDate,
  maxDate,
  accent = "var(--mc-forest, #B94F78)",
  locale = "en-US",
  weekStartsOn = 1,
  defaultMonth,
  compact = false,
  className,
}: DateCalendarProps) {
  const todayKey = keyOfDate(new Date());
  const names = React.useMemo(() => monthNames(locale), [locale]);
  const [view, setView] = React.useState(() => {
    const d = defaultMonth ?? new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const cells = React.useMemo(() => buildMonth(view.y, view.m, weekStartsOn), [view.y, view.m, weekStartsOn]);
  const selected = React.useMemo(() => new Set(selectedDates), [selectedDates]);

  const shift = (delta: number) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const goToday = () => {
    const n = new Date();
    setView({ y: n.getFullYear(), m: n.getMonth() });
  };

  const isBlocked = (key: string) => (!!minDate && key < minDate) || (!!maxDate && key > maxDate);
  const onTodayView = todayKey.startsWith(`${view.y}-${pad2(view.m + 1)}-`);

  return (
    <div className={cn("dc-root w-full select-none rounded-2xl border border-border bg-card text-card-foreground shadow-[0_16px_36px_-20px_rgba(0,0,0,.35)]", compact ? "mx-auto max-w-[320px] p-2.5" : "p-3", className)} style={{ ["--dc-accent" as string]: accent, ["--dc-day-size" as string]: compact ? "11px" : "13px" }}>
      <style>{DC_STYLES}</style>

      <div className="mb-1 flex items-center justify-between">
        <button type="button" className="dc-nav" aria-label="Previous month" onClick={() => shift(-1)}>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m14 6-6 6 6 6"/></svg>
        </button>
        <p className={cn("font-bold tracking-[-0.01em]", compact ? "text-[12px]" : "text-[13px]")}>
          {names.monthsLong[view.m]} <span className="font-medium text-muted-foreground">{view.y}</span>
        </p>
        <button type="button" className="dc-nav" aria-label="Next month" onClick={() => shift(1)}>
          <svg viewBox="0 0 24 24" width={compact ? 13 : 15} height={compact ? 13 : 15} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m10 6 6 6-6 6"/></svg>
        </button>
      </div>

      {!onTodayView && (
        <button type="button" onClick={goToday} className="mx-auto mb-1 block rounded-full border border-border px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
          Today
        </button>
      )}

      <div className={cn("grid grid-cols-7 pb-1 text-center font-semibold uppercase tracking-[.12em] text-muted-foreground", compact ? "text-[8.5px]" : "text-[10px]")}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i}>{names.weekdaysShort[(i + weekStartsOn) % 7]}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5" role="grid" aria-label={`${names.monthsLong[view.m]} ${view.y}`}>
        {cells.map((cell) => {
          const blocked = isBlocked(cell.key);
          return (
            <div key={cell.key} role="gridcell" className="flex justify-center">
              <button
                type="button"
                className="dc-day"
                data-out={!cell.inMonth}
                data-today={cell.inMonth && cell.key === todayKey}
                data-selected={cell.inMonth && selected.has(cell.key)}
                disabled={!cell.inMonth || blocked}
                aria-label={`${names.monthsLong[view.m]} ${cell.day}${selected.has(cell.key) ? ", selected" : ""}`}
                aria-pressed={selected.has(cell.key)}
                onClick={() => onSelectDate?.(cell.key)}
              >
                {pad2(cell.day)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DateCalendar;
