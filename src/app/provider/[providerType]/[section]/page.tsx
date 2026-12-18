import { notFound } from "next/navigation";
import { ProviderWorkspacePage as ProviderWorkspaceShell } from "@/components/provider/provider-workspace";
import { ROLE_SECTIONS, sectionFromSlug, type ProviderType } from "@/lib/app-routes";

const providerTypes: ProviderType[] = ["professional", "business"];

export function generateStaticParams() {
  return providerTypes.flatMap((providerType) =>
    ROLE_SECTIONS.provider.map((section) => ({
      providerType,
      section: section.toLowerCase().replaceAll(" ", "-"),
    })),
  );
}

export default async function ProviderWorkspacePage({
  params,
}: {
  params: Promise<{ providerType: string; section: string }>;
}) {
  const { providerType: providerTypeParam, section } = await params;
  if (!providerTypes.includes(providerTypeParam as ProviderType)) notFound();

  const providerType = providerTypeParam as ProviderType;
  const page = sectionFromSlug("provider", section);
  if (!page) notFound();

  return <ProviderWorkspaceShell providerType={providerType} section={page} />;
}
