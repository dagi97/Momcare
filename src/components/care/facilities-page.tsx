"use client";

import { careSchemas } from "@/lib/validations/care.schema";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useUser, Panel, EmptyState, Field, useDraft } from "./ui";

const FacilityMap = dynamic(() => import("./facility-map"), { ssr: false });

export default function FacilitiesPage() {
  const { db } = useUser();
  const [typeFilter, setTypeFilter] = useState("all");
  const { draft, onChange } = useDraft({ search: "" }, careSchemas.search);
  const search = draft.search;

  const facilities = db.facilities.filter((f) => f.verified);
  const filtered = facilities.filter((f) => {
    const matchSearch = !search || f.name.toLowerCase().includes(search.toLowerCase()) || f.address.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || f.type === typeFilter;
    return matchSearch && matchType;
  });

  const types = ["all", "hospital", "clinic", "health_center"];

  return (
    <div className="mc-page">
      <Panel title="Healthcare facilities">
        <p className="mc-page-intro">Search verified healthcare facilities in Addis Ababa. Information is administrator-managed.</p>

        <div className="mc-directory-filters">
          <Field label="Search" name="search" value={draft.search} onChange={onChange} placeholder="Name or address" />
          <div className="mc-filter-tabs">
            {types.map((t) => (
              <button key={t} className={typeFilter === t ? "is-active" : ""} onClick={() => setTypeFilter(t)}>
                {t === "all" ? "All" : t.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? <EmptyState title="No facilities found" body="Try a different search or filter." /> : (
          <FacilityMap facilities={filtered} />
        )}
      </Panel>
    </div>
  );
}
