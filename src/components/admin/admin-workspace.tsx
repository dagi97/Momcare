"use client";

import { useRouter } from "next/navigation";
import { workspacePath } from "@/lib/app-routes";
import WorkspaceShell, { type ShellNavGroup } from "@/components/workspace-shell";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

const ADMIN_NAV_GROUPS: { label: string; items: [string, string][] }[] = [
  {
    label: "Platform",
    items: [
      ["Overview", "home"],
      ["Approvals", "check"],
      ["Users & roles", "users"],
    ],
  },
  {
    label: "Content",
    items: [
      ["Source register", "book"],
      ["Facilities", "map"],
    ],
  },
  {
    label: "System",
    items: [
      ["Audit trail", "shield"],
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  Overview: "Platform overview",
  Approvals: "Approvals",
  "Source register": "Source register",
  Facilities: "Facilities",
  "Users & roles": "Users & roles",
  "Audit trail": "Audit trail",
};

export default function AdminWorkspace({ section }: { section: string }) {
  const router = useRouter();
  const page = section;

  const navGroups: ShellNavGroup[] = ADMIN_NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.map(([label, icon]) => ({
      label,
      slug: label.toLowerCase().replaceAll(" ", "-"),
      icon,
      href: workspacePath("admin", "pregnancy", label),
      badge: label === "Approvals" ? 3 : undefined,
    })),
  }));

  return (
    <WorkspaceShell
      eyebrow="Admin workspace"
      navGroups={navGroups}
      activeSlug={page.toLowerCase().replaceAll(" ", "-")}
      pageTitle={PAGE_TITLES[page] ?? page}
      topbarContext="Platform governance"
      profileName="Sara Bekele"
      profileDetail="Content & safety admin"
      onSignOut={() => router.push("/auth/login")}
      scrollKey="mc-sidebar-scroll-admin"
    >
      <AdminDashboard page={page} />
    </WorkspaceShell>
  );
}
