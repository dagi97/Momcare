"use client";

// MomCare admin dashboard — platform governance workspace.
// Uses the shared mc-* design system (same as mother + provider workspaces).
// Data comes from src/lib/mocks/admin.ts (local preview dataset).

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { workspacePath } from "@/lib/app-routes";
import { Panel, Button, Notice, EmptyState } from "@/components/care/ui";
import { useMomCareDb } from "@/lib/momcare/store";
import { providerCancellationPatterns, CANCELLATION_LABEL } from "@/lib/momcare/cancellation";
import {
  adminUsers,
  approvalQueue,
  approvedSources,
  facilities,
  auditEvents,
  ROLE_LABEL,
  STATUS_LABEL,
  type AdminUser,
  type AdminUserRole,
  type AccountStatus,
  type ApprovalItem,
  type ApprovalStatus,
} from "@/lib/mocks/admin";

/* ---------- shared bits ---------- */

function StatusPill({ tone, children }: { tone: "sage" | "gold" | "rose" | "neutral" | "blue"; children: ReactNode }) {
  const cls =
    tone === "sage" ? "mc-pill mc-pill-sage"
    : tone === "gold" ? "mc-pill mc-pill-gold"
    : tone === "rose" ? "mc-pill mc-pill-rose"
    : tone === "blue" ? "mc-pill mc-pill-blue"
    : "mc-pill mc-pill-neutral";
  return <span className={cls} style={{ cursor: "default" }}>{children}</span>;
}

function approvalTone(status: ApprovalStatus): "sage" | "gold" | "rose" | "neutral" | "blue" {
  switch (status) {
    case "approved": return "sage";
    case "pending": return "gold";
    case "under_review": return "blue";
    case "rejected":
    case "suspended": return "rose";
    case "changes_requested": return "neutral";
  }
}

function userStatusTone(status: AccountStatus): "sage" | "gold" | "rose" | "neutral" {
  return status === "active" ? "sage" : status === "pending" ? "gold" : "rose";
}

function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mc-page-head">
      <div>
        {eyebrow && <p className="mc-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="mc-page-intro">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      className="mc-search-input"
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/* ---------- Overview ---------- */

function OverviewPage({ onNavigate }: { onNavigate: (section: string) => void }) {
  const pendingApprovals = approvalQueue.filter((a) => a.status === "pending" || a.status === "under_review" || a.status === "changes_requested");
  const pendingProviders = approvalQueue.filter((a) => a.kind === "provider" && a.status !== "approved" && a.status !== "rejected");
  const pendingServices = approvalQueue.filter((a) => a.kind === "service" && a.status !== "approved" && a.status !== "rejected");
  const activeUsers = adminUsers.filter((u) => u.status === "active").length;

  return (
    <div className="mc-page">
      <section className="mc-hero-panel">
        <div className="mc-hero-copy">
          <p className="mc-eyebrow">Platform governance</p>
          <h1>Good morning, Sara</h1>
          <p>Oversee users, verify providers, approve services, and keep MomCare trusted — everything the platform needs, in one place.</p>
          <div className="mc-hero-actions">
            <Button onClick={() => onNavigate("Approvals")}>Review queue</Button>
            <Button variant="secondary" onClick={() => onNavigate("Users & roles")}>Manage users</Button>
          </div>
        </div>
      </section>

      <div className="mc-stat-grid">
        <div className="mc-stat"><span>Pending approvals</span><b>{pendingApprovals.length}</b><small>need your review</small></div>
        <div className="mc-stat"><span>Active users</span><b>{activeUsers}</b><small>of {adminUsers.length} registered</small></div>
        <div className="mc-stat"><span>Approved sources</span><b>{approvedSources.filter((s) => s.status === "approved").length}</b><small>in source register</small></div>
        <div className="mc-stat"><span>Audit events</span><b>{auditEvents.length}</b><small>recent actions</small></div>
      </div>

      <div className="mc-grid-2">
        <Panel title="Pending actions" action={<Button variant="ghost" onClick={() => onNavigate("Approvals")}>View all</Button>}>
          {pendingApprovals.length === 0 ? (
            <EmptyState title="All caught up" body="No pending approvals right now." />
          ) : (
            <ul className="mc-list">
              {pendingApprovals.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <div className="mc-appointment-main">
                    <b>{a.title}</b>
                    <p>{a.kind === "provider" ? "Provider verification" : a.kind === "service" ? "Service approval" : a.kind === "source" ? "Source review" : "Facility update"} · {a.submittedAt}</p>
                  </div>
                  <div className="mc-appointment-actions">
                    <StatusPill tone={approvalTone(a.status)}>{STATUS_LABEL[a.status]}</StatusPill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Platform snapshot">
          <ul className="mc-list">
            <li>
              <div className="mc-appointment-main"><b>Provider applications</b><p>{pendingProviders.length} awaiting verification</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Approvals")}>Review</Button></div>
            </li>
            <li>
              <div className="mc-appointment-main"><b>Service approvals</b><p>{pendingServices.length} services pending review</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Approvals")}>Review</Button></div>
            </li>
            <li>
              <div className="mc-appointment-main"><b>Facilities</b><p>{facilities.filter((f) => f.status === "pending").length} listings need attention</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Facilities")}>Open</Button></div>
            </li>
            <li>
              <div className="mc-appointment-main"><b>Audit trail</b><p>{auditEvents.length} recent administrative actions</p></div>
              <div className="mc-appointment-actions"><Button variant="secondary" onClick={() => onNavigate("Audit trail")}>View</Button></div>
            </li>
          </ul>
        </Panel>
      </div>

      <Panel title="Recent activity">
        <ul className="mc-list">
          {auditEvents.slice(0, 5).map((e) => (
            <li key={e.id}>
              <div className="mc-appointment-main">
                <b>{e.action}</b>
                <p>{e.target} · by {e.actor}</p>
                <small>{e.at}{e.meta ? ` · ${e.meta}` : ""}</small>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- Approvals ---------- */

function ApprovalsPage() {
  const [items, setItems] = useState<ApprovalItem[]>(approvalQueue);
  const [filter, setFilter] = useState<"all" | ApprovalStatus>("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function setStatus(id: string, status: ApprovalStatus) {
    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, status } : i)));
    showToast(`Marked as ${STATUS_LABEL[status].toLowerCase()}.`);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => (filter === "all" || i.status === filter) && (!q || i.title.toLowerCase().includes(q) || i.submittedBy.toLowerCase().includes(q)));
  }, [items, filter, search]);

  const kindLabel: Record<string, string> = { provider: "Provider", service: "Service", source: "Source", facility: "Facility" };

  return (
    <div className="mc-page">
      <SectionHeading
        eyebrow="VERIFICATION & APPROVALS"
        title="Approvals"
        description="Review provider applications, service listings, sources, and facility updates before they go live."
      />
      <Panel>
        <div className="mc-filter-row">
          {(["all", "pending", "under_review", "changes_requested", "approved", "rejected"] as const).map((f) => (
            <button key={f} className={`mc-pill ${filter === f ? "mc-pill-active" : "mc-pill-neutral"}`} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : STATUS_LABEL[f]}
            </button>
          ))}
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or submitter…" />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Nothing here" body="No items match this filter." />
        ) : (
          <ul className="mc-list">
            {filtered.map((a) => (
              <li key={a.id}>
                <div className="mc-appointment-main">
                  <b>{a.title}</b>
                  <p>{kindLabel[a.kind]} · {a.detail}</p>
                  <small>Submitted by {a.submittedBy} · {a.submittedAt}</small>
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone={approvalTone(a.status)}>{STATUS_LABEL[a.status]}</StatusPill>
                  {a.status !== "approved" && a.status !== "rejected" && (
                    <>
                      <Button variant="secondary" onClick={() => setStatus(a.id, "approved")}>Approve</Button>
                      <Button variant="ghost" onClick={() => setStatus(a.id, "changes_requested")}>Request changes</Button>
                      <Button variant="ghost" onClick={() => setStatus(a.id, "rejected")}>Reject</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Notice tone="info">Approving a provider or service makes it visible to families. Rejections and suspensions are recorded in the audit trail.</Notice>
      {toast && <div className="mc-toast" role="status">{toast}</div>}

      <CancellationReview />
    </div>
  );
}

function CancellationReview() {
  const db = useMomCareDb();
  const patterns = providerCancellationPatterns();
  const flagged = patterns.filter((p) => p.flaggedForReview);
  const cancelledBookings = db.bookings.filter((b) => b.status === "cancelled" && b.cancellationCategory);

  if (patterns.length === 0 && cancelledBookings.length === 0) return null;

  return (
    <>
      <SectionHeading
        eyebrow="FAIRNESS & SAFETY"
        title="Cancellation review"
        description="Cancellation patterns are tracked for fairness — late cancellations are not treated as misconduct, and emergencies are handled sensitively."
      />
      {flagged.length > 0 && (
        <Panel title="Providers flagged for review">
          <Notice tone="warn">{flagged.length} provider{flagged.length === 1 ? "" : "s"} with repeated last-minute cancellations need administrative review.</Notice>
          <ul className="mc-list" style={{ marginTop: 12 }}>
            {flagged.map((p) => (
              <li key={p.providerId}>
                <div className="mc-appointment-main">
                  <b>{p.providerName}</b>
                  <p>{p.lastMinuteCount} last-minute cancellations in the last 30 days · {p.totalCancellations} total</p>
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone="rose">Flagged</StatusPill>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title="Recent cancellations">
        {cancelledBookings.length === 0 ? (
          <EmptyState title="No cancellations" body="Cancelled bookings with recorded reasons will appear here." />
        ) : (
          <ul className="mc-list">
            {cancelledBookings.slice(0, 10).map((b) => (
              <li key={b.id}>
                <div className="mc-appointment-main">
                  <b>{b.serviceName}</b>
                  <p>{b.providerName} · {b.date} at {b.time}</p>
                  <small>
                    {b.cancellationCategory ? CANCELLATION_LABEL[b.cancellationCategory] : "Cancelled"}
                    {b.cancelReason ? ` — ${b.cancelReason}` : ""}
                    {b.cancelledAt ? ` · ${new Date(b.cancelledAt).toLocaleDateString()}` : ""}
                  </small>
                </div>
                <div className="mc-appointment-actions">
                  {b.noShowReportedBy && <StatusPill tone="rose">No-show reported</StatusPill>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

/* ---------- Source register ---------- */

function SourceRegisterPage() {
  const [sources, setSources] = useState(approvedSources);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function setSourceStatus(id: string, status: string) {
    setSources((cur) => cur.map((s) => (s.id === id ? { ...s, status } : s)));
    showToast(status === "approved" ? "Source approved." : "Source updated.");
  }

  return (
    <div className="mc-page">
      <SectionHeading
        eyebrow="TRUSTED CONTENT"
        title="Source register"
        description="Educational content shown to families must cite approved, reviewed sources."
      />
      <Panel>
        <ul className="mc-list">
          {sources.map((s) => (
            <li key={s.id}>
              <div className="mc-appointment-main">
                <b>{s.title}</b>
                <p>{s.publisher} · {s.category}</p>
                <small>Last reviewed {s.lastReviewed}</small>
              </div>
              <div className="mc-appointment-actions">
                <StatusPill tone={s.status === "approved" ? "sage" : s.status === "under_review" ? "blue" : "gold"}>
                  {s.status === "approved" ? "Approved" : s.status === "under_review" ? "Under review" : "Pending"}
                </StatusPill>
                {s.status !== "approved" && (
                  <Button variant="secondary" onClick={() => setSourceStatus(s.id, "approved")}>Approve</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      {toast && <div className="mc-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Facilities ---------- */

function FacilitiesPage() {
  const [items, setItems] = useState(facilities);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function setStatus(id: string, status: string) {
    setItems((cur) => cur.map((f) => (f.id === id ? { ...f, status } : f)));
    showToast("Facility updated.");
  }

  return (
    <div className="mc-page">
      <SectionHeading
        eyebrow="DIRECTORY"
        title="Facilities"
        description="Healthcare facilities listed in the MomCare directory."
      />
      <Panel>
        <ul className="mc-list">
          {items.map((f) => (
            <li key={f.id}>
              <div className="mc-appointment-main">
                <b>{f.name}</b>
                <p>{f.type} · {f.area} · {f.providers} providers</p>
              </div>
              <div className="mc-appointment-actions">
                <StatusPill tone={f.status === "active" ? "sage" : "gold"}>{f.status === "active" ? "Active" : "Pending"}</StatusPill>
                {f.status !== "active" && <Button variant="secondary" onClick={() => setStatus(f.id, "active")}>Activate</Button>}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      {toast && <div className="mc-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Users & roles ---------- */

function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>(adminUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminUserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function setUserStatus(id: string, status: AccountStatus) {
    setUsers((cur) => cur.map((u) => (u.id === id ? { ...u, status } : u)));
    showToast(status === "active" ? "Account activated." : status === "suspended" ? "Account suspended." : "Account updated.");
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        (roleFilter === "all" || u.role === roleFilter) &&
        (statusFilter === "all" || u.status === statusFilter) &&
        (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
    );
  }, [users, search, roleFilter, statusFilter]);

  return (
    <div className="mc-page">
      <SectionHeading
        eyebrow="USER MANAGEMENT"
        title="Users & roles"
        description="Search, filter, and manage platform accounts. Private maternal data stays protected — admins see account info only."
      />
      <Panel>
        <div className="mc-filter-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email…" />
          <select className="mc-pill mc-pill-neutral" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as AdminUserRole | "all")}>
            <option value="all">All roles</option>
            <option value="mother">Mothers</option>
            <option value="provider_professional">Professionals</option>
            <option value="provider_business">Businesses</option>
            <option value="admin">Admins</option>
          </select>
          <select className="mc-pill mc-pill-neutral" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as AccountStatus | "all")}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No users found" body="Try a different search or filter." />
        ) : (
          <ul className="mc-list">
            {filtered.map((u) => (
              <li key={u.id}>
                <div className="mc-appointment-main">
                  <b>{u.name}</b>
                  <p>{u.email}{u.detail ? ` · ${u.detail}` : ""}</p>
                  <small>{ROLE_LABEL[u.role]} · Joined {u.joined}</small>
                </div>
                <div className="mc-appointment-actions">
                  <StatusPill tone={userStatusTone(u.status)}>{u.status === "active" ? "Active" : u.status === "pending" ? "Pending" : "Suspended"}</StatusPill>
                  {u.status === "active" && u.role !== "admin" && (
                    <Button variant="ghost" onClick={() => setUserStatus(u.id, "suspended")}>Suspend</Button>
                  )}
                  {u.status === "suspended" && (
                    <Button variant="secondary" onClick={() => setUserStatus(u.id, "active")}>Reactivate</Button>
                  )}
                  {u.status === "pending" && (
                    <Button variant="secondary" onClick={() => setUserStatus(u.id, "active")}>Activate</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Notice tone="info">Admins see account and role information only — journals, check-ins, AI conversations, and health records are never exposed to the admin workspace.</Notice>
      {toast && <div className="mc-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Audit trail ---------- */

function AuditTrailPage() {
  return (
    <div className="mc-page">
      <SectionHeading
        eyebrow="SYSTEM"
        title="Audit trail"
        description="Every administrative action is recorded — who did what, when, and to which record."
      />
      <Panel>
        <ul className="mc-list">
          {auditEvents.map((e) => (
            <li key={e.id}>
              <div className="mc-appointment-main">
                <b>{e.action}</b>
                <p>{e.target}</p>
                <small>{e.actor} · {e.at}{e.meta ? ` · ${e.meta}` : ""}</small>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- page router ---------- */

const PAGES: Record<string, () => ReactNode> = {
  Overview: () => <OverviewPage onNavigate={() => {}} />,
  Approvals: () => <ApprovalsPage />,
  "Source register": () => <SourceRegisterPage />,
  Facilities: () => <FacilitiesPage />,
  "Users & roles": () => <UsersPage />,
  "Audit trail": () => <AuditTrailPage />,
};

export function AdminDashboard({ page }: { page: string }) {
  const router = useRouter();
  const render = PAGES[page] ?? PAGES.Overview;
  // Overview needs navigation; wrap it here so other pages stay simple.
  if (page === "Overview") {
    return <OverviewPage onNavigate={(section) => router.push(workspacePath("admin", "pregnancy", section))} />;
  }
  return <>{render()}</>;
}

export default AdminDashboard;
