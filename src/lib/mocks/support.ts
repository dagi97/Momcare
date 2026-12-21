// Support directory listings — local preview dataset.
// Mirrors what a real directory API would return; swap for API calls later.
// Facilities come from the seeded MomCareDatabase (db.facilities); professionals
// and services are directory listings with bookable services + availability.

import type { SupportKind } from "@/lib/momcare/types";

export interface SupportService {
  id: string;
  name: string;
  durationMinutes: number;
  price?: string; // display only, e.g. "ETB 850"
}

export interface SupportListing {
  id: string;
  kind: SupportKind;
  name: string;
  category: string;       // specialty / service category
  subcategories: string[]; // filter chips
  description: string;
  address?: string;
  phone?: string;
  area: string;            // location filter
  services: SupportService[];
  availability: {
    days: string[];        // e.g. ["Monday","Tuesday"]
    slots: string[];       // "HH:MM" 24h start times
  };
  ownerId?: string;        // provider dashboard owner key (for booking routing)
  verified?: boolean;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const MORNING = ["09:00", "10:00", "11:00"];
const AFTERNOON = ["14:00", "15:00", "16:00"];
const ALL_SLOTS = [...MORNING, ...AFTERNOON];

export const supportListings: SupportListing[] = [
  // ---- Healthcare professionals ----
  {
    id: "prof-meron", kind: "professional", name: "Dr. Meron Alem", category: "Obstetrician",
    subcategories: ["Obstetrician", "Gynecologist"],
    description: "Obstetrician-gynecologist with 12 years of experience in antenatal and high-risk pregnancy care at Tikur Anbessa Specialized Hospital.",
    address: "Tikur Anbessa Specialized Hospital, Addis Ababa", phone: "+251 11 123 4567", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Antenatal consultation", durationMinutes: 30, price: "ETB 500" },
      { id: "s2", name: "Pregnancy follow-up", durationMinutes: 20, price: "ETB 300" },
      { id: "s3", name: "Postpartum check", durationMinutes: 30, price: "ETB 400" },
    ],
    availability: { days: DAYS, slots: ALL_SLOTS }, ownerId: "dr-meron", verified: true,
  },
  {
    id: "prof-samuel", kind: "professional", name: "Dr. Samuel Girma", category: "Pediatrician",
    subcategories: ["Pediatrician"],
    description: "Pediatrician at St. Paul Hospital Millennium Medical College. Newborn care, infant development, and vaccination support.",
    address: "St. Paul's Hospital, Gulele, Addis Ababa", phone: "+251 11 557 1234", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Newborn check-up", durationMinutes: 30, price: "ETB 450" },
      { id: "s2", name: "Infant consultation", durationMinutes: 25, price: "ETB 350" },
      { id: "s3", name: "Developmental assessment", durationMinutes: 45, price: "ETB 600" },
    ],
    availability: { days: ["Monday", "Wednesday", "Friday"], slots: ALL_SLOTS }, verified: true,
  },
  {
    id: "prof-hiwot", kind: "professional", name: "Hiwot Tesfaye", category: "Midwife",
    subcategories: ["Midwife"],
    description: "Certified midwife offering home antenatal visits, birth preparation, and postpartum support across Addis Ababa.",
    address: "Home visits · Addis Ababa", phone: "+251 91 555 1234", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Home antenatal visit", durationMinutes: 60, price: "ETB 700" },
      { id: "s2", name: "Birth preparation session", durationMinutes: 90, price: "ETB 900" },
      { id: "s3", name: "Postpartum home visit", durationMinutes: 60, price: "ETB 650" },
    ],
    availability: { days: DAYS, slots: [...MORNING, "13:00", "16:30"] }, verified: true,
  },
  {
    id: "prof-abel", kind: "professional", name: "Dr. Abel Worku", category: "Gynecologist",
    subcategories: ["Gynecologist", "Obstetrician"],
    description: "Gynecologist specializing in early pregnancy care, fertility, and women's health at Bole Family Clinic.",
    address: "Bole Family Clinic, Addis Ababa", phone: "+251 11 618 2233", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Early pregnancy consult", durationMinutes: 30, price: "ETB 550" },
      { id: "s2", name: "Gynecological exam", durationMinutes: 30, price: "ETB 500" },
    ],
    availability: { days: ["Tuesday", "Thursday", "Saturday"], slots: ALL_SLOTS }, verified: true,
  },

  // ---- Maternal services ----
  {
    id: "svc-nurture", kind: "maternal_service", name: "Nurture Home Support", category: "Home care",
    subcategories: ["Home care", "Postpartum care"],
    description: "Vetted maternal care assistants for household help, newborn care support, and meal preparation during the first weeks.",
    address: "Home visits · Addis Ababa", phone: "+251 94 111 2233", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Postpartum home visit (4h)", durationMinutes: 240, price: "ETB 1,200" },
      { id: "s2", name: "Newborn care support (2h)", durationMinutes: 120, price: "ETB 700" },
      { id: "s3", name: "Overnight support", durationMinutes: 480, price: "ETB 2,000" },
    ],
    availability: { days: DAYS, slots: ["08:00", "09:00", "13:00", "14:00"] }, ownerId: "nurture-home", verified: true,
  },
  {
    id: "svc-serenity", kind: "maternal_service", name: "Serenity Wellness Studio", category: "Massage",
    subcategories: ["Massage", "Maternal wellness"],
    description: "Prenatal and postpartum massage therapy in a calm, professional studio. Certified therapists.",
    address: "Bole, Addis Ababa", phone: "+251 92 777 8899", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Prenatal massage — 60 min", durationMinutes: 60, price: "ETB 800" },
      { id: "s2", name: "Postpartum massage — 60 min", durationMinutes: 60, price: "ETB 850" },
      { id: "s3", name: "Couples relaxation — 90 min", durationMinutes: 90, price: "ETB 1,200" },
    ],
    availability: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], slots: ["10:00", "11:00", "14:00", "15:00", "16:00"] }, verified: true,
  },
  {
    id: "svc-lacta", kind: "maternal_service", name: "Selam Lactation Support", category: "Lactation",
    subcategories: ["Lactation", "Feeding support"],
    description: "Certified lactation consultants offering home visits and feeding support for new mothers.",
    address: "Home visits · Addis Ababa", phone: "+251 91 234 5678", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Lactation consultation", durationMinutes: 60, price: "ETB 750" },
      { id: "s2", name: "Feeding plan session", durationMinutes: 45, price: "ETB 550" },
      { id: "s3", name: "Follow-up visit", durationMinutes: 30, price: "ETB 400" },
    ],
    availability: { days: DAYS, slots: ALL_SLOTS }, verified: true,
  },
  {
    id: "svc-bloom", kind: "maternal_service", name: "Bloom Prenatal Classes", category: "Education",
    subcategories: ["Prenatal care", "Maternal wellness"],
    description: "Group and private prenatal education classes covering labor preparation, newborn care basics, and postpartum planning.",
    address: "Online + Kirkos, Addis Ababa", phone: "+251 93 888 9900", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Private prenatal class", durationMinutes: 90, price: "ETB 600" },
      { id: "s2", name: "Group birth prep (4 sessions)", durationMinutes: 120, price: "ETB 1,500" },
    ],
    availability: { days: ["Monday", "Wednesday", "Saturday"], slots: ["09:00", "11:00", "15:00"] }, verified: true,
  },

  // ---- Baby & child services ----
  {
    id: "svc-little-steps", kind: "baby_service", name: "Little Steps Childcare", category: "Childcare",
    subcategories: ["Childcare", "Infant care"],
    description: "Licensed daycare and infant care center with trained caregivers, daily reports, and flexible hours.",
    address: "Bole, Addis Ababa", phone: "+251 11 666 7788", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Infant care — half day", durationMinutes: 240, price: "ETB 900" },
      { id: "s2", name: "Infant care — full day", durationMinutes: 480, price: "ETB 1,600" },
      { id: "s3", name: "Trial visit", durationMinutes: 120, price: "ETB 300" },
    ],
    availability: { days: DAYS, slots: ["07:30", "08:00", "13:00"] }, verified: true,
  },
  {
    id: "svc-tiny-hands", kind: "baby_service", name: "Tiny Hands Pediatric Support", category: "Pediatric support",
    subcategories: ["Pediatric support", "Baby care"],
    description: "Pediatric physiotherapy and developmental support for babies and toddlers.",
    address: "Kazanchis, Addis Ababa", phone: "+251 92 444 5566", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Baby physio session", durationMinutes: 45, price: "ETB 700" },
      { id: "s2", name: "Developmental screening", durationMinutes: 60, price: "ETB 800" },
    ],
    availability: { days: ["Monday", "Tuesday", "Thursday", "Friday"], slots: ALL_SLOTS }, verified: true,
  },
  {
    id: "svc-sweet-dreams", kind: "baby_service", name: "Sweet Dreams Baby Sleep", category: "Sleep consulting",
    subcategories: ["Baby care", "Infant care"],
    description: "Gentle, evidence-based infant sleep consulting — plans, coaching, and follow-up support.",
    address: "Home visits · Addis Ababa", phone: "+251 91 222 3344", area: "Addis Ababa",
    services: [
      { id: "s1", name: "Sleep consultation", durationMinutes: 90, price: "ETB 1,000" },
      { id: "s2", name: "Follow-up session", durationMinutes: 60, price: "ETB 600" },
    ],
    availability: { days: ["Tuesday", "Thursday", "Saturday"], slots: ["10:00", "14:00"] }, verified: true,
  },
];

export const KIND_LABEL: Record<SupportKind, string> = {
  facility: "Healthcare facility",
  professional: "Healthcare professional",
  maternal_service: "Maternal service",
  baby_service: "Baby & child service",
};

export const KIND_PAGE: Record<SupportKind, { title: string; description: string; categories: string[] }> = {
  facility: {
    title: "Healthcare facilities",
    description: "Hospitals, clinics, maternity centers, and health centers near you.",
    categories: ["hospital", "clinic", "health_center", "maternity_center"],
  },
  professional: {
    title: "Healthcare professionals",
    description: "Approved doctors, midwives, and specialists you can book directly.",
    categories: ["Obstetrician", "Gynecologist", "Pediatrician", "Midwife"],
  },
  maternal_service: {
    title: "Maternal services",
    description: "Prenatal, postpartum, wellness, massage, and home care services for mothers.",
    categories: ["Prenatal care", "Postpartum care", "Maternal wellness", "Massage", "Home care", "Lactation", "Education"],
  },
  baby_service: {
    title: "Baby & child services",
    description: "Baby care, infant support, pediatric services, and childcare.",
    categories: ["Baby care", "Infant care", "Pediatric support", "Childcare", "Sleep consulting"],
  },
};
