"use client";

// Global voice-language preference (English / Amharic), persisted to
// localStorage and shared via useSyncExternalStore so every voice control
// stays in sync without prop drilling.

import { useSyncExternalStore } from "react";
import { getVoiceLang, setVoiceLang, VOICE_LANGS, type VoiceLang } from "./use-voice-input";

const KEY = "mc-voice-lang";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}

function emit() { listeners.forEach((l) => l()); }

export function useVoiceLanguage(): [VoiceLang, (l: VoiceLang) => void] {
  const lang = useSyncExternalStore(subscribe, getVoiceLang, () => "en-US" as VoiceLang);
  function set(lang: VoiceLang) {
    setVoiceLang(lang);
    emit();
  }
  return [lang, set];
}

export { VOICE_LANGS };
export type { VoiceLang };
