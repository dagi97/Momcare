"use client";

import { updateDb } from "@/lib/momcare/store";
import { formatDateTime, useUser, Panel, Button, EmptyState } from "./ui";

export default function NotificationsPage() {
  const { db, userId } = useUser();
  if (!userId) return null;

  const notifications = db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = notifications.filter((n) => !n.read).length;

  function markAllRead() {
    updateDb((d) => {
      d.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
    });
  }

  function markRead(id: string) {
    updateDb((d) => {
      const n = d.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    });
  }

  return (
    <div className="mc-page">
      <Panel title="Notifications" action={unread > 0 ? <Button variant="secondary" onClick={markAllRead}>Mark all read</Button> : undefined}>
        {notifications.length === 0 ? <EmptyState title="No notifications" body="Appointment reminders and updates will appear here." /> : (
          <ul className="mc-notification-list">
            {notifications.map((n) => (
              <li key={n.id} className={n.read ? "is-read" : ""} onClick={() => markRead(n.id)}>
                <div className="mc-notification-icon">{n.kind === "appointment" ? "📅" : n.kind === "vaccination" ? "💉" : n.kind === "checkin" ? "🌿" : "ℹ️"}</div>
                <div className="mc-notification-body">
                  <b>{n.title}</b>
                  <p>{n.body}</p>
                  <small>{formatDateTime(n.createdAt)}</small>
                </div>
                {!n.read && <span className="mc-unread-dot" />}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
