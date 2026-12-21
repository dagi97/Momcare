"use client";

// Voice input control — microphone button + EN/አማ language toggle.
// Drop into any text field/textarea; transcript is appended to the value
// the user is editing. Nothing is submitted automatically.

import { useRef, useState } from "react";
import { useVoiceInput, type VoiceNote } from "@/lib/use-voice-input";
import { useVoiceLanguage, VOICE_LANGS } from "@/lib/voice-language";

function MicIcon({ listening }: { listening: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
      {listening && <path d="M8 21h8" strokeWidth="2.4" />}
    </svg>
  );
}

export default function VoiceInputButton({
  value,
  onAppend,
  onVoiceNote,
  disabled,
  label = "Dictate",
}: {
  /** Current field value — used as the base the transcript appends to. */
  value: string;
  /** Called with the new full value (base + transcript). */
  onAppend: (next: string) => void;
  /** When provided, audio is recorded and this is called with the VoiceNote on stop. */
  onVoiceNote?: (note: VoiceNote | null) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [lang, setLang] = useVoiceLanguage();
  const [showLang, setShowLang] = useState(false);
  const baseRef = useRef("");
  const valueRef = useRef(value);
  valueRef.current = value;
  const noteRef = useRef(onVoiceNote);
  noteRef.current = onVoiceNote;

  const voice = useVoiceInput({
    lang,
    captureAudio: Boolean(onVoiceNote),
    onTranscript: (text) => {
      const base = baseRef.current;
      const combined = base.trim().length === 0
        ? text
        : `${base.replace(/\s+$/, "")} ${text}`.trimStart();
      onAppend(combined);
    },
    onNote: (note) => noteRef.current?.(note),
  });

  if (!voice.isSupported) return null;

  function start() {
    baseRef.current = valueRef.current;
    voice.start();
  }

  function toggle() {
    if (voice.isListening) voice.stop();
    else start();
  }

  const activeLang = VOICE_LANGS.find((l) => l.value === lang) ?? VOICE_LANGS[0];
  const recording = voice.isListening && Boolean(onVoiceNote);

  return (
    <span className="mc-voice" data-listening={voice.isListening ? "true" : "false"}>
      <button
        type="button"
        className="mc-voice-mic"
        onClick={toggle}
        disabled={disabled}
        aria-label={voice.isListening ? `Stop ${label.toLowerCase()}` : `${label} by voice (${activeLang.label})`}
        aria-pressed={voice.isListening}
        title={voice.isListening ? "Listening… tap to stop" : `Speak to ${label.toLowerCase()} (${activeLang.label})`}
      >
        <MicIcon listening={voice.isListening} />
      </button>

      <button
        type="button"
        className="mc-voice-lang"
        onClick={() => setShowLang((s) => !s)}
        aria-label="Choose voice language"
        aria-expanded={showLang}
        title={`Voice language: ${activeLang.label}`}
      >
        {activeLang.short}
      </button>

      {showLang && (
        <span className="mc-voice-lang-menu" role="menu">
          {VOICE_LANGS.map((l) => (
            <button
              key={l.value}
              type="button"
              role="menuitemradio"
              aria-checked={lang === l.value}
              className={lang === l.value ? "is-active" : ""}
              onClick={() => { setLang(l.value); setShowLang(false); }}
            >
              {l.label}
            </button>
          ))}
        </span>
      )}

      {voice.isListening && (
        <span className="mc-voice-status" role="status">
          <span className="mc-voice-dot" /> {recording ? "Recording" : "Listening"} ({activeLang.short})…
        </span>
      )}
      {voice.error && !voice.isListening && (
        <span className="mc-voice-error" role="alert">{voice.error}</span>
      )}
    </span>
  );
}
