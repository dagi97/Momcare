import PartnerWorkspace from "@/components/partner/partner-workspace";

export default async function PartnerPage({ params }: { params: Promise<{ section?: string }> }) {
  const { section } = await params;
  return <PartnerWorkspace section={section ?? "overview"} />;
}
