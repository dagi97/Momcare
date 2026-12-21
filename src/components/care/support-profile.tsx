"use client";

// Provider/facility profile view — shown when a mother taps a listing.
// Displays only data that exists in the directory record, then opens the
// shared booking flow.

import { useState } from "react";
import { Panel, Button, EmptyState } from "./ui";
import type { SupportListing } from "@/lib/mocks/support";
import BookingModal from "./booking-modal";

export default function SupportProfile({ listing, onBack }: { listing: SupportListing; onBack: () => void }) {
  const [bookingService, setBookingService] = useState<string | null>(null);

  return (
    <div className="mc-page">
      <button type="button" className="mc-pill mc-pill-neutral" onClick={onBack} style={{ marginBottom: 12 }}>
        ← Back to directory
      </button>

      <Panel>
        <div className="mc-profile-banner">
          <div className="mc-profile-avatar">{listing.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</div>
          <div>
            <h2>{listing.name}</h2>
            <p>{listing.category}{listing.verified ? " · Verified" : ""}</p>
            {listing.address && <p>{listing.address}</p>}
            {listing.phone && <p><a href={`tel:${listing.phone}`}>{listing.phone}</a></p>}
          </div>
        </div>
        <p style={{ color: "var(--mc-body, #5C4A56)", fontSize: 13, lineHeight: 1.7 }}>{listing.description}</p>
        {listing.subcategories.length > 1 && (
          <div className="mc-blocked-list" style={{ marginTop: 10 }}>
            {listing.subcategories.map((s) => <span key={s} className="mc-pill mc-pill-neutral">{s}</span>)}
          </div>
        )}
      </Panel>

      <Panel title="Services & booking" className="mc-mt-4">
        {listing.services.length === 0 ? (
          <EmptyState title="No bookable services" body="This listing doesn't offer online booking yet — contact them directly." />
        ) : (
          <ul className="mc-list">
            {listing.services.map((s) => (
              <li key={s.id}>
                <div className="mc-appointment-main">
                  <b>{s.name}</b>
                  <p>{s.durationMinutes >= 60 ? `${Math.floor(s.durationMinutes / 60)}h${s.durationMinutes % 60 ? ` ${s.durationMinutes % 60}m` : ""}` : `${s.durationMinutes} min`}{s.price ? ` · ${s.price}` : ""}</p>
                </div>
                <div className="mc-appointment-actions">
                  <Button onClick={() => setBookingService(s.id)}>Book</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mc-source-note" style={{ marginTop: 10 }}>
          Available {listing.availability.days.join(", ")} · {listing.availability.slots.length} time slots per day.
        </p>
      </Panel>

      {bookingService && (
        <BookingModal
          listing={listing}
          service={listing.services.find((s) => s.id === bookingService)!}
          onClose={() => setBookingService(null)}
        />
      )}
    </div>
  );
}
