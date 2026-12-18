"use client";

import { useState } from "react";
import { useUser, Panel, EmptyState, Field, useDraft } from "./ui";

export default function ProvidersPage() {
  const { db } = useUser();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const { draft, onChange } = useDraft({ search: "" });

  const providers = db.serviceProviders.filter((p) => p.approved);
  const categories = ["all", ...Array.from(new Set(providers.map((p) => p.category)))];
  const filtered = providers.filter((p) => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "all" || p.category === categoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="mc-page">
      <Panel title="Postpartum services">
        <p className="mc-page-intro">Approved postpartum service providers. Contact them directly — MomCare doesn't process payments.</p>

        <div className="mc-directory-filters">
          <Field label="Search" name="search" value={draft.search} onChange={(e) => { onChange(e); setSearch(e.target.value); }} placeholder="Name or service" />
          <div className="mc-filter-tabs">
            {categories.map((c) => (
              <button key={c} className={categoryFilter === c ? "is-active" : ""} onClick={() => setCategoryFilter(c)}>
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? <EmptyState title="No providers found" body="Try a different search or category." /> : (
          <div className="mc-provider-grid">
            {filtered.map((p) => (
              <div key={p.id} className="mc-provider-card">
                <div className="mc-provider-head">
                  <b>{p.name}</b>
                  <span className="mc-provider-cat">{p.category}</span>
                </div>
                {p.description && <p>{p.description}</p>}
                {p.address && <small>{p.address}</small>}
                {p.phone && <a href={`tel:${p.phone}`}>{p.phone}</a>}
                {p.sourceNote && <small className="mc-source-note">{p.sourceNote}</small>}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
