import InvitePage from "@/components/invite/invite-page";

export default async function InviteRoute({ params }: { params: Promise<{ token: string }> }) {
  await params;
  return <InvitePage />;
}
