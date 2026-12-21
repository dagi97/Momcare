"use client";

// MomCare Together — invitation landing page.
// States: loading, invalid, expired, revoked, accepted, pending.
// Pending + signed in → accept. Pending + signed out → sign in / register,
// then return here (token kept in sessionStorage across auth).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMomCareDb, useSessionUserId, setSessionUserId } from "@/lib/momcare/store";
import { lookupInvitation, acceptInvitation } from "@/lib/momcare/collaboration";
import type { InviteLookup } from "@/lib/momcare/collaboration";
import { Logo } from "@/components/shared/momcare-ui";

const PENDING_KEY = "mc-pending-invite";

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const db = useMomCareDb();
  const userId = useSessionUserId();
  const token = params?.token ?? "";

  const [lookup, setLookup] = useState<InviteLookup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    lookupInvitation(token).then((res) => {
      if (!cancelled) setLookup(res);
    });
    return () => { cancelled = true; };
  }, [token]);

  // Remember the invite so auth flows can bring the partner back.
  useEffect(() => {
    if (token) {
      try { sessionStorage.setItem(PENDING_KEY, token); } catch { /* ignore */ }
    }
  }, [token]);

  const motherName = lookup && "invitation" in lookup
    ? db.motherProfiles.find((p) => p.userId === lookup.invitation.maternalProfileUserId)?.displayName
      ?? db.users.find((u) => u.id === lookup.invitation.maternalProfileUserId)?.fullName
      ?? "Someone you trust"
    : "Someone you trust";

  async function accept() {
    if (!userId) return;
    setBusy(true);
    setError("");
    const res = await acceptInvitation(token, userId);
    setBusy(false);
    if (res.ok) {
      try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
      setAccepted(true);
      setTimeout(() => router.push("/partner/overview"), 1200);
    } else {
      setError(res.error ?? "Could not accept the invitation.");
    }
  }

  function goAuth(path: string) {
    try { sessionStorage.setItem(PENDING_KEY, token); } catch { /* ignore */ }
    router.push(path);
  }

  const card = (title: string, body: string, action?: React.ReactNode) => (
    <div className="mc-invite-card">
      <div className="mc-invite-card-icon">♡</div>
      <h1>{title}</h1>
      <p>{body}</p>
      {action}
      <Link href="/" className="mc-invite-home">Back to MomCare</Link>
    </div>
  );

  if (!lookup) {
    return (
      <div className="mc-invite-screen">
        <div className="mc-invite-card"><p>Checking your invitation…</p></div>
      </div>
    );
  }

  if (lookup.state === "invalid") {
    return (
      <div className="mc-invite-screen">
        {card("Invitation not found", "This invitation link isn't valid. It may have been copied incorrectly — ask the sender to resend it.")}
      </div>
    );
  }

  if (lookup.state === "expired") {
    return (
      <div className="mc-invite-screen">
        {card("Invitation expired", `${motherName}'s invitation has expired. Ask them to send a new one from Settings → MomCare Together.`)}
      </div>
    );
  }

  if (lookup.state === "revoked") {
    return (
      <div className="mc-invite-screen">
        {card("Invitation cancelled", `${motherName} cancelled this invitation. If you think this is a mistake, please check with them directly.`)}
      </div>
    );
  }

  if (lookup.state === "accepted" || accepted) {
    return (
      <div className="mc-invite-screen">
        {card("You're connected", `Welcome aboard — you're now part of ${motherName}'s MomCare journey.`,
          <button className="mc-btn mc-btn-primary" onClick={() => router.push("/partner/overview")}>Open partner dashboard</button>)}
      </div>
    );
  }

  // pending
  const inv = lookup.invitation;
  const invitedEmail = inv.invitedContact.includes("@") ? inv.invitedContact.toLowerCase() : "";
  const sessionEmail = userId ? db.users.find((u) => u.id === userId)?.email.toLowerCase() : "";
  const emailMismatch = Boolean(userId && invitedEmail && sessionEmail && invitedEmail !== sessionEmail);

  return (
    <div className="mc-invite-screen">
      <div className="mc-invite-card mc-invite-card-wide">
        <div className="mc-invite-card-icon">♡</div>
        <p className="mc-invite-eyebrow">MomCare Together</p>
        <h1>{motherName} invited you</h1>
        <p className="mc-invite-lede">
          {motherName} would like you to follow along on their pregnancy and baby-care journey.
          You'll get your own MomCare account and see only what they've chosen to share.
        </p>
        <ul className="mc-invite-points">
          <li>View shared pregnancy progress and appointments</li>
          <li>Get reminders and learn how to help</li>
          <li>Their private journal and personal notes always stay private</li>
        </ul>

        {error && <p className="mc-notice mc-notice-warn">{error}</p>}
        {emailMismatch && (
          <p className="mc-notice mc-notice-warn">
            This invitation was sent to {inv.invitedContact}, but you're signed in as {sessionEmail}.
            Sign in with the invited account to accept.
          </p>
        )}

        {userId ? (
          <button className="mc-btn mc-btn-primary mc-invite-cta" onClick={accept} disabled={busy || emailMismatch}>
            {busy ? "Connecting…" : "Accept invitation"}
          </button>
        ) : (
          <div className="mc-invite-auth">
            <p>Sign in or create a free account to accept.</p>
            <button className="mc-btn mc-btn-primary mc-invite-cta" onClick={() => goAuth("/auth/login")}>
              I have an account — sign in
            </button>
            <button className="mc-btn mc-btn-secondary" onClick={() => goAuth("/auth/signup")}>
              Create an account
            </button>
          </div>
        )}
        <Link href="/" className="mc-invite-home">Back to MomCare</Link>
      </div>
    </div>
  );
}
