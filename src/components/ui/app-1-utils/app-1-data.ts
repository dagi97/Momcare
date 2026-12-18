import {
  CalendarCheck,
  ClipboardList,
  HeartPulse,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export interface App1Person {
  name: string;
  initials: string;
  avatar?: string;
}

export interface App1Stat {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
}

export interface App1ChartPoint {
  week: string;
  logged: number;
  completed: number;
}

export interface App1Project {
  id: string;
  name: string;
  status: "In progress" | "In review" | "Planning";
  description: string;
  progress: number;
  dueDate: string;
  team: App1Person[];
}

export interface App1ActivityEntry {
  id: string;
  person: App1Person;
  action: string;
  time: string;
}

export const app1ChartConfig = {
  logged: {
    label: "Care logged",
    color: "#5d637b",
  },
  completed: {
    label: "Check-ins done",
    color: "#23263b",
  },
} satisfies Record<string, { label: string; color: string }>;

export const app1Chart: App1ChartPoint[] = [
  { week: "W1", logged: 12, completed: 8 },
  { week: "W2", logged: 18, completed: 11 },
  { week: "W3", logged: 15, completed: 13 },
  { week: "W4", logged: 22, completed: 16 },
  { week: "W5", logged: 19, completed: 15 },
  { week: "W6", logged: 26, completed: 20 },
  { week: "W7", logged: 24, completed: 22 },
  { week: "W8", logged: 31, completed: 27 },
];

export const app1Stats: App1Stat[] = [
  {
    label: "Care entries",
    value: "48",
    hint: "+6 this week",
    icon: ClipboardList,
  },
  {
    label: "Upcoming visits",
    value: "3",
    hint: "Next: Thursday 10:30",
    icon: CalendarCheck,
  },
  {
    label: "Wellbeing check-ins",
    value: "12",
    hint: "+2 from last week",
    icon: HeartPulse,
  },
  {
    label: "Guidance read",
    value: "9",
    hint: "+3 new articles",
    icon: Sparkles,
  },
];

export const app1Projects: App1Project[] = [
  {
    id: "p1",
    name: "Antenatal visit prep",
    status: "In progress",
    description: "Questions and notes ready for your next check-up",
    progress: 72,
    dueDate: "Thu, Jun 12",
    team: [
      { name: "You", initials: "YO" },
      { name: "Dr. Meron Alem", initials: "MA" },
    ],
  },
  {
    id: "p2",
    name: "Birth plan draft",
    status: "In review",
    description: "Preferences for labor, delivery, and the first days",
    progress: 45,
    dueDate: "Sun, Jun 22",
    team: [{ name: "You", initials: "YO" }],
  },
  {
    id: "p3",
    name: "Hospital bag checklist",
    status: "Planning",
    description: "Essentials for you and baby, packed by week 36",
    progress: 18,
    dueDate: "Week 36",
    team: [
      { name: "You", initials: "YO" },
      { name: "Selam Bekele", initials: "SB" },
    ],
  },
];

export const app1Activity: App1ActivityEntry[] = [
  {
    id: "a1",
    person: { name: "You", initials: "YO" },
    action: "logged a feeding note and a mood check-in",
    time: "2 hours ago",
  },
  {
    id: "a2",
    person: { name: "Dr. Meron Alem", initials: "MA" },
    action: "shared an updated appointment summary",
    time: "Yesterday",
  },
  {
    id: "a3",
    person: { name: "MomCare", initials: "MC" },
    action: "added a new article to your weekly guidance",
    time: "Yesterday",
  },
  {
    id: "a4",
    person: { name: "Selam Bekele", initials: "SB" },
    action: "confirmed Saturday's support visit",
    time: "2 days ago",
  },
];

export const app1User = {
  name: "Liya Tesfaye",
  initials: "LT",
  avatar: "",
};
