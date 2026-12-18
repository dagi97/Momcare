"use client";

// Applies the persisted MomCare theme to <html> on every page load.
// The mother workspace overrides this live via useMomCareTheme().

import { useEffect } from "react";
import { getStoredTheme } from "@/lib/momcare/theme";

export default function ThemeSync() {
  useEffect(() => {
    document.documentElement.dataset.theme = getStoredTheme();
  }, []);
  return null;
}
