"use client";

// Preserves a scrollable element's scroll position across remounts.
//
// Next.js App Router keys every page by its route, so each navigation remounts
// the page component and recreates the sidebar DOM, resetting its scroll to 0.
// This hook saves the scroll offset to sessionStorage on scroll and restores it
// (clamped to the valid range) in useLayoutEffect — before paint — so the
// sidebar keeps its position with no visible jump.

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

export function usePreserveScroll(storageKey: string): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement | null>(null);

  // Restore before paint so there is no visible jump.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved === null) return;
      const top = Number(saved);
      if (!Number.isFinite(top) || top <= 0) return;
      const max = el.scrollHeight - el.clientHeight;
      el.scrollTop = Math.max(0, Math.min(top, max));
    } catch {
      // sessionStorage unavailable (private mode, etc.) — ignore.
    }
  }, [storageKey]);

  // Persist on scroll, throttled via requestAnimationFrame.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          window.sessionStorage.setItem(storageKey, String(el.scrollTop));
        } catch {
          // ignore
        }
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [storageKey]);

  return ref;
}
