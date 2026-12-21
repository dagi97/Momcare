"use client";

// Voice input for MomCare — wraps the Web Speech API (SpeechRecognition) for
// live transcription AND MediaRecorder for storing the actual audio so a
// mother can play back what she said instead of reading a transcript.
//
// Supports English (en-US) and Amharic (am-ET). Gracefully reports when the
// browser lacks support so callers can hide or disable the control.
//
// Privacy: recognition runs in the browser; audio is only stored when the
// caller opts in via `captureAudio` + `onNote`, and only inside the private
// record the mother is editing. Nothing is sent to MomCare servers.

import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceNote } from "@/lib/momcare/types";

export type { VoiceNote };

export type VoiceLang = "en-US" | "am-ET";

export const VOICE_LANGS: { value: VoiceLang; label: string; short: string }[] = [
  { value: "en-US", label: "English", short: "EN" },
  { value: "am-ET", label: "አማርኛ", short: "አማ" },
];

const LANG_KEY = "mc-voice-lang";

export function getVoiceLang(): VoiceLang {
  if (typeof window === "undefined") return "en-US";
  const v = window.localStorage.getItem(LANG_KEY);
  return v === "am-ET" ? "am-ET" : "en-US";
}

export function setVoiceLang(lang: VoiceLang) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ }
}

function isAudioCaptureSupported(): boolean {
  return typeof window !== "undefined" && typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
}

function pickAudioMime(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const c of candidates) if (MediaRecorder.isTypeSupported(c)) return c;
  return "";
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(typeof r.result === "string" ? r.result : "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

// Minimal structural types — the DOM lib doesn't ship SpeechRecognition.
interface SRResultItem { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRResultItem }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SRErrorEvent { error: string; message?: string }
interface SRInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onresult: ((e: SREvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRConstructor = new () => SRInstance;

function getSR(): SRConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRConstructor; webkitSpeechRecognition?: SRConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isVoiceSupported(): boolean {
  return getSR() !== null || isAudioCaptureSupported();
}

export interface UseVoiceInputOptions {
  /** BCP-47 language tag. Defaults to the stored preference (en-US / am-ET). */
  lang?: VoiceLang;
  /** Keep listening until the user stops (dictation). Default true. */
  continuous?: boolean;
  /** Surface interim (not-yet-final) text. Default true. */
  interimResults?: boolean;
  /** Also record the audio so it can be played back. Default false. */
  captureAudio?: boolean;
  /** Called with the full live transcript (final + interim) on every result. */
  onTranscript?: (text: string, isFinal: boolean) => void;
  /** Called once with the recorded VoiceNote when captureAudio stops. */
  onNote?: (note: VoiceNote | null) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface UseVoiceInputReturn {
  isListening: boolean;
  isSupported: boolean;
  /** Live transcript including interim results (empty when idle). */
  transcript: string;
  /** Finalized transcript only. */
  finalTranscript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  toggle: () => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "Microphone permission was denied. Allow mic access to use voice input.",
  "service-not-allowed": "Microphone permission was denied. Allow mic access to use voice input.",
  "no-speech": "No speech detected. Try again.",
  "audio-capture": "No microphone found.",
  "network": "Network error — voice recognition needs a connection.",
  "language-not-supported": "This language isn't supported for voice input.",
};

export function useVoiceInput(opts: UseVoiceInputOptions = {}): UseVoiceInputReturn {
  const { lang, continuous = true, interimResults = true, captureAudio = false, onTranscript, onNote, onEnd, onError } = opts;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);

  const recRef = useRef<SRInstance | null>(null);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const langRef = useRef<VoiceLang>(lang ?? getVoiceLang());
  const cbRef = useRef({ onTranscript, onNote, onEnd, onError });
  cbRef.current = { onTranscript, onNote, onEnd, onError };

  // Audio capture refs.
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioMimeRef = useRef("");
  const audioStartRef = useRef(0);
  const audioGenRef = useRef(0);

  useEffect(() => {
    setSupported(getSR() !== null || isAudioCaptureSupported());
  }, []);

  useEffect(() => {
    langRef.current = lang ?? getVoiceLang();
  }, [lang]);

  const emit = useCallback(() => {
    const full = `${finalRef.current}${interimRef.current}`.replace(/\s+/g, " ").trim();
    setTranscript(full);
    setFinalTranscript(finalRef.current.trim());
    cbRef.current.onTranscript?.(full, false);
  }, []);

  const releaseAudio = useCallback(() => {
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    streamRef.current = null;
    mediaRecRef.current = null;
    chunksRef.current = [];
  }, []);

  const startAudio = useCallback(async (gen: number) => {
    if (!captureAudio || !isAudioCaptureSupported()) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // A newer start/stop happened while we awaited the mic — abandon this one.
      if (gen !== audioGenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mime = pickAudioMime();
      audioMimeRef.current = mime;
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      audioStartRef.current = Date.now();
      rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const durationSec = Math.max(1, Math.round((Date.now() - audioStartRef.current) / 1000));
        const type = audioMimeRef.current || rec.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        if (blob.size > 0) {
          blobToDataUrl(blob).then((url) => cbRef.current.onNote?.({ url, mimeType: type, durationSec })).catch(() => cbRef.current.onNote?.(null));
        } else {
          cbRef.current.onNote?.(null);
        }
        releaseAudio();
      };
      rec.start();
      mediaRecRef.current = rec;
      streamRef.current = stream;
    } catch {
      releaseAudio();
    }
  }, [captureAudio, releaseAudio]);

  const stopAudio = useCallback(() => {
    audioGenRef.current += 1;
    const rec = mediaRecRef.current;
    if (rec && rec.state !== "inactive") {
      try { rec.stop(); } catch { /* onstop still fires or already did */ }
      // Cleanup happens in onstop; do not releaseAudio here or we truncate the clip.
    } else {
      releaseAudio();
    }
  }, [releaseAudio]);

  const start = useCallback(() => {
    const gen = ++audioGenRef.current;
    if (captureAudio) void startAudio(gen);

    const SR = getSR();
    if (!SR) {
      if (!captureAudio) {
        setError("Voice input isn't supported in this browser. Try Chrome or Edge.");
        cbRef.current.onError?.("unsupported");
        return;
      }
      // Audio-only mode: still "listen" for the recording duration.
      setIsListening(true);
      setError(null);
      return;
    }
    // Reuse or recreate the recognition instance.
    if (!recRef.current) {
      const rec = new SR();
      rec.continuous = continuous;
      rec.interimResults = interimResults;
      rec.maxAlternatives = 1;
      rec.onstart = () => { setIsListening(true); setError(null); };
      rec.onend = () => {
        setIsListening(false);
        interimRef.current = "";
        emit();
        cbRef.current.onEnd?.();
        if (captureAudio) stopAudio();
      };
      rec.onerror = (e: SRErrorEvent) => {
        const msg = ERROR_MESSAGES[e.error] ?? `Voice input error: ${e.error}`;
        setError(msg);
        setIsListening(false);
        cbRef.current.onError?.(msg);
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          recRef.current?.abort();
          if (captureAudio) stopAudio();
        }
      };
      rec.onresult = (e: SREvent) => {
        let interim = "";
        let final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          const text = r[0]?.transcript ?? "";
          if (r.isFinal) final += text;
          else interim += text;
        }
        if (final) {
          finalRef.current += final;
          // Ensure a separating space between finalized segments.
          if (finalRef.current && !finalRef.current.endsWith(" ") && !interim.startsWith(" ")) {
            // keep as-is; spacing handled at emit
          }
        }
        interimRef.current = interim;
        const full = `${finalRef.current} ${interimRef.current}`.replace(/\s+/g, " ").trim();
        setTranscript(full);
        setFinalTranscript(finalRef.current.trim());
        cbRef.current.onTranscript?.(full, Boolean(final));
      };
      recRef.current = rec;
    }
    const rec = recRef.current;
    rec.lang = langRef.current;
    rec.continuous = continuous;
    rec.interimResults = interimResults;
    finalRef.current = "";
    interimRef.current = "";
    setTranscript("");
    setFinalTranscript("");
    setError(null);
    try {
      rec.start();
    } catch {
      // Already started — ignore.
    }
  }, [continuous, interimResults, emit, captureAudio, startAudio, stopAudio]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    if (captureAudio) stopAudio();
    setIsListening(false);
  }, [captureAudio, stopAudio]);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else start();
  }, [isListening, start, stop]);

  // Abort on unmount.
  useEffect(() => () => {
    try { recRef.current?.abort(); } catch { /* ignore */ }
    releaseAudio();
  }, [releaseAudio]);

  return { isListening, isSupported: supported, transcript, finalTranscript, error, start, stop, toggle };
}
