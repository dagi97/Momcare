"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { directoryFilterSchema } from "@/lib/validations/care.schema";

// Unified Find Support directory page — used for all four categories:
// facilities, professionals, maternal services, baby services.
// Facilities come from db.facilities; the rest from the support listings mock.

import { useMemo, useState } from "react";
import { useUser, Panel, EmptyState, Field } from "./ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supportListings, KIND_PAGE, KIND_LABEL, type SupportListing } from "@/lib/mocks/support";
import type { SupportKind, HealthcareFacility } from "@/lib/momcare/types";
import SupportProfile from "./support-profile";

const AREAS = ["Addis Ababa", "Bole", "Kirkos", "Gulele", "Kazanchis", "Yeka"];

function facilityToListing(f: HealthcareFacility): SupportListing {
  return {
    id: f.id,
    kind: "facility",
    name: f.name,
    category: f.type.replace("_", " "),
    subcategories: [f.type.replace("_", " ")],
    description: f.description ?? "Healthcare facility in the MomCare directory.",
    address: f.address,
    phone: f.phone,
    area: "Addis Ababa",
    services: [{ id: "default", name: "General consultation", durationMinutes: 30 }],
    availability: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], slots: ["09:00", "10:00", "11:00", "14:00", "15:00"] },
    verified: f.verified,
  };
}

export default function SupportDirectoryPage({ kind }: { kind: SupportKind }) {
  const { db } = useUser();
  const filters = useForm<z.infer<typeof directoryFilterSchema>>({
    resolver: zodResolver(directoryFilterSchema), defaultValues: { search: "", category: "all", area: "all" },
  });
  const { search, category, area } = filters.watch();
  const setSearch = (value: string) => filters.setValue("search", value, { shouldDirty: true });
  const setCategory = (value: string) => filters.setValue("category", value, { shouldDirty: true });
  const setArea = (value: string) => filters.setValue("area", value, { shouldDirty: true });
  const [selected, setSelected] = useState<SupportListing | null>(null);

  const meta = KIND_PAGE[kind];

  const listings = useMemo<SupportListing[]>(() => {
    if (kind === "facility") {
      return db.facilities.filter((f) => f.verified).map(facilityToListing);
    }
    return supportListings.filter((l) => l.kind === kind);
  }, [db.facilities, kind]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    listings.forEach((l) => l.subcategories.forEach((s) => cats.add(s)));
    return ["all", ...Array.from(cats).sort()];
  }, [listings]);

  const filtered = listings.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) || l.category.toLowerCase().includes(q);
    const matchCat = category === "all" || l.subcategories.includes(category) || l.category === category;
    const matchArea = area === "all" || l.area === area || l.address?.toLowerCase().includes(area.toLowerCase());
    return matchSearch && matchCat && matchArea;
  });

  if (selected) {
    return <SupportProfile listing={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="mc-page">
      <Panel title={meta.title}>
        <p className="mc-page-intro">{meta.description}</p>

        <div className="mc-directory-filters">
          <Field label="Search" name="support-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, specialty, or service" />
          <div className="mc-filter-row" style={{ padding: 0, border: 0 }}>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mc-select-trigger" aria-label="Filter by category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c === "all" ? "All categories" : c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={area} onValueChange={setArea}>
              <SelectTrigger className="mc-select-trigger" aria-label="Filter by area">
                <SelectValue placeholder="All areas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All areas</SelectItem>
                {AREAS.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No results" body="Try a different search, category, or area." />
        ) : (
          <div className="mc-provider-grid">
            {filtered.map((l) => (
              <button key={l.id} type="button" className="mc-provider-card mc-listing-card" onClick={() => setSelected(l)}>
                <div className="mc-provider-head">
                  <b>{l.name}</b>
                  {l.verified && <span className="mc-pill mc-pill-sage">Verified</span>}
                </div>
                <span className="mc-provider-cat">{l.category}</span>
                <p>{l.description}</p>
                {l.address && <small>{l.address}</small>}
                <span className="mc-listing-cta">View profile & book →</span>
              </button>
            ))}
          </div>
        )}
      </Panel>
      <p className="mc-source-note" style={{ marginTop: 12 }}>{KIND_LABEL[kind]} · {filtered.length} listing{filtered.length === 1 ? "" : "s"}</p>
    </div>
  );
}
