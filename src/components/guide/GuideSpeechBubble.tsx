"use client";

import type { ReactNode } from "react";

type GuideSpeechBubbleProps = {
  children: ReactNode;
  /** "tip" = warm paper note, "panel" = wider predefined-options card. */
  variant?: "tip" | "panel";
  /** Anchor the bubble to the right edge (perched corner mode). */
  corner?: boolean;
  /** Render the bubble below the character instead of above. */
  below?: boolean;
};

export default function GuideSpeechBubble({ children, variant = "tip", corner = false, below = false }: GuideSpeechBubbleProps) {
  return (
    <div
      className={`mc-guide-bubble ${variant === "panel" ? "is-panel" : ""} ${corner ? "is-corner" : ""} ${below ? "is-below" : ""}`}
      role="dialog"
      aria-label="MomCare guide"
    >
      {children}
    </div>
  );
}
