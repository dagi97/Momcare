export const CARE_STAGES = ["pregnancy", "postpartum", "loss"] as const;
export type CareStage = (typeof CARE_STAGES)[number];

export const ROLE_SECTIONS = {
  caregiver: {
    pregnancy: ["Today", "Pregnancy", "Ask Nurture AI", "Find support", "Library"],
    postpartum: ["Today", "Postpartum", "Baby care", "Ask Nurture AI", "Find support", "Library"],
    loss: ["Today", "Loss support", "Find support", "Library"],
  },
  provider: ["Overview", "Appointments", "Services", "Availability", "Profile", "Notifications", "Settings"],
  admin: ["Overview", "Approvals", "Source register", "Facilities", "Users & roles", "Audit trail"],
} as const;

export type WorkspaceRole = keyof typeof ROLE_SECTIONS;
export type ProviderType = "professional" | "business";

const SECTION_SLUGS: Record<string, string> = {
  Today: "today",
  Pregnancy: "pregnancy",
  Postpartum: "postpartum",
  "Baby care": "baby-care",
  "Ask Nurture AI": "ask-nurture-ai",
  "Find support": "find-support",
  Library: "library",
  "Loss support": "loss-support",
  Overview: "overview",
  "My listings": "my-listings",
  "Submit service": "submit-service",
  Appointments: "appointments",
  Services: "services",
  Availability: "availability",
  Notifications: "notifications",
  Settings: "settings",
  Profile: "profile",
  Approvals: "approvals",
  "Source register": "source-register",
  Facilities: "facilities",
  "Users & roles": "users-and-roles",
  "Audit trail": "audit-trail",
};

export function sectionFromSlug(role: WorkspaceRole, slug: string, stage?: CareStage): string | undefined {
  if (role === "provider" && slug === "my-listings") return "Services";
  if (role === "provider" && slug === "submit-service") return "Services";
  const sections = role === "caregiver"
    ? ROLE_SECTIONS.caregiver[stage ?? "pregnancy"]
    : ROLE_SECTIONS[role];

  return sections.find((section) => SECTION_SLUGS[section] === slug);
}

export function workspacePath(role: WorkspaceRole, stage: CareStage, section: string, providerType: ProviderType = "professional"): string {
  const slug = SECTION_SLUGS[section];
  if (!slug) throw new Error(`Unknown ${role} section: ${section}`);

  if (role === "caregiver") return `/care/${stage}/${slug}`;
  if (role === "provider") return `/provider/${providerType}/${slug}`;
  return `/${role}/${slug}`;
}
