"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import GuideCharacter from "./GuideCharacter";
import GuideSpeechBubble from "./GuideSpeechBubble";
import GuidePanel from "./GuidePanel";
import {
  WELCOME_TEXT,
  TOUR_DONE_TEXT,
  tourFor,
  tipFor,
  type GuideState,
  type GuideStep,
} from "./guide-types";

type Mode = "hidden" | "welcome" | "tour" | "perch" | "tip";
type Spot = { x: number; y: number; w: number; h: number } | null;
type WtItem = { slug: string; label: string };

const PERCH = { right: 18, bottom: 18 };
const CHAR_W = 96;
const CHAR_H = 108;
const LS_TIPS = "mc-guide-tips-seen";
const SS_READY = "mc-guide-ready";

function lsGet(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function ssGet(key: string): string | null {
  try { return window.sessionStorage.getItem(key); } catch { return null; }
}
function ssSet(key: string, v: string) {
  try { window.sessionStorage.setItem(key, v); } catch { /* ignore */ }
}
function tipsSeen(): Set<string> {
  try { return new Set(JSON.parse(window.localStorage.getItem(LS_TIPS) ?? "[]") as string[]); }
  catch { return new Set(); }
}
function markTipSeen(slug: string) {
  const s = tipsSeen();
  s.add(slug);
  try { window.localStorage.setItem(LS_TIPS, JSON.stringify([...s])); } catch { /* ignore */ }
}

/** Resolve a step's target element; returns its viewport rect or null. */
function resolveTarget(selector?: string): DOMRect | null {
  if (!selector) return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  return r;
}

/** Read the real sidebar nav links, top to bottom, deduped by slug. */
function readNavItems(): WtItem[] {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".mc-sidebar a.nav-item"));
  const seen = new Set<string>();
  const items: WtItem[] = [];
  for (const a of links) {
    const slug = a.getAttribute("href")?.split("/").filter(Boolean).pop() ?? "";
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    items.push({ slug, label: a.querySelector(".nav-label")?.textContent?.trim() || slug });
  }
  return items;
}

/**
 * Module-level session state. MotherWorkspace (and this guide) remounts on
 * every section navigation, so React state alone cannot survive a route
 * change. This object lives for the whole JS session (= one login) and is
 * reset on full page reload.
 */
const guideSession = {
  welcomed: false,
  active: false,
  wtItems: [] as WtItem[],
  wtIndex: 0,
  wtPhase: "tap" as "tap" | "page",
  pageIdx: 0,
  isOutro: false,
  pageSlug: "",
};

/** Outro steps after all sections: profile identity + notifications. */
const OUTRO_STEPS: GuideStep[] = [
  {
    id: "profile",
    pose: "explaining",
    target: ".profile-dock",
    text: "This is you — your photo and name up here. Tap it anytime to open Settings for your account, privacy, and preferences.",
  },
  {
    id: "bell",
    pose: "pointing",
    target: ".mc-bell",
    text: "The bell holds your reminders and updates — tap it whenever you want to see what's new.",
  },
  {
    id: "done",
    pose: "celebrating",
    text: TOUR_DONE_TEXT,
  },
];

export default function MomCareGuide({ section }: { section: string; stage: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("hidden");
  const [pose, setPose] = useState<GuideState>("idle");
  const [bubbleText, setBubbleText] = useState("");
  const [bubbleHint, setBubbleHint] = useState<string | null>(null);
  const [spot, setSpot] = useState<Spot>(null);
  const [charPos, setCharPos] = useState({ x: -200, y: -200 });
  const [panelOpen, setPanelOpen] = useState(false);
  const [entering, setEntering] = useState(false);
  const [bubbleBelow, setBubbleBelow] = useState(false);
  const [actionLabel, setActionLabel] = useState<string | null>(null);
  const [actionTo, setActionTo] = useState<string | null>(null);

  // Walkthrough state
  const [wtIndex, setWtIndex] = useState(0);
  const [wtPhase, setWtPhase] = useState<"tap" | "page">("tap");
  const [isOutro, setIsOutro] = useState(false);
  const [pageSteps, setPageSteps] = useState<GuideStep[]>([]);
  const [pageIdx, setPageIdx] = useState(0);
  const [waitingNav, setWaitingNav] = useState(false);

  const timers = useRef<number[]>([]);
  const runId = useRef(0);
  const welcomedRef = useRef(false);
  const wtItemsRef = useRef<WtItem[]>([]);
  const sectionRef = useRef(section);
  const prevSectionRef = useRef(section);
  const spotTargetRef = useRef<string | null>(null);

  useEffect(() => {
    sectionRef.current = section;
  }, [section]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  }, []);

  // Position the character beside a target rect (or free-floating corner).
  const placeNear = useCallback((rect: DOMRect | null) => {
    if (!rect) {
      setBubbleBelow(false);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const x = Math.max(12, Math.min(vw - CHAR_W - PERCH.right, vw - 292));
      setCharPos({ x, y: vh - CHAR_H - PERCH.bottom - 120 });
      setSpot(null);
      spotTargetRef.current = null;
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const BUBBLE_W = 280;
    const need = CHAR_W + BUBBLE_W + 40;
    const cy = rect.top + rect.height / 2 - CHAR_H / 2;
    let x = 0;
    let y = cy;
    let below = false;

    if (vw - rect.right >= need) {
      x = rect.right + 18;
    } else if (rect.left >= need) {
      x = rect.left - CHAR_W - 18;
    } else if (rect.bottom + CHAR_H + 20 <= vh - 12) {
      below = true;
      x = rect.left + rect.width / 2 - CHAR_W / 2;
      y = rect.bottom + 16;
    } else if (rect.top - CHAR_H - 20 >= 12) {
      x = rect.left + rect.width / 2 - CHAR_W / 2;
      y = rect.top - CHAR_H - 16;
      below = true;
    } else {
      setBubbleBelow(false);
      const fx = Math.max(12, Math.min(vw - CHAR_W - PERCH.right, vw - 292));
      setCharPos({ x: fx, y: vh - CHAR_H - PERCH.bottom - 120 });
      setSpot(null);
      spotTargetRef.current = null;
      return;
    }

    x = Math.max(12, Math.min(x, vw - CHAR_W - 12));
    if (x + BUBBLE_W > vw - 12) x = Math.max(12, vw - BUBBLE_W - 12);
    y = Math.max(12, Math.min(y, vh - CHAR_H - 12));
    if (!below && y - 150 < 8) below = true;

    setBubbleBelow(below);
    setCharPos({ x, y });
    setSpot({ x: rect.left, y: rect.top, w: rect.width, h: rect.height });
  }, []);

  /** Present a tour-mode step: set text/pose, then spotlight its target. */
  const present = useCallback((step: GuideStep, after?: () => void) => {
    setPose(step.pose);
    setBubbleText(step.text);
    setActionLabel(step.actionLabel ?? null);
    setActionTo(step.actionTo ?? null);
    spotTargetRef.current = step.target ?? null;
    later(() => {
      const rect = resolveTarget(step.target);
      placeNear(rect);
      setMode("tour");
      after?.();
    }, step.goTo ? 650 : 120);
    if (step.goTo) router.push(step.goTo);
  }, [later, placeNear, router]);

  // ---------- Walkthrough ----------

  const showTap = useCallback((i: number, items: WtItem[]) => {
    const item = items[i];
    if (!item) return;
    const run = ++runId.current;
    setWtIndex(i);
    setWtPhase("tap");
    setWaitingNav(true);
    setIsOutro(false);
    setBubbleHint("Tap the highlighted option — I'll wait for you.");
    setPanelOpen(false);
    prevSectionRef.current = sectionRef.current;
    present({
      id: `tap-${item.slug}`,
      pose: "pointing",
      target: `a.nav-item[href$="/${item.slug}"]`,
      text: `Let's visit ${item.label.toLowerCase()}. Tap it in the menu and I'll explain it as soon as you arrive!`,
    });
    // If we're already on this section, advance on our own shortly.
    if (sectionRef.current === item.slug) {
      later(() => {
        if (runId.current !== run || wtPhaseRef.current !== "tap") return;
        beginPageRef.current(i, items);
      }, 1800);
    }
  }, [present, later]);

  const showPageStep = useCallback((steps: GuideStep[], j: number) => {
    if (j < 0 || j >= steps.length) return;
    setPageIdx(j);
    setWaitingNav(false);
    setBubbleHint(null);
    present(steps[j]);
  }, [present]);

  const beginPage = useCallback((i: number, items?: WtItem[]) => {
    const list = items ?? wtItemsRef.current;
    const item = list[i];
    if (!item) return;
    const steps = tourFor(item.slug).filter((s) => s.id !== "nav" && s.id !== "done");
    setWtPhase("page");
    setIsOutro(false);
    guideSession.pageSlug = item.slug;
    if (steps.length === 0) {
      nextAfterPageRef.current(i, list);
      return;
    }
    setPageSteps(steps);
    showPageStep(steps, 0);
  }, [showPageStep]);

  const startOutro = useCallback(() => {
    setWtPhase("page");
    setIsOutro(true);
    guideSession.pageSlug = "";
    setPageSteps(OUTRO_STEPS);
    showPageStep(OUTRO_STEPS, 0);
  }, [showPageStep]);

  const nextAfterPage = useCallback((i: number, items?: WtItem[]) => {
    const list = items ?? wtItemsRef.current;
    if (i + 1 < list.length) showTap(i + 1, list);
    else startOutro();
  }, [showTap, startOutro]);

  // Refs so effects/callbacks always see the latest walkthrough state.
  const wtPhaseRef = useRef(wtPhase);
  const beginPageRef = useRef(beginPage);
  const nextAfterPageRef = useRef(nextAfterPage);
  useEffect(() => { wtPhaseRef.current = wtPhase; }, [wtPhase]);
  useEffect(() => { beginPageRef.current = beginPage; }, [beginPage]);
  useEffect(() => { nextAfterPageRef.current = nextAfterPage; }, [nextAfterPage]);

  // Keep the module-level session snapshot in sync so a remount can resume.
  useEffect(() => {
    guideSession.wtIndex = wtIndex;
    guideSession.wtPhase = wtPhase;
    guideSession.pageIdx = pageIdx;
    guideSession.isOutro = isOutro;
  }, [wtIndex, wtPhase, pageIdx, isOutro]);

  /** Rebuild walkthrough state after a remount caused by navigation. */
  const restoreWalkthrough = useCallback(() => {
    const live = readNavItems();
    const list = live.length ? live : guideSession.wtItems;
    wtItemsRef.current = list;
    const i = Math.min(guideSession.wtIndex, Math.max(0, list.length - 1));
    setWtIndex(i);
    // If the user navigated to a different section than the one being
    // explained, follow them there instead of restoring stale steps.
    const arrivedIdx = list.findIndex((it) => it.slug === sectionRef.current);
    if (
      guideSession.wtPhase === "page" &&
      !guideSession.isOutro &&
      arrivedIdx >= 0 &&
      sectionRef.current &&
      sectionRef.current !== guideSession.pageSlug
    ) {
      beginPage(arrivedIdx, list);
      return;
    }
    if (guideSession.wtPhase === "page") {
      if (guideSession.isOutro) {
        setIsOutro(true);
        setWtPhase("page");
        setPageSteps(OUTRO_STEPS);
        showPageStep(OUTRO_STEPS, Math.min(guideSession.pageIdx, OUTRO_STEPS.length - 1));
        return;
      }
      const steps = tourFor(guideSession.pageSlug).filter((s) => s.id !== "nav" && s.id !== "done");
      if (steps.length) {
        setIsOutro(false);
        setWtPhase("page");
        setPageSteps(steps);
        showPageStep(steps, Math.min(guideSession.pageIdx, steps.length - 1));
        return;
      }
    }
    // Tap phase (or unrecoverable page): if the user already navigated to a
    // section, continue into that section's explanation; else re-show the tap.
    const arrived = list.findIndex((it) => it.slug === sectionRef.current);
    if (arrived >= 0 && sectionRef.current) {
      beginPage(arrived, list);
    } else {
      showTap(i, list);
    }
  }, [showTap, showPageStep, beginPage]);

  const startWalkthrough = useCallback(() => {
    clearTimers();
    runId.current += 1;
    guideSession.welcomed = true;
    guideSession.active = true;
    const items = readNavItems();
    wtItemsRef.current = items;
    guideSession.wtItems = items;
    setPanelOpen(false);
    if (items.length === 0) {
      // No sidebar (unexpected): fall back to a simple welcome-style perch.
      setMode("perch");
      setPose("idle");
      return;
    }
    showTap(0, items);
  }, [clearTimers, showTap]);

  const finishWalkthrough = useCallback(() => {
    clearTimers();
    runId.current += 1;
    guideSession.active = false;
    ssSet(SS_READY, "1");
    setWaitingNav(false);
    setBubbleHint(null);
    setSpot(null);
    spotTargetRef.current = null;
    setPose("celebrating");
    setBubbleText(TOUR_DONE_TEXT);
    setActionLabel(null);
    setActionTo(null);
    setMode("tour");
    later(() => {
      setMode("perch");
      setPose("idle");
      setBubbleText("");
    }, 2600);
  }, [clearTimers, later]);

  const exitGuide = useCallback(() => {
    clearTimers();
    runId.current += 1;
    guideSession.active = false;
    ssSet(SS_READY, "1");
    setWaitingNav(false);
    setBubbleHint(null);
    setSpot(null);
    spotTargetRef.current = null;
    setMode("perch");
    setPose("idle");
    setBubbleText("");
  }, [clearTimers]);

  // When the user actually navigates during a "tap" step, follow them.
  useEffect(() => {
    const prev = prevSectionRef.current;
    prevSectionRef.current = section;
    if (mode !== "tour" || wtPhase !== "tap") return;
    if (section === prev) return;
    const idx = wtItemsRef.current.findIndex((it) => it.slug === section);
    if (idx >= 0) beginPage(idx, wtItemsRef.current);
  }, [section, mode, wtPhase, beginPage]);

  // ---------- Welcome ----------

  const startWelcome = useCallback(() => {
    welcomedRef.current = true;
    guideSession.welcomed = true;
    setEntering(true);
    setPose("welcome");
    setBubbleText(WELCOME_TEXT);
    setBubbleHint(null);
    setActionLabel(null);
    setActionTo(null);
    setWaitingNav(false);
    setMode("welcome");
    placeNear(null);
    later(() => setEntering(false), 900);
  }, [later, placeNear]);

  const explore = useCallback(() => {
    startWalkthrough();
  }, [startWalkthrough]);

  const skipWelcome = useCallback(() => {
    guideSession.welcomed = true;
    ssSet(SS_READY, "1");
    setMode("perch");
    setPose("idle");
    setBubbleText("");
    setBubbleHint(null);
  }, []);

  // Test mode: welcome shows on every login. Because this component remounts
  // on every section navigation (and module state survives client-side
  // logout/login), guideSession decides whether we welcome, resume the
  // walkthrough, or just perch. setSessionUserId stamps mc-login-ts on every
  // sign-in — a new stamp means a fresh login, so reset the session.
  useEffect(() => {
    try {
      const loginTs = window.sessionStorage.getItem("mc-login-ts");
      const seenTs = window.sessionStorage.getItem("mc-guide-login-seen");
      if (loginTs && loginTs !== seenTs) {
        window.sessionStorage.setItem("mc-guide-login-seen", loginTs);
        guideSession.welcomed = false;
        guideSession.active = false;
      }
    } catch { /* ignore */ }
    const t = window.setTimeout(() => {
      if (!guideSession.welcomed) {
        startWelcome();
      } else if (guideSession.active) {
        restoreWalkthrough();
      } else {
        setMode("perch");
        setPose("idle");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [startWelcome, restoreWalkthrough]);

  // Settings page can request a replay of the welcome flow.
  useEffect(() => {
    const replay = () => {
      welcomedRef.current = false;
      guideSession.active = false;
      clearTimers();
      setPanelOpen(false);
      startWelcome();
    };
    window.addEventListener("mc-guide-replay", replay);
    return () => window.removeEventListener("mc-guide-replay", replay);
  }, [clearTimers, startWelcome]);

  // Contextual tip: once per page per session, after onboarding, auto-dismissible.
  useEffect(() => {
    if (mode !== "perch") return;
    if (ssGet(SS_READY) !== "1") return;
    const seen = tipsSeen();
    if (seen.has(section)) return;
    const tip = tipFor(section);
    const t = window.setTimeout(() => {
      markTipSeen(section);
      setPose(tip.pose);
      setBubbleText(tip.text);
      setBubbleHint(null);
      setMode("tip");
      placeNear(null);
    }, 2500);
    return () => clearTimeout(t);
  }, [section, mode, placeNear]);

  // Any outside interaction dismisses auto tip / welcome (never the walkthrough).
  useEffect(() => {
    const interrupt = (e: Event) => {
      if ((e.target as HTMLElement | null)?.closest?.(".mc-guide")) return;
      if (mode === "tip") {
        setMode("perch");
        setBubbleText("");
        setBubbleHint(null);
        setPose("idle");
      } else if (mode === "welcome") {
        skipWelcome();
      }
    };
    window.addEventListener("pointerdown", interrupt, true);
    window.addEventListener("keydown", interrupt, true);
    return () => {
      window.removeEventListener("pointerdown", interrupt, true);
      window.removeEventListener("keydown", interrupt, true);
    };
  }, [mode, skipWelcome]);

  // Re-resolve spotlight on resize/scroll while touring.
  useEffect(() => {
    if (mode !== "tour") return;
    const onMove = () => {
      const sel = spotTargetRef.current;
      if (!sel) return;
      const rect = resolveTarget(sel);
      if (rect) setSpot({ x: rect.left, y: rect.top, w: rect.width, h: rect.height });
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [mode]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const showBubble = mode === "welcome" || mode === "tour" || mode === "tip";
  const perched = mode === "perch";
  const isLastPageStep = pageIdx >= pageSteps.length - 1;

  if (mode === "hidden" || typeof document === "undefined") return null;

  // Portal to <body> so no workspace ancestor can clip or hide the guide.
  return createPortal(
    <div className="mc-guide" aria-hidden={false}>
      {spot && mode === "tour" && (
        <div
          className="mc-guide-spot"
          style={{ left: spot.x - 6, top: spot.y - 6, width: spot.w + 12, height: spot.h + 12 }}
          aria-hidden="true"
        />
      )}
      <div
        className="mc-guide-token"
        style={{
          left: charPos.x,
          top: charPos.y,
          transition: "left .9s cubic-bezier(.45,.05,.35,1), top .9s cubic-bezier(.45,.05,.35,1)",
        }}
      >
        {showBubble && (
          <GuideSpeechBubble variant="tip" corner={perched} below={bubbleBelow}>
            <p>{bubbleText}</p>
            {bubbleHint && <p className="mc-guide-hint">{bubbleHint}</p>}
            {mode === "welcome" && (
              <div className="mc-guide-tour-actions">
                <button type="button" className="mc-guide-skip" onClick={skipWelcome}>Skip</button>
                <button type="button" className="mc-guide-next" onClick={explore}>Next</button>
              </div>
            )}
            {mode === "tour" && (
              <div className="mc-guide-tour-actions">
                {actionLabel && actionTo && (
                  <button
                    type="button"
                    className="mc-guide-action"
                    onClick={() => { router.push(actionTo); }}
                  >
                    {actionLabel}
                  </button>
                )}
                {waitingNav ? (
                  <>
                    <button
                      type="button"
                      className="mc-guide-prev"
                      onClick={() => {
                        if (wtIndex > 0) showTap(wtIndex - 1, wtItemsRef.current);
                        else exitGuide();
                      }}
                    >
                      Back
                    </button>
                    <button type="button" className="mc-guide-skip" onClick={exitGuide}>Exit guide</button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="mc-guide-skip"
                      onClick={exitGuide}
                    >
                      Exit
                    </button>
                    <span className="mc-guide-tour-nav">
                      <button
                        type="button"
                        className="mc-guide-prev"
                        onClick={() => {
                          if (pageIdx > 0) showPageStep(pageSteps, pageIdx - 1);
                          else showTap(wtIndex, wtItemsRef.current);
                        }}
                        disabled={pageIdx === 0 && wtIndex === 0 && !isOutro}
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        className="mc-guide-next"
                        onClick={() => {
                          if (!isLastPageStep) {
                            showPageStep(pageSteps, pageIdx + 1);
                          } else if (isOutro) {
                            finishWalkthrough();
                          } else {
                            nextAfterPageRef.current(wtIndex, wtItemsRef.current);
                          }
                        }}
                      >
                        {isLastPageStep && isOutro ? "Finish" : "Next"}
                      </button>
                    </span>
                  </>
                )}
              </div>
            )}
            {mode === "tip" && (
              <div className="mc-guide-tour-actions">
                <button type="button" className="mc-guide-next" onClick={() => { setMode("perch"); setBubbleText(""); setBubbleHint(null); setPose("idle"); }}>
                  Got it
                </button>
              </div>
            )}
          </GuideSpeechBubble>
        )}
        {mode === "perch" && panelOpen && (
          <GuidePanel
            onShowAround={startWalkthrough}
            onHowToUse={() => {
              const tip = tipFor(section);
              setPose(tip.pose);
              setBubbleText(tip.text);
              setBubbleHint(null);
              setMode("tip");
              placeNear(null);
            }}
            onRestartTour={startWalkthrough}
            onClose={() => setPanelOpen(false)}
          />
        )}
        <button
          type="button"
          className={`mc-guide-sprite ${mode === "perch" ? "is-perch" : ""}`}
          onClick={() => {
            if (mode === "perch") {
              setPanelOpen((o) => !o);
            }
          }}
          aria-label="MomCare guide — click for help"
          title="Click me for help"
        >
          <GuideCharacter state={pose} entering={entering} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
