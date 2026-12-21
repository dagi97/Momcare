"use client";

// Voice note playback — lets a mother listen to what she dictated instead of
// reading the transcript. Compact pill with play/pause + duration.

import { useEffect, useRef, useState } from "react";
import type { VoiceNote, VoiceNotes } from "@/lib/momcare/types";

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
      <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
    </svg>
  );
}

function formatSec(sec: number) {
  if (!sec || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VoiceNotePlayer({ note, label }: { note: VoiceNote; label?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(note.durationSec || 0);

  useEffect(() => {
    const audio = new Audio(note.url);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => { if (audio.duration && isFinite(audio.duration)) setDuration(audio.duration); };
    audio.ontimeupdate = () => setCurrent(audio.currentTime);
    audio.onended = () => { setPlaying(false); setCurrent(0); };
    audioRef.current = audio;
    return () => { audio.pause(); audio.src = ""; audioRef.current = null; };
  }, [note.url]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); }
    else { void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  }

  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <button
      type="button"
      className="mc-voice-note"
      onClick={toggle}
      aria-label={playing ? "Pause voice note" : "Play voice note"}
      title={label ? `Play voice note — ${label}` : "Play voice note"}
    >
      <span className="mc-voice-note-icon">{playing ? <PauseIcon /> : <PlayIcon />}</span>
      <span className="mc-voice-note-bar"><i style={{ width: `${pct}%` }} /></span>
      <span className="mc-voice-note-time">{formatSec(playing || current > 0 ? current : duration)}</span>
    </button>
  );
}

/** Renders every stored voice note for a record, prettifying field names. */
export function VoiceNoteList({ notes, labels }: { notes?: VoiceNotes; labels?: Record<string, string> }) {
  if (!notes) return null;
  const entries = Object.entries(notes).filter(([, n]) => n && n.url);
  if (entries.length === 0) return null;
  return (
    <span className="mc-voice-notes">
      {entries.map(([field, note]) => (
        <VoiceNotePlayer key={field} note={note} label={labels?.[field] ?? field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())} />
      ))}
    </span>
  );
}
