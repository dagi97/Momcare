"use client";

import { useState } from "react";
import ethiopianMotherAndBaby from "@/assets/ethiopian-mother-and-baby.jpg";
import { useUser, Panel, ArticleCard, ArticleModal, EmptyState, PageHero } from "./ui";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "pregnancy", label: "Pregnancy" },
  { value: "postpartum", label: "Postpartum" },
  { value: "infant_care", label: "Infant care" },
  { value: "nutrition", label: "Nutrition" },
  { value: "wellbeing", label: "Wellbeing" },
  { value: "vaccination", label: "Vaccination" },
  { value: "milestones", label: "Milestones" },
];

export default function LearnPage() {
  const { db } = useUser();
  const [category, setCategory] = useState("all");
  const [openArticle, setOpenArticle] = useState<string | null>(null);

  const articles = db.articles.filter((a) => category === "all" || a.category === category);
  const article = articles.find((a) => a.id === openArticle) ?? null;

  return (
    <div className="mc-page">
      <PageHero
        image={ethiopianMotherAndBaby}
        eyebrow="Learn & explore"
        title="Knowledge for every stage"
        subtitle="Reviewed educational articles from trusted maternal-health sources"
      />
      <Panel title="Browse articles">
        <p className="mc-page-intro">Educational articles from approved sources. Content is relevant to your current stage.</p>

        <div className="mc-filter-tabs">
          {CATEGORIES.map((c) => (
            <button key={c.value} className={category === c.value ? "is-active" : ""} onClick={() => setCategory(c.value)}>{c.label}</button>
          ))}
        </div>

        {articles.length === 0 ? <EmptyState title="No articles" body="No articles in this category yet." /> : (
          <div className="mc-article-grid">
            {articles.map((a) => <ArticleCard key={a.id} article={a} onOpen={() => setOpenArticle(a.id)} />)}
          </div>
        )}
      </Panel>
      <ArticleModal article={article} onClose={() => setOpenArticle(null)} />
    </div>
  );
}
