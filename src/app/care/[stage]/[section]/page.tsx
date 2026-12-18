import MotherWorkspace from "@/components/care/mother-workspace";

export default async function CareWorkspacePage({
  params,
}: {
  params: Promise<{ stage: string; section: string }>;
}) {
  const { stage, section } = await params;
  return <MotherWorkspace stage={stage} section={section} />;
}
