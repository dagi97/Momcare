"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMomCareDb, useSessionUserId } from "@/lib/momcare/store";
import { getMotherJourney } from "@/lib/momcare/stage";
import type { JourneyStage } from "@/lib/momcare/types";
import photoLeft from "@/assets/pregnancy-rest.png";
import photoCenter from "@/assets/ethiopian-mother-and-baby.jpg";
import photoRight from "@/assets/infant-portrait.png";

type PhotoSlotId = "left" | "center" | "right";

interface PhotoSlot {
  id: PhotoSlotId;
  label: string;
  imageUrl: string | null;
}

const PHOTO_KEY = (slot: PhotoSlotId) => `mc-hero-photo-${slot}`;

const DEFAULT_SLOTS: Record<PhotoSlotId, PhotoSlot> = {
  left: { id: "left", label: "First Ultrasound", imageUrl: photoLeft.src },
  center: { id: "center", label: "My Favorite Moment", imageUrl: photoCenter.src },
  right: { id: "right", label: "Baby Milestone", imageUrl: photoRight.src },
};

function loadPhoto(slot: PhotoSlotId): string | null {
  try {
    return window.localStorage.getItem(PHOTO_KEY(slot));
  } catch {
    return null;
  }
}

function savePhoto(slot: PhotoSlotId, dataUrl: string | null) {
  try {
    if (dataUrl) window.localStorage.setItem(PHOTO_KEY(slot), dataUrl);
    else window.localStorage.removeItem(PHOTO_KEY(slot));
  } catch { /* storage full or unavailable */ }
}

function PhotoFrame({
  slot,
  inputRef,
  onUpload,
  size = "md",
  delay = 0,
}: {
  slot: PhotoSlot;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onUpload: (slotId: PhotoSlotId, file: File) => void;
  size?: "md" | "lg";
  delay?: number;
}) {
  const isLg = size === "lg";
  const frameClass = isLg
    ? "group mc-photo-pop absolute -top-36 left-1/2 z-0 h-52 w-52 -translate-x-1/2 overflow-hidden rounded-[28px] border-4 border-white bg-[#e8eaf3] shadow-xl transition-transform duration-300 hover:-translate-y-4"
    : "group mc-photo-pop absolute -top-24 left-1/2 z-0 h-40 w-40 -translate-x-1/2 overflow-hidden rounded-3xl border-4 border-white bg-[#e8eaf3] shadow-lg transition-transform duration-300 hover:-translate-y-3";
  const overlayClass = isLg
    ? "absolute inset-x-0 bottom-0 bg-black/55 py-1.5 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100"
    : "absolute inset-x-0 bottom-0 bg-black/50 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100";
  const plusClass = isLg
    ? "flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl font-bold shadow-sm"
    : "flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg font-bold shadow-sm";
  const titleClass = isLg ? "mt-2.5 text-sm font-bold" : "mt-2 text-xs font-semibold";
  const labelClass = isLg ? "mt-0.5 text-[11px] text-[#3a3e5f]" : "text-[10px] text-[#3a3e5f]";

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        title="Click to insert or change photo"
        className={frameClass}
        style={{ animationDelay: `${delay}ms` }}
      >
        {slot.imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slot.imageUrl} alt={slot.label} className="h-full w-full object-cover" />
            <span className={overlayClass}>
              {isLg ? "Change cover photo" : "Change photo"}
            </span>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-3 text-[#1e223e]">
            <span className={plusClass}>+</span>
            <span className={titleClass}>{isLg ? "Insert Your Photo" : "Add Photo"}</span>
            <span className={labelClass}>{slot.label}</span>
          </div>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(slot.id, file);
          e.target.value = "";
        }}
      />
    </>
  );
}

export default function MotherDashboardHero() {
  const router = useRouter();
  const db = useMomCareDb();
  const userId = useSessionUserId();

  const [photos, setPhotos] = useState<Record<PhotoSlotId, PhotoSlot>>(() => ({
    left: { ...DEFAULT_SLOTS.left },
    center: { ...DEFAULT_SLOTS.center },
    right: { ...DEFAULT_SLOTS.right },
  }));

  const fileInputRefs = {
    left: useRef<HTMLInputElement | null>(null),
    center: useRef<HTMLInputElement | null>(null),
    right: useRef<HTMLInputElement | null>(null),
  };

  useEffect(() => {
    setPhotos((prev) => ({
      left: { ...prev.left, imageUrl: loadPhoto("left") ?? DEFAULT_SLOTS.left.imageUrl },
      center: { ...prev.center, imageUrl: loadPhoto("center") ?? DEFAULT_SLOTS.center.imageUrl },
      right: { ...prev.right, imageUrl: loadPhoto("right") ?? DEFAULT_SLOTS.right.imageUrl },
    }));
  }, []);

  const handlePhotoUpload = (slotId: PhotoSlotId, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) return;
      savePhoto(slotId, dataUrl);
      setPhotos((prev) => ({ ...prev, [slotId]: { ...prev[slotId], imageUrl: dataUrl } }));
    };
    reader.readAsDataURL(file);
  };

  // ---- Real data wiring ----
  const user = db.users.find((u) => u.id === userId);
  const motherName = db.motherProfiles.find((p) => p.userId === userId)?.displayName || user?.fullName || "there";
  const journey = userId ? getMotherJourney(db, userId) : null;
  const stage: JourneyStage = journey?.primaryStage ?? "pregnancy";

  const activePregnancy = db.pregnancies.find((p) => p.userId === userId && p.status === "active");
  const dueWeek = activePregnancy?.dueDate
    ? Math.max(1, Math.min(42, Math.round((280 - (new Date(activePregnancy.dueDate).getTime() - Date.now()) / 86400000) / 7)))
    : 28;

  const checkupCount = db.appointments.filter((a) => a.userId === userId).length || 12;
  const checkInCount = db.checkIns.filter((c) => c.userId === userId && c.enabled).length;
  const wellnessScore = checkInCount > 0 ? `${Math.min(99, 70 + checkInCount * 5)}%` : "—";

  const carePlanRoute =
    stage === "pregnancy" ? "/care/pregnancy/today"
    : stage === "postpartum" ? "/care/postpartum/selfcare"
    : stage === "infant" ? "/care/postpartum/baby"
    : "/care/loss/loss-support";

  const stageLabel = stage === "pregnancy" ? "Pregnancy" : stage === "postpartum" ? "Postpartum" : stage === "infant" ? "Baby care" : "Support";

  return (
    <section className="relative w-full overflow-hidden rounded-3xl border border-[#dcdfe8] bg-[#f3f4f8] px-6 pt-10 pb-0 shadow-sm">
      {/* Top Header Row */}
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
        {/* Left Floating Highlight Pill */}
        <div className="flex items-center gap-3 rounded-2xl border border-[#e2e5ec] bg-white/90 px-4 py-2.5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e223e] text-xs font-bold text-white">
            W{dueWeek}
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500">Current Stage</p>
            <p className="text-sm font-bold text-[#1e223e]">{stageLabel}</p>
          </div>
        </div>

        {/* Center Editorial Headline */}
        <div className="text-center">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#3a3e5f] uppercase">
            YOUR PRIVATE CARE SPACE
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#161a31] sm:text-4xl">
            Welcome back, {motherName.split(" ")[0]}
          </h1>
        </div>

        {/* Right Floating Action Pill */}
        <button
          type="button"
          data-guide="care-plan"
          onClick={() => router.push(carePlanRoute)}
          className="flex items-center gap-3 rounded-2xl border border-[#e2e5ec] bg-white/90 px-4 py-2.5 text-left shadow-sm transition hover:bg-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1e223e] text-xs font-bold text-white">
            ▶
          </span>
          <div>
            <p className="text-xs font-semibold text-[#1e223e]">Daily Care Guide</p>
            <p className="text-[11px] text-neutral-500">Week {dueWeek} tips & audio</p>
          </div>
        </button>
      </div>

      {/* 3-Column Staggered "Peeking Photo" Cards Grid */}
      <div className="mc-hero-grid mx-auto mt-28 grid max-w-5xl grid-cols-1 items-end gap-0 md:mt-36 md:grid-cols-3" data-guide="photos">
        {/* LEFT CARD (Soft Sage) */}
        <div className="relative">
          <PhotoFrame slot={photos.left} inputRef={fileInputRefs.left} onUpload={handlePhotoUpload} delay={0} />
          <div className="relative z-10 flex flex-col items-center bg-[#a1b2db] px-6 pt-24 pb-8 text-center md:rounded-tl-2xl">
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-[#11152a]">
              {checkupCount} Visits
            </span>
            <button
              type="button"
              onClick={() => fileInputRefs.left.current?.click()}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1e223e] text-xs font-bold text-white shadow-sm hover:scale-105"
              title="Upload photo"
            >
              +
            </button>
          </div>
          <p className="mt-1.5 max-w-[210px] text-xs leading-relaxed text-[#161a31]/80">
            Completed prenatal checkups & saved scan memories
          </p>
          </div>
        </div>

        {/* CENTER TALLER FEATURED CARD (Deep Forest Green) */}
        <div className="relative z-10">
          <PhotoFrame slot={photos.center} inputRef={fileInputRefs.center} onUpload={handlePhotoUpload} size="lg" delay={140} />
          <div className="relative z-10 flex flex-col items-center bg-[#09153d] px-6 pt-32 pb-10 text-center text-white md:rounded-t-2xl shadow-xl">
          <h2 className="text-xl font-bold leading-snug text-white">
            Your Personalized <br /> Care & Wellness Plan
          </h2>
          <button
            type="button"
            onClick={() => router.push(carePlanRoute)}
            className="mt-5 inline-flex items-center gap-3 rounded-full bg-[#e07a3f] py-2 pr-2 pl-5 text-xs font-semibold text-white shadow-md transition hover:bg-[#cf6b30]"
          >
            <span>Explore Care Plan</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-[#161a31]">
              →
            </span>
          </button>
          </div>
        </div>

        {/* RIGHT CARD (Soft Sage) */}
        <div className="relative">
          <PhotoFrame slot={photos.right} inputRef={fileInputRefs.right} onUpload={handlePhotoUpload} delay={280} />
          <div className="relative z-10 flex flex-col items-center bg-[#a1b2db] px-6 pt-24 pb-8 text-center md:rounded-tr-2xl">
          <div className="mt-2 flex items-center justify-center gap-1.5">
            <span className="text-3xl font-extrabold tracking-tight text-[#11152a]">
              {wellnessScore}
            </span>
            <span className="text-xl text-[#e07a3f]">★</span>
          </div>
          <p className="mt-1.5 max-w-[210px] text-xs leading-relaxed text-[#161a31]/80">
            Weekly wellness tracker & provider check-in score
          </p>
          </div>
        </div>
      </div>
    </section>
  );
}
