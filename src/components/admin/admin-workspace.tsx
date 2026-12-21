"use client";

import { useRouter } from "next/navigation";
import { workspacePath } from "@/lib/app-routes";
import WorkspaceShell, { type ShellNavGroup } from "@/components/workspace-shell";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import App1 from "@/components/ui/app-1";

const ADMIN_NAV: [string, string][] = [
  ["Overview", "home"],
  ["Approvals", "check"],
  ["Source register", "book"],
  ["Facilities", "map"],
  ["Users & roles", "users"],
  ["Audit trail", "shield"],
];

export default function AdminWorkspace({ section }: { section: string }) {
  const router = useRouter();
  const page = section;

  const navGroups: ShellNavGroup[] = [{
    label: "Governance",
    items: ADMIN_NAV.map(([label, icon]) => ({
      label,
      slug: label.toLowerCase().replaceAll(" ", "-"),
      icon,
      href: workspacePath("admin", "pregnancy", label),
      badge: label === "Approvals" ? 7 : undefined,
    })),
  }];

  return (
    <WorkspaceShell
      eyebrow="Admin workspace"
      navGroups={navGroups}
      activeSlug={page.toLowerCase().replaceAll(" ", "-")}
      pageTitle={page === "Overview" ? "Control room" : page}
      topbarContext="National content workspace"
      profileName="Sara Bekele"
      profileDetail="Content & safety admin"
      onSignOut={() => router.push("/auth/login")}
    >
      <div className="mc-page">
        <AdminDashboard page={page} />
        {page === "Overview" && <App1 />}
      </div>
    </WorkspaceShell>
  );
}
