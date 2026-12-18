"use client";

import { useState } from "react";

type GuidePanelProps = {
  onShowAround: () => void;
  onHowToUse: () => void;
  onRestartTour: () => void;
  onClose: () => void;
};

/**
 * Predefined help panel — fixed options only, no chat input.
 */
export default function GuidePanel({ onShowAround, onHowToUse, onRestartTour, onClose }: GuidePanelProps) {
  const [open, setOpen] = useState(true);

  if (!open) return null;

  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div className="mc-guide-panel">
      <p className="mc-guide-panel-title">How can I help?</p>
      <button type="button" onClick={pick(onShowAround)}>
        <span className="mc-guide-panel-ico" aria-hidden="true">🧭</span>
        Show me around
      </button>
      <button type="button" onClick={pick(onHowToUse)}>
        <span className="mc-guide-panel-ico" aria-hidden="true">💡</span>
        How to use this page
      </button>
      <button type="button" onClick={pick(onRestartTour)}>
        <span className="mc-guide-panel-ico" aria-hidden="true">↺</span>
        Restart guided tour
      </button>
      <button type="button" className="mc-guide-panel-close" onClick={pick(onClose)}>
        Close
      </button>
    </div>
  );
}
