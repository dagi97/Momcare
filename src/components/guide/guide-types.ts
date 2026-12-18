// MomCare virtual guide — shared types and predefined tour content.
// This is a scripted tutorial system, not a chatbot: every step is authored here.

export type GuideState =
  | "idle"
  | "welcome"
  | "explaining"
  | "pointing"
  | "thinking"
  | "celebrating"
  | "reassuring";

export type GuideStep = {
  /** Short id for keys/debugging. */
  id: string;
  /** What she says. */
  text: string;
  /** Pose shown while this step is active. */
  pose: GuideState;
  /** CSS selector of the real element to spotlight. Omit for a free-floating step. */
  target?: string;
  /** Route to navigate to before showing this step (e.g. "/care/postpartum/baby"). */
  goTo?: string;
  /** Label for an optional action button inside the bubble. */
  actionLabel?: string;
  /** Route the action button navigates to. */
  actionTo?: string;
};

export const GUIDE_GIF_SRC = "/characters/momcare-guide.gif";

export const WELCOME_TEXT =
  "Hey there, mama! 💚 Welcome to MomCare! I'm so happy you're here. I'll be your little companion throughout this journey. Let me show you around!";

export const TOUR_DONE_TEXT =
  "That's the whole tour — you're all set! Tap me anytime if you need a hand.";

const NAV = (slug: string) => `a.nav-item[href$="/${slug}"]`;
const TOPBAR = ".mc-topbar";
const PAGE = ".mc-page-content";
const SIDEBAR = ".mc-sidebar";
const HERO = ".mc-hero-grid";
const JOURNEY = ".journey-switcher";
const BELL = ".mc-bell";
const G = (name: string) => `[data-guide="${name}"]`;

/** Generic per-page tour: orient → sidebar → page content → wrap up. */
function pageTour(opts: {
  pageName: string;
  pageDesc: string;
  navSlug: string;
  navLabel: string;
  extra?: GuideStep[];
}): GuideStep[] {
  return [
    {
      id: "orient",
      pose: "welcome",
      target: TOPBAR,
      text: `You're on the ${opts.pageName}. ${opts.pageDesc}`,
    },
    {
      id: "nav",
      pose: "pointing",
      target: NAV(opts.navSlug),
      text: `This is ${opts.navLabel} in your menu — tap it anytime to come back here.`,
    },
    ...(opts.extra ?? []),
    {
      id: "content",
      pose: "explaining",
      target: PAGE,
      text: "Everything on this page is yours to explore — take your time, nothing breaks if you tap around.",
    },
    {
      id: "done",
      pose: "celebrating",
      text: TOUR_DONE_TEXT,
    },
  ];
}

/** Full dashboard tour — the first thing every mother sees. */
const DASHBOARD_TOUR: GuideStep[] = [
  {
    id: "welcome-dashboard",
    pose: "welcome",
    target: HERO,
    text: "This is your dashboard, mama — your daily home base. The cards show your stage, your visits, and your wellness score at a glance.",
  },
  {
    id: "care-plan",
    pose: "pointing",
    target: G("care-plan"),
    text: "Press this “Daily Care Guide” pill for today's personalized tips and guidance.",
  },
  {
    id: "photos",
    pose: "explaining",
    target: G("photos"),
    text: "These photo cards hold your memories — tap the little + to add your own pictures.",
  },
  {
    id: "journey",
    pose: "explaining",
    target: JOURNEY,
    text: "Up here is your care journey — it grows with you from pregnancy through postpartum and baby care.",
  },
  {
    id: "nav",
    pose: "pointing",
    target: SIDEBAR,
    text: "The menu on the left takes you everywhere — logs, appointments, baby care, and more.",
  },
  {
    id: "bell",
    pose: "reassuring",
    target: BELL,
    text: "The bell keeps your reminders and updates. I'll be right here in the corner whenever you need me.",
  },
  {
    id: "done",
    pose: "celebrating",
    text: TOUR_DONE_TEXT,
  },
];

export const TOURS: Record<string, GuideStep[]> = {
  today: DASHBOARD_TOUR,
  pregnancy: pageTour({
    pageName: "pregnancy timeline",
    pageDesc: "week-by-week guidance for your pregnancy.",
    navSlug: "pregnancy",
    navLabel: "Pregnancy timeline",
    extra: [
      {
        id: "weeks",
        pose: "explaining",
        target: PAGE,
        text: "Scroll through each week to see what's happening with your body and baby, and what to expect next.",
      },
    ],
  }),
  appointments: pageTour({
    pageName: "appointments",
    pageDesc: "find doctors and manage your bookings.",
    navSlug: "appointments",
    navLabel: "Appointments",
    extra: [
      {
        id: "calendar",
        pose: "pointing",
        target: G("calendar"),
        text: "This tear-off calendar shows your appointments as sticky notes — tap a day to see or add plans.",
      },
      {
        id: "add",
        pose: "pointing",
        target: G("add-appointment"),
        text: "Press “Add appointment” to book a visit — MomCare will remind you beforehand.",
      },
      {
        id: "search",
        pose: "explaining",
        target: G("search"),
        text: "Use the search box and the Upcoming / Past / All tabs to find any booking quickly.",
      },
    ],
  }),
  "health-logs": pageTour({
    pageName: "health logs",
    pageDesc: "record symptoms and track your pregnancy progress.",
    navSlug: "health-logs",
    navLabel: "Health logs",
    extra: [
      {
        id: "symptoms",
        pose: "pointing",
        target: G("log-symptoms"),
        text: "Press “Log symptoms” whenever something feels off — pick what you're feeling and add a note.",
      },
      {
        id: "weight",
        pose: "pointing",
        target: G("log-weight"),
        text: "Switch to the Weight tab and press “Log weight” to track your numbers over time.",
      },
      {
        id: "patterns",
        pose: "explaining",
        target: PAGE,
        text: "Your logs build a pattern MomCare can watch — consistent entries mean earlier, gentler warnings.",
      },
    ],
  }),
  journal: pageTour({
    pageName: "wellbeing journal",
    pageDesc: "a private space for your thoughts and recovery.",
    navSlug: "journal",
    navLabel: "Wellbeing journal",
    extra: [
      {
        id: "new-entry",
        pose: "pointing",
        target: G("new-entry"),
        text: "Press “New entry” to write freely — tag emotions and energy if you like. It's just for you.",
      },
    ],
  }),
  checkins: pageTour({
    pageName: "check-ins",
    pageDesc: "quick daily wellness check-ins.",
    navSlug: "checkins",
    navLabel: "Check-ins",
    extra: [
      {
        id: "enable",
        pose: "pointing",
        target: G("enable-checkins"),
        text: "Turn this on and MomCare will gently remind you to pause and reflect — daily, every few days, or weekly.",
      },
      {
        id: "reflect",
        pose: "reassuring",
        target: G("start-reflection"),
        text: "When the prompt appears, press “Start reflection” — a minute of honesty with yourself goes a long way.",
      },
    ],
  }),
  selfcare: pageTour({
    pageName: "self-care",
    pageDesc: "gentle routines to support your recovery.",
    navSlug: "selfcare",
    navLabel: "Self-care",
    extra: [
      {
        id: "suggestions",
        pose: "pointing",
        target: G("suggestions"),
        text: "Press “Add suggestions” for a ready-made list of small kindnesses for yourself.",
      },
      {
        id: "add-item",
        pose: "pointing",
        target: G("add-item"),
        text: "Or press “Add item” to write your own — rest, water, a walk, whatever fills your cup.",
      },
      {
        id: "checklist",
        pose: "explaining",
        target: G("checklist"),
        text: "Tap the circle each day you do something — watching the list fill up feels good, mama.",
      },
    ],
  }),
  "loss-support": pageTour({
    pageName: "support space",
    pageDesc: "gentle support for pregnancy loss.",
    navSlug: "loss-support",
    navLabel: "Support space",
  }),
  baby: pageTour({
    pageName: "baby dashboard",
    pageDesc: "your baby's daily overview — feeding, sleep, and growth at a glance.",
    navSlug: "baby",
    navLabel: "Baby dashboard",
    extra: [
      {
        id: "stats",
        pose: "explaining",
        target: G("stats"),
        text: "These numbers update as you log — age, today's feeds, diapers, and vaccines in one glance.",
      },
      {
        id: "sections",
        pose: "pointing",
        target: PAGE,
        text: "Below are the latest feedings, sleep, diapers, growth, and milestones. Each has its own page in the menu.",
      },
    ],
  }),
  feeding: pageTour({
    pageName: "feeding log",
    pageDesc: "record feeds and track your baby's nutrition.",
    navSlug: "feeding",
    navLabel: "Feeding",
    extra: [
      {
        id: "log",
        pose: "pointing",
        target: G("log-feeding"),
        text: "Press “Log feeding” after each feed — choose breastfeeding or bottle, and add minutes or ml if you like.",
      },
      {
        id: "history",
        pose: "explaining",
        target: PAGE,
        text: "Your feeding history builds a rhythm you can spot — helpful at 3am when you're running on fumes.",
      },
    ],
  }),
  sleep: pageTour({
    pageName: "sleep log",
    pageDesc: "track naps and nighttime sleep.",
    navSlug: "sleep",
    navLabel: "Sleep",
    extra: [
      {
        id: "log",
        pose: "pointing",
        target: G("log-sleep"),
        text: "Press “Log sleep” when your baby drifts off — mark it as a nap or night sleep and add the times.",
      },
    ],
  }),
  diapers: pageTour({
    pageName: "diaper log",
    pageDesc: "record diaper changes and spot patterns.",
    navSlug: "diapers",
    navLabel: "Diapers",
    extra: [
      {
        id: "log",
        pose: "pointing",
        target: G("log-diaper"),
        text: "Press “Log diaper” after each change — wet, soiled, mixed, or dry. It takes five seconds, I promise.",
      },
    ],
  }),
  growth: pageTour({
    pageName: "growth tracker",
    pageDesc: "watch your baby's growth over time.",
    navSlug: "growth",
    navLabel: "Growth",
    extra: [
      {
        id: "add",
        pose: "pointing",
        target: G("add-measurement"),
        text: "Press “Add measurement” after clinic visits — weight, length, and head circumference all count.",
      },
      {
        id: "charts",
        pose: "celebrating",
        target: PAGE,
        text: "With a few entries, the charts draw themselves — watch your little one grow, week by week.",
      },
    ],
  }),
  vaccinations: pageTour({
    pageName: "vaccinations",
    pageDesc: "keep every vaccine on schedule.",
    navSlug: "vaccinations",
    navLabel: "Vaccinations",
    extra: [
      {
        id: "schedule",
        pose: "explaining",
        target: G("schedule"),
        text: "This is Ethiopia's national immunization schedule — your baby's doses at a glance.",
      },
      {
        id: "add",
        pose: "pointing",
        target: G("add-record"),
        text: "After each vaccine, press “Add record” — MomCare keeps the history safe for every caregiver.",
      },
    ],
  }),
  milestones: pageTour({
    pageName: "milestones",
    pageDesc: "celebrate every first — smiles, rolls, and steps.",
    navSlug: "milestones",
    navLabel: "Milestones",
    extra: [
      {
        id: "examples",
        pose: "pointing",
        target: G("examples"),
        text: "Not sure what counts? Tap any chip here — first smile, rolls, first words — to log it instantly.",
      },
      {
        id: "add",
        pose: "pointing",
        target: G("add-milestone"),
        text: "Press “Add milestone” for your own moments — and attach a photo or video to keep the memory.",
      },
    ],
  }),
  "baby-profile": pageTour({
    pageName: "baby profile",
    pageDesc: "your baby's details, measurements, and records.",
    navSlug: "baby-profile",
    navLabel: "Baby profile",
  }),
  "ask-nurture-ai": pageTour({
    pageName: "AI companion",
    pageDesc: "ask questions and get gentle, evidence-based answers.",
    navSlug: "ask-nurture-ai",
    navLabel: "AI companion",
  }),
  "find-support": pageTour({
    pageName: "find support",
    pageDesc: "clinics, providers, and community resources near you.",
    navSlug: "find-support",
    navLabel: "Find support",
  }),
  library: pageTour({
    pageName: "learn & explore",
    pageDesc: "short lessons on pregnancy, postpartum, and baby care.",
    navSlug: "library",
    navLabel: "Learn & explore",
  }),
  profile: pageTour({
    pageName: "settings",
    pageDesc: "your account, preferences, and privacy.",
    navSlug: "profile",
    navLabel: "Settings",
    extra: [
      {
        id: "guide-again",
        pose: "reassuring",
        target: PAGE,
        text: "Changed your mind? The “Get onboarded again” button in Your guide section replays our whole tour.",
      },
    ],
  }),
};

/** Contextual one-liner shown once per page after onboarding. */
export const PAGE_TIPS: Record<string, { text: string; pose: GuideState }> = {
  today: { pose: "reassuring", text: "Everything you need today is right here — I'll stay out of your way." },
  pregnancy: { pose: "explaining", text: "Each week brings something new — check back often as your baby grows." },
  appointments: { pose: "pointing", text: "Never miss a visit — your appointments live here." },
  "health-logs": { pose: "thinking", text: "A quick log today helps MomCare care for you tomorrow." },
  journal: { pose: "reassuring", text: "This page is just for you — write whatever feels right." },
  checkins: { pose: "reassuring", text: "Small check-ins add up to big peace of mind." },
  selfcare: { pose: "reassuring", text: "Rest is part of healing — be gentle with yourself." },
  "loss-support": { pose: "reassuring", text: "You are not alone. Take all the time you need here." },
  baby: { pose: "celebrating", text: "Your little one is growing every single day — look at them go!" },
  feeding: { pose: "explaining", text: "Every feed counts — log it and watch the patterns emerge." },
  sleep: { pose: "reassuring", text: "Sleep changes constantly — log it and spot the trends." },
  diapers: { pose: "explaining", text: "Diaper patterns can tell you a lot about your baby's health." },
  growth: { pose: "celebrating", text: "Every measurement is a milestone worth celebrating." },
  vaccinations: { pose: "pointing", text: "Keep doses on schedule — MomCare will remind you." },
  milestones: { pose: "celebrating", text: "Firsts are the best — don't forget to mark them!" },
  "baby-profile": { pose: "explaining", text: "Keep this updated so every caregiver has the right details." },
  "ask-nurture-ai": { pose: "thinking", text: "Ask anything — big or small. I'm here to help you understand." },
  "find-support": { pose: "pointing", text: "Real clinics and people, near you." },
  library: { pose: "explaining", text: "Learn at your own pace — short lessons, zero pressure." },
  profile: { pose: "reassuring", text: "Your account, your rules — change anything here." },
};

export function tourFor(section: string): GuideStep[] {
  return TOURS[section] ?? TOURS.today;
}

export function tipFor(section: string): { text: string; pose: GuideState } {
  return PAGE_TIPS[section] ?? { pose: "idle", text: "I'm here if you need me — tap the menu to explore." };
}
