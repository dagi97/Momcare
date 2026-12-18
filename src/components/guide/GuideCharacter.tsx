"use client";

import { GUIDE_GIF_SRC, type GuideState } from "./guide-types";

type GuideCharacterProps = {
  state: GuideState;
  /** Entrance animation on first mount (welcome). */
  entering?: boolean;
  className?: string;
};

/**
 * The official MomCare guide — the attached Ethiopian character animation.
 * The GIF loops naturally; per-state CSS classes add pose accents
 * (bounce for celebrating, tilt for thinking, nudge for pointing, etc.)
 * without altering her appearance.
 */
export default function GuideCharacter({ state, entering = false, className = "" }: GuideCharacterProps) {
  return (
    <div className={`mc-guide-char state-${state} ${entering ? "is-entering" : ""} ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={GUIDE_GIF_SRC} alt="" draggable={false} />
    </div>
  );
}
