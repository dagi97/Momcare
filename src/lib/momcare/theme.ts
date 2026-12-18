"use client";

// Centralized MomCare theme system.
// Resolves the mother's journey (pregnancy gender knowledge / actual baby
// gender postpartum) into one of three themes and applies it globally via
// `data-theme` on <html>. All colors live in index.css as CSS variables.

import { useEffect } from "react";
import { useMomCareDb, useSessionUserId } from "./store";
import { getMotherJourney } from "./stage";
import type { MomCareDatabase, ID } from "./types";

export type MomCareTheme = "girl" | "boy" | "mixed";

export const THEME_STORAGE_KEY = "mc-theme";

/** Normalize an Infant.gender string to the theme vocabulary. */
function normGender(g?: string): "female" | "male" | undefined {
  if (g === "female" || g === "girl") return "female";
  if (g === "male" || g === "boy") return "male";
  return undefined;
}

/**
 * Resolve the theme for a mother.
 * - Postpartum/infant: actual baby gender(s). One girl → pink, one boy → blue,
 *   boys only → blue, girls only → pink, mixed or unknown → combined.
 * - Pregnancy: the recorded babyGender (unknown/absent → combined).
 * - No data (loss pathway, pre-onboarding) → combined brand theme.
 */
export function resolveMotherTheme(db: MomCareDatabase, userId: ID | null): MomCareTheme {
  if (!userId) return "mixed";
  const journey = getMotherJourney(db, userId);

  // Postpartum: prefer actual infant records.
  if (journey.infants.length > 0) {
    const genders = new Set(
      journey.infants.map((i) => normGender(i.gender)).filter((g): g is "female" | "male" => Boolean(g))
    );
    const hasUnknown = journey.infants.some((i) => !normGender(i.gender));
    if (hasUnknown || genders.size !== 1) return "mixed";
    return genders.has("female") ? "girl" : "boy";
  }

  // Pregnancy: use the recorded baby gender.
  const bg = journey.activePregnancy?.babyGender;
  if (bg === "female") return "girl";
  if (bg === "male") return "boy";
  return "mixed";
}

/** Read the last-applied theme (used by auth/landing before login). */
export function getStoredTheme(): MomCareTheme {
  if (typeof window === "undefined") return "mixed";
  const v = window.localStorage.getItem(THEME_STORAGE_KEY);
  return v === "girl" || v === "boy" ? v : "mixed";
}

function applyTheme(theme: MomCareTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Hook for the mother workspace: resolves the theme from live data and
 * applies it to <html>. Re-runs whenever the database changes, so editing
 * baby gender in Settings switches the theme instantly.
 */
export function useMomCareTheme(): MomCareTheme {
  const db = useMomCareDb();
  const userId = useSessionUserId();
  const theme = resolveMotherTheme(db, userId);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return theme;
}
