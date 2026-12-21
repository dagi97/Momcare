"use client";

// Shared UI primitives for mother-side pages.
// Reuses the existing design tokens (forest/sage/terracotta palette).

import { useState, useEffect, type ReactNode, type FormEvent, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import type { StaticImageData } from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ZodType } from "zod";
import DateCalendar from "@/components/ui/date-calendar";
import TimePicker from "@/components/ui/time-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VoiceInputButton from "@/components/voice/voice-input-button";
import type { VoiceNote } from "@/lib/momcare/types";
import { useMomCareDb, useSessionUserId, updateDb, uid } from "@/lib/momcare/store";
import { getMotherJourney } from "@/lib/momcare/stage";
import { todayIso, formatDate, formatDateTime } from "@/lib/momcare/dates";

export { todayIso, formatDate, formatDateTime };

export function useUser() {
  const db = useMomCareDb();
  const userId = useSessionUserId();
  const user = db.users.find((u) => u.id === userId);
  const journey = userId ? getMotherJourney(db, userId) : null;
  return { db, userId, user, journey };
}

const INFANT_KEY = "mc-selected-infant";

/**
 * Selected baby for baby-care pages. Persists per session so a mother of
 * twins can switch between Baby A / Baby B without losing her place.
 * Falls back to the first infant when nothing is selected.
 */
export function useSelectedInfant<T extends { id: string }>(infants: T[]) {
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return sessionStorage.getItem(INFANT_KEY);
  });

  useEffect(() => {
    if (infants.length === 0) return;
    if (!selectedId || !infants.some((i) => i.id === selectedId)) {
      setSelectedId(infants[0].id);
    }
  }, [infants, selectedId]);

  function select(id: string) {
    setSelectedId(id);
    try { sessionStorage.setItem(INFANT_KEY, id); } catch { /* ignore */ }
  }

  const infant = infants.find((i) => i.id === selectedId) ?? infants[0];
  // Pages guard on infants.length === 0 before use, so infant is defined there.
  return { infant: infant as T, selectedId: infant?.id ?? null, select };
}

/** Compact baby switcher shown at the top of baby-care pages when 2+ babies exist. */
export function BabySwitcher({ infants, selectedId, onSelect }: {
  infants: { id: string; name: string; tempLabel?: string }[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (infants.length < 2) return null;
  return (
    <div className="mc-baby-switcher" role="tablist" aria-label="Choose a baby">
      {infants.map((i) => (
        <button
          key={i.id}
          type="button"
          role="tab"
          aria-selected={selectedId === i.id}
          className={`mc-baby-tab ${selectedId === i.id ? "is-active" : ""}`}
          onClick={() => onSelect(i.id)}
        >
          {i.name}
          {i.tempLabel && <small>{i.tempLabel}</small>}
        </button>
      ))}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mc-panel ${className}`}>
      {(title || action) && (
        <header className="mc-panel-head">
          {title && <h2>{title}</h2>}
          {action}
        </header>
      )}
      <div className="mc-panel-body">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="mc-stat">
      <span>{label}</span>
      <b>{value}</b>
      {hint && <small>{hint}</small>}
    </div>
  );
}
export function PageHero({ image, eyebrow, title, subtitle, badge }: {
  image: StaticImageData; eyebrow: string; title: string; subtitle: string; badge?: ReactNode;
}) {
  return (
    <div className="mc-hero">
      <img src={image.src} alt="" />
      <div className="mc-hero-content">
        <div>
          <span className="mc-hero-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {badge && <div className="mc-hero-badge">{badge}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="mc-empty">
      <span className="mc-empty-icon">○</span>
      <b>{title}</b>
      <p>{body}</p>
      {action}
    </div>
  );
}

function DatePickerControl({ name, value, onChange, min, max, open, setOpen }: {
  name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  min?: string; max?: string; open: boolean; setOpen: (o: boolean) => void;
}) {
  return (
    <div className="mc-date-anchor">
      <button type="button" className="mc-calendar-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="mc-calendar-toggle-left">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "0 0 auto", color: "var(--mc-forest, #B94F78)" }}>
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M16 3v4M8 3v4M3 10h18" />
          </svg>
          <span>{value ? formatDate(value) : "Choose a date"}</span>
        </span>
        <small>{open ? "Hide" : "Pick"}</small>
      </button>
      {open && (
        <>
          <div className="mc-pop-backdrop" onClick={() => setOpen(false)} aria-hidden />
          <div className="mc-date-pop">
            <DateCalendar
              selectedDates={value ? [value] : []}
              onSelectDate={(iso) => {
                onChange({ currentTarget: { name, value: iso } } as unknown as ChangeEvent<HTMLInputElement>);
                setOpen(false);
              }}
              minDate={min}
              maxDate={max}
              accent="var(--mc-forest, #B94F78)"
              weekStartsOn={1}
              compact
            />
          </div>
        </>
      )}
    </div>
  );
}

function DateField({ label, name, value, onChange, required, min, max }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  required?: boolean; min?: string; max?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mc-field">
      <span>{label}{required ? " *" : ""}</span>
      <DatePickerControl name={name} value={value} onChange={onChange} min={min} max={max} open={open} setOpen={setOpen} />
    </div>
  );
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

function TimeField({ label, name, value, onChange, required }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  required?: boolean;
}) {
  return (
    <div className="mc-field">
      <span>{label}{required ? " *" : ""}</span>
      <TimePicker
        className="mc-time-compact"
        value={to12h(value)}
        onChange={(v) => onChange({ currentTarget: { name, value: to24h(v) } } as unknown as ChangeEvent<HTMLInputElement>)}
        defaultToCurrent={false}
        showCurrentTimeButton
      />
    </div>
  );
}

function DateTimeField({ label, name, value, onChange, required }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [datePart, timePart] = (value || "").split("T");
  const emit = (d: string, t: string) => {
    onChange({ currentTarget: { name, value: d ? `${d}T${t || "00:00"}` : "" } } as unknown as ChangeEvent<HTMLInputElement>);
  };
  return (
    <div className="mc-field">
      <span>{label}{required ? " *" : ""}</span>
      <div className="mc-dt-row">
        <div className="mc-dt-date">
          <DatePickerControl name={name} value={datePart ?? ""} onChange={(e) => emit((e.currentTarget as HTMLInputElement).value, timePart ?? "")} open={open} setOpen={setOpen} />
        </div>
        <div className="mc-dt-time">
          <TimePicker
            className="mc-time-compact"
            value={to12h(timePart ?? "")}
            onChange={(v) => emit(datePart ?? "", to24h(v))}
            defaultToCurrent={false}
            showCurrentTimeButton={false}
          />
        </div>
      </div>
    </div>
  );
}

const SELECT_EMPTY = "__mc_empty__";

// Free-text input types that benefit from voice dictation. Dates, times,
// numbers, passwords, selects and pickers are excluded on purpose.
const VOICE_INPUT_TYPES = new Set(["text", "email", "tel", "url", "search"]);

function SelectField({ label, name, value, onChange, required, options }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  required?: boolean; options: { value: string; label: string }[];
}) {
  const hasEmpty = options.some((o) => o.value === "");
  return (
    <div className="mc-field">
      <span>{label}{required ? " *" : ""}</span>
      <Select
        name={name}
        required={required}
        value={value === "" ? (hasEmpty ? SELECT_EMPTY : undefined) : value}
        onValueChange={(v) => onChange({ currentTarget: { name, value: v === SELECT_EMPTY ? "" : v } } as unknown as ChangeEvent<HTMLSelectElement>)}
      >
        <SelectTrigger className="mc-select-trigger">
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value === "" ? SELECT_EMPTY : o.value} value={o.value === "" ? SELECT_EMPTY : o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function Field({ label, name, value, onChange, type = "text", placeholder, required, min, max, step, options, voice = true, onVoiceNote }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  type?: string; placeholder?: string; required?: boolean; min?: string; max?: string; step?: string;
  options?: { value: string; label: string }[];
  /** Show a voice-dictation button. Defaults to true for free-text types. */
  voice?: boolean;
  /** When provided, dictated audio is recorded and reported here keyed by field name. */
  onVoiceNote?: (name: string, note: VoiceNote | null) => void;
}) {
  if (type === "date") {
    return <DateField label={label} name={name} value={value} onChange={onChange} required={required} min={min} max={max} />;
  }
  if (type === "time") {
    return <TimeField label={label} name={name} value={value} onChange={onChange} required={required} />;
  }
  if (type === "datetime-local") {
    return <DateTimeField label={label} name={name} value={value} onChange={onChange} required={required} />;
  }
  if (options) {
    return <SelectField label={label} name={name} value={value} onChange={onChange} required={required} options={options} />;
  }
  const showVoice = voice && VOICE_INPUT_TYPES.has(type);
  const handleVoice = (next: string) => {
    onChange({ currentTarget: { name, value: next } } as unknown as ChangeEvent<HTMLInputElement>);
  };
  return (
    <label className="mc-field">
      <span>{label}</span>
      <span className="mc-field-control">
        <input name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} required={required} min={min} max={max} step={step} />
        {showVoice && <VoiceInputButton value={value} onAppend={handleVoice} onVoiceNote={onVoiceNote ? (note) => onVoiceNote(name, note) : undefined} />}
      </span>
    </label>
  );
}

export function TextArea({ label, name, value, onChange, placeholder, rows = 4, voice = true, onVoiceNote }: {
  label: string; name: string; value: string; onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void; placeholder?: string; rows?: number;
  /** Show a voice-dictation button. Default true. */
  voice?: boolean;
  /** When provided, dictated audio is recorded and reported here keyed by field name. */
  onVoiceNote?: (name: string, note: VoiceNote | null) => void;
}) {
  const handleVoice = (next: string) => {
    onChange({ currentTarget: { name, value: next } } as unknown as ChangeEvent<HTMLTextAreaElement>);
  };
  return (
    <label className="mc-field">
      <span>{label}</span>
      <span className="mc-field-control mc-field-control-area">
        <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={rows} />
        {voice && <VoiceInputButton value={value} onAppend={handleVoice} onVoiceNote={onVoiceNote ? (note) => onVoiceNote(name, note) : undefined} />}
      </span>
    </label>
  );
}

export function Button({ children, onClick, type = "button", variant = "primary", disabled, guide }: {
  children: ReactNode; onClick?: () => void; type?: "button" | "submit"; variant?: "primary" | "secondary" | "danger" | "ghost"; disabled?: boolean;
  /** Optional data-guide hook used by the MomCare virtual guide tour. */
  guide?: string;
}) {
  return <button type={type} className={`mc-btn mc-btn-${variant}`} onClick={onClick} disabled={disabled} data-guide={guide}>{children}</button>;
}

function TrashIcon() {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
}

function PencilIcon() {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>;
}

export function ConfirmButton({ label, confirmLabel = "Confirm?", onConfirm }: {
  label: string; confirmLabel?: string; onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      className={`mc-pill mc-pill-danger${armed ? " is-armed" : ""}`}
      onClick={() => {
        if (armed) { onConfirm(); setArmed(false); }
        else setArmed(true);
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : <><TrashIcon />{label}</>}
    </button>
  );
}

export function EditPill({ onClick, label = "Edit" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="mc-pill mc-pill-edit" onClick={onClick}>
      <PencilIcon />{label}
    </button>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "warn" }) {
  return <p className={`mc-notice mc-notice-${tone}`}>{children}</p>;
}

// Popup shell for add/edit forms — renders the backdrop + centered modal card.
export function FormModal({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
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

export function ArticleCard({ article, onOpen }: { article: { id: string; title: string; description: string; category: string; lastReviewed: string }; onOpen: () => void }) {
  return (
    <button type="button" className="mc-article-card" onClick={onOpen}>
      <span className="mc-article-cat">{article.category.replace("_", " ")}</span>
      <b>{article.title}</b>
      <p>{article.description}</p>
      <small>Reviewed {formatDate(article.lastReviewed)}</small>
    </button>
  );
}

export function ArticleModal({ article, onClose }: { article: { title: string; description: string; content: string; sourceName: string; sourceUrl?: string; lastReviewed: string; category: string } | null; onClose: () => void }) {
  if (!article) return null;
  return createPortal(
    <div className="mc-modal-backdrop" onClick={onClose}>
      <div className="mc-modal" onClick={(e) => e.stopPropagation()}>
        <header>
          <span className="mc-article-cat">{article.category.replace("_", " ")}</span>
          <button className="mc-modal-close" onClick={onClose} aria-label="Close">×</button>
        </header>
        <h2>{article.title}</h2>
        <p className="mc-modal-desc">{article.description}</p>
        <div className="mc-modal-body">{article.content}</div>
        <footer>
          <span>Source: {article.sourceName}</span>
          {article.sourceUrl && <a href={article.sourceUrl} target="_blank" rel="noreferrer">View source ↗</a>}
          <span>Last reviewed {formatDate(article.lastReviewed)}</span>
        </footer>
      </div>
    </div>,
    document.body
  );
}

// Simple SVG line chart for weight/growth history.
export function LineChart({ points, label, unit, height = 160 }: { points: { date: string; value: number }[]; label: string; unit: string; height?: number }) {
  if (points.length < 2) return <EmptyState title="Not enough data" body={`Add at least two ${label.toLowerCase()} entries to see a chart.`} />;
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const values = sorted.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 600, h = height, pad = 30;
  const coords = sorted.map((p, i) => ({
    x: pad + (i / (sorted.length - 1)) * (w - pad * 2),
    y: h - pad - ((p.value - min) / range) * (h - pad * 2),
    ...p,
  }));
  const path = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  return (
    <div className="mc-chart">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ height }}>
        <path d={path} fill="none" stroke="#B94F78" strokeWidth="2" />
        {coords.map((c, i) => <circle key={`${c.date}-${i}`} cx={c.x} cy={c.y} r="3" fill="#C9829B" />)}
      </svg>
      <div className="mc-chart-labels">
        <span>{formatDate(sorted[0].date)}</span>
        <span>{min.toFixed(1)}–{max.toFixed(1)} {unit}</span>
        <span>{formatDate(sorted[sorted.length - 1].date)}</span>
      </div>
    </div>
  );
}

// Generic CRUD form helper — creates a record via updateDb.
export function useCreateRecord<T extends object>(collection: keyof ReturnType<typeof useMomCareDb>, userId: string | null) {
  return (record: T) => {
    if (!userId) return;
    updateDb((d) => {
      (d[collection] as unknown[]).push({ ...record, id: uid(), userId, createdAt: new Date().toISOString() });
    });
  };
}

export function useDeleteRecord(collection: keyof ReturnType<typeof useMomCareDb>, id: string) {
  return () => {
    updateDb((d) => {
      const arr = d[collection] as { id: string }[];
      const idx = arr.findIndex((r) => r.id === id);
      if (idx >= 0) arr.splice(idx, 1);
    });
  };
}

export function useUpdateRecord(collection: keyof ReturnType<typeof useMomCareDb>, id: string) {
  return (patch: Record<string, unknown>) => {
    updateDb((d) => {
      const arr = d[collection] as { id: string }[];
      const rec = arr.find((r) => r.id === id);
      if (rec) Object.assign(rec, patch);
    });
  };
}

export function useDraft(initial: Record<string, string>, schema: ZodType<Record<string, string>, Record<string, string>>) {
  const form = useForm<Record<string, string>>({ defaultValues: initial, resolver: zodResolver(schema), mode: "onSubmit" });
  for (const name of Object.keys(initial)) form.register(name);
  const draft = form.watch();
  const setDraft = (next: Record<string, string> | ((previous: Record<string, string>) => Record<string, string>)) => {
    const values = typeof next === "function" ? next(form.getValues()) : next;
    for (const [name, value] of Object.entries(values)) {
      form.setValue(name, value, { shouldDirty: true });
    }
  };
  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.currentTarget;
    form.setValue(name, value, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
  };
  const submit = (save: () => void | Promise<void>) => form.handleSubmit(() => save());
  return { draft, setDraft, onChange, reset: () => form.reset(initial), submit, errors: form.formState.errors };
}

export function FormErrors({ errors }: { errors: object }) {
  const entries: [string, unknown][] = Object.entries(errors);
  const messages = entries.flatMap(([name, error]) =>
    error && typeof error === "object" && "message" in error && typeof error.message === "string"
      ? [{ name, message: error.message }] : []);
  if (!messages.length) return null;
  return <div className="mc-notice mc-notice-warn" role="alert">{messages.map(({ name, message }) => <p key={name}>{message}</p>)}</div>;
}

export function submitForm(e: FormEvent) {
  e.preventDefault();
}
