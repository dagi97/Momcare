import { notFound } from "next/navigation";
import AdminWorkspace from "@/components/admin/admin-workspace";
import { ROLE_SECTIONS, sectionFromSlug } from "@/lib/app-routes";

export function generateStaticParams() {
  return ROLE_SECTIONS.admin.map((section) => ({
    section: section.toLowerCase().replaceAll(" ", "-").replaceAll("&", "and"),
  }));
}

export default async function AdminWorkspacePage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const page = sectionFromSlug("admin", section);
  if (!page) notFound();

  return <AdminWorkspace section={page} />;
}
