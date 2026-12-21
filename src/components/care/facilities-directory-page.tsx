"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { directoryFilterSchema } from "@/lib/validations/care.schema";

// Healthcare facilities directory — map-only discovery.
// Facilities are shown on OpenStreetMap (Leaflet); search and filters
// apply to the map markers. No online booking — contact via popup.

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useUser, Panel, EmptyState, Field } from "./ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FacilityMap = dynamic(() => import("./facility-map"), { ssr: false });

const TYPE_LABEL: Record<string, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  health_center: "Health center",
  maternity_center: "Maternity center",
};

export default function FacilitiesDirectoryPage() {
  const { db } = useUser();
  const filters = useForm<z.infer<typeof directoryFilterSchema>>({
    resolver: zodResolver(directoryFilterSchema), defaultValues: { search: "", category: "all", area: "all" },
  });
  const { search, category: typeFilter } = filters.watch();
  const setTypeFilter = (value: string) => filters.setValue("category", value, { shouldDirty: true });
  const setSearch = (value: string) => filters.setValue("search", value, { shouldDirty: true });

  const facilities = useMemo(() => db.facilities.filter((f) => f.verified), [db.facilities]);

  const types = useMemo(() => {
    const set = new Set(facilities.map((f) => f.type));
    return ["all", ...Array.from(set).sort()];
  }, [facilities]);

  const filtered = facilities.filter((f) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || f.name.toLowerCase().includes(q) || f.address.toLowerCase().includes(q);
    const matchType = typeFilter === "all" || f.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="mc-page">
      <Panel title="Healthcare facilities">
        <p className="mc-page-intro">Find hospitals, clinics, and health centers near you on the map — tap a marker for details, directions, or to call.</p>

        <div className="mc-directory-filters">
          <Field label="Search the map" name="facility-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or address" />
          <div className="mc-filter-row" style={{ padding: 0, border: 0 }}>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="mc-select-trigger" aria-label="Filter by facility type">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t} value={t}>{t === "all" ? "All types" : TYPE_LABEL[t] ?? t.replace("_", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No facilities found" body="Try a different search or filter." />
        ) : (
          <FacilityMap facilities={filtered} />
        )}
      </Panel>
      <p className="mc-source-note" style={{ marginTop: 12 }}>Map data © OpenStreetMap contributors · {filtered.length} facilit{filtered.length === 1 ? "y" : "ies"} shown</p>
    </div>
  );
}
