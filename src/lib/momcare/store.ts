"use client";

// Client-side persistence layer for the mother-side platform.
// Uses localStorage as a stand-in for the future FastAPI/PostgreSQL backend.
// All data is scoped per userId. Swap the internals for fetch() calls later —
// the exported API surface stays the same.

import { useSyncExternalStore } from "react";
import type { MomCareDatabase, ID } from "./types";
import { emptyDatabase } from "./seed";

const STORAGE_KEY = "momcare_db_v1";
const SESSION_KEY = "momcare_session_v1";

let db: MomCareDatabase | null = null;
const EMPTY_DB = emptyDatabase();
const listeners = new Set<() => void>();

function loadDb(): MomCareDatabase {
  if (db) return db;
  if (typeof window === "undefined") return emptyDatabase();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    db = raw ? { ...emptyDatabase(), ...(JSON.parse(raw) as MomCareDatabase) } : emptyDatabase();
  } catch {
    db = emptyDatabase();
  }
  return db ?? emptyDatabase();
}

function persist() {
  if (typeof window === "undefined" || !db) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}

export function getDb(): MomCareDatabase {
  return loadDb();
}

export function updateDb(mutator: (draft: MomCareDatabase) => void): void {
  const current = loadDb();
  // Shallow-clone top level so React sees a new reference.
  db = { ...current };
  mutator(db);
  persist();
}

export function resetDb(next?: MomCareDatabase): void {
  db = next ?? emptyDatabase();
  persist();
}

// ---- Session (stand-in for JWT session) ----

export function getSessionUserId(): ID | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function setSessionUserId(id: ID | null): void {
  if (typeof window === "undefined") return;
  if (id) {
    window.localStorage.setItem(SESSION_KEY, id);
    // Stamp the login so session-scoped UI (e.g. the guide) can detect a
    // fresh sign-in even when navigation is client-side.
    try { window.sessionStorage.setItem("mc-login-ts", String(Date.now())); } catch { /* ignore */ }
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
  listeners.forEach((l) => l());
}

// ---- React binding ----

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMomCareDb(): MomCareDatabase {
  return useSyncExternalStore(subscribe, () => loadDb(), () => EMPTY_DB);
}

export function useSessionUserId(): ID | null {
  return useSyncExternalStore(subscribe, getSessionUserId, () => null);
}

// ---- ID + hashing helpers ----

export function uid(): ID {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Stand-in password hashing (SHA-256 via Web Crypto, hex).
 * NOT a substitute for server-side hashing — the real backend must use
 * bcrypt/argon2. This only avoids storing plain text in the demo.
 */
export async function hashPassword(password: string): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    // Non-secure-context fallback: still not plain text, but weak. Backend will replace.
    let h = 0;
    const s = `mc::${password}`;
    for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    return `weak-${(h >>> 0).toString(16)}`;
  }
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`momcare::${password}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
