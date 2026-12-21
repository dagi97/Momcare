"use client";

// Collects voice notes dictated inside a form, keyed by field name, so they
// can be saved onto the record on submit. Pair with Field/TextArea's
// `onVoiceNote` prop.

import { useCallback, useRef } from "react";
import type { VoiceNote, VoiceNotes } from "@/lib/momcare/types";

export function useVoiceNotes() {
  const ref = useRef<VoiceNotes>({});

  /** Pass to Field/TextArea `onVoiceNote`. */
  const onVoiceNote = useCallback((name: string, note: VoiceNote | null) => {
    if (note) ref.current[name] = note;
    else delete ref.current[name];
  }, []);

  /** Returns the collected notes, or undefined when empty (for optional fields). */
  const get = useCallback((): VoiceNotes | undefined => {
    return Object.keys(ref.current).length > 0 ? { ...ref.current } : undefined;
  }, []);

  /** Pre-populate from an existing record when editing. */
  const set = useCallback((notes?: VoiceNotes) => {
    ref.current = { ...(notes ?? {}) };
  }, []);

  const clear = useCallback(() => { ref.current = {}; }, []);

  return { onVoiceNote, get, set, clear };
}
