"use client";

// AI Educational Companion — retrieval layer.
// Answers are grounded in the admin-curated knowledge base (articles + sources).
// This is a rule-based retrieval demo standing in for the future RAG pipeline
// (pgvector + LLM). Safety boundaries from the spec are enforced here:
// no diagnosis, no scoring, no triage, no invented references.

import type { MomCareDatabase, AIMessage, KnowledgeSource, EducationalArticle } from "./types";
import { uid } from "./store";

const SAFETY_MESSAGE =
  "I can only share general educational information from MomCare's approved sources — I can't assess symptoms or replace a healthcare professional. If you're concerned about something you're experiencing, please contact a qualified healthcare provider promptly. If you feel in immediate danger, contact local emergency services.";

const LOSS_SENSITIVE_MESSAGE =
  "I'm sorry for your loss. I'm here to share gentle, general information, but I can't provide grief counseling or medical advice. The Pregnancy Loss & Support page in your care space has compassionate resources, and speaking with a counselor or healthcare provider can help. You don't have to go through this alone.";

const OUT_OF_SCOPE_MESSAGE =
  "That's outside what I can help with — I'm an educational companion for pregnancy, postpartum, and infant care information from approved sources. I can't diagnose conditions, assess symptoms, or provide medical advice. For personal medical questions, please speak with a qualified healthcare professional.";

const DISCLAIMER = "\n\n_This is general educational information, not medical advice. Sources are listed below._";

interface RetrievedChunk {
  article?: EducationalArticle;
  source?: KnowledgeSource;
  score: number;
}

const STOP_WORDS = new Set(["the", "a", "an", "is", "are", "was", "were", "to", "of", "in", "on", "for", "and", "or", "but", "with", "my", "me", "i", "you", "your", "it", "this", "that", "what", "how", "can", "do", "does", "should", "about", "at", "by", "from", "as", "be", "have", "has", "had"]);

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function retrieve(db: MomCareDatabase, query: string, limit = 3): RetrievedChunk[] {
  const terms = tokenize(query);
  if (terms.length === 0) return [];

  const chunks: RetrievedChunk[] = [];

  for (const article of db.articles) {
    const haystack = `${article.title} ${article.description} ${article.content} ${article.category}`.toLowerCase();
    const score = terms.reduce((acc, t) => acc + (haystack.includes(t) ? 1 : 0), 0);
    if (score > 0) chunks.push({ article, score });
  }

  for (const source of db.knowledgeSources) {
    const haystack = `${source.title} ${source.organization} ${source.topics.join(" ")}`.toLowerCase();
    const score = terms.reduce((acc, t) => acc + (haystack.includes(t) ? 1 : 0), 0);
    if (score > 0) chunks.push({ source, score });
  }

  return chunks.sort((a, b) => b.score - a.score).slice(0, limit);
}

// Sensitive-topic detection — routes to safe responses, never diagnoses.
const CONCERNING_PATTERNS = [
  /\b(pain|bleeding|fever|severe|worst|emergency|can'?t breathe|unconscious|seizure|overdose|suicid|kill myself|hurt myself|self.harm)\b/i,
];
const LOSS_PATTERNS = [
  /\b(miscarriage|stillbirth|pregnancy loss|lost my baby|lost the baby|grief|bereavement|after loss)\b/i,
];
const DIAGNOSIS_REQUEST = /\b(diagnose|what do i have|do i have|am i depressed|am i anxious|is it normal|should i take|what medication|prescribe)\b/i;

function detectSafety(query: string): "concern" | "loss" | "diagnosis" | null {
  if (CONCERNING_PATTERNS.some((p) => p.test(query))) return "concern";
  if (LOSS_PATTERNS.some((p) => p.test(query))) return "loss";
  if (DIAGNOSIS_REQUEST.test(query)) return "diagnosis";
  return null;
}

function buildAnswer(db: MomCareDatabase, query: string): { text: string; citations: AIMessage["citations"] } {
  const safety = detectSafety(query);
  if (safety === "concern") return { text: SAFETY_MESSAGE, citations: [] };
  if (safety === "loss") return { text: LOSS_SENSITIVE_MESSAGE, citations: [] };
  if (safety === "diagnosis") return { text: OUT_OF_SCOPE_MESSAGE, citations: [] };

  const chunks = retrieve(db, query);
  if (chunks.length === 0) {
    return {
      text: "I couldn't find relevant information in MomCare's approved sources for that question. I can help with pregnancy, postpartum recovery, infant feeding, sleep, vaccinations, developmental milestones, and emotional wellbeing education. For anything medical or personal, please consult a healthcare professional." + DISCLAIMER,
      citations: [],
    };
  }

  // Compose answer from top article chunks; cite all retrieved sources.
  const articleChunks = chunks.filter((c) => c.article);
  const sourceChunks = chunks.filter((c) => c.source);

  let text = "";
  if (articleChunks.length > 0) {
    const top = articleChunks[0].article!;
    // Use the article's own content as the grounded answer (trimmed).
    const sentences = top.content.split(/(?<=[.!?])\s+/);
    text = sentences.slice(0, 3).join(" ");
    if (sentences.length > 3) text += " …";
    text = `**${top.title}**\n\n${text}`;
  } else if (sourceChunks.length > 0) {
    const top = sourceChunks[0].source!;
    text = `**${top.title}** (${top.organization}) covers this topic. ` +
      `This source was last reviewed on ${top.lastReviewed}. ` +
      `I can share general information from approved sources, but for personal medical questions please consult a healthcare professional.`;
  }

  const citations = chunks
    .map((c) => {
      if (c.article) {
        return { sourceId: c.article.id, sourceTitle: c.article.sourceName, sourceOrg: c.article.sourceName };
      }
      if (c.source) {
        return { sourceId: c.source.id, sourceTitle: c.source.title, sourceOrg: c.source.organization };
      }
      return null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .slice(0, 3);

  return { text: text + DISCLAIMER, citations };
}

export function askCompanion(db: MomCareDatabase, userId: string, conversationId: string | null, query: string): { conversationId: string; userMessage: AIMessage; assistantMessage: AIMessage } {
  const now = new Date().toISOString();
  const convId = conversationId ?? uid();
  const userMessage: AIMessage = { id: uid(), role: "user", content: query, createdAt: now };
  const answer = buildAnswer(db, query);
  const assistantMessage: AIMessage = { id: uid(), role: "assistant", content: answer.text, citations: answer.citations, createdAt: now };
  return { conversationId: convId, userMessage, assistantMessage };
}

export const COMPANION_GREETING =
  "Hello. I'm MomCare's educational companion. I can explain general information about pregnancy, postpartum recovery, infant care, vaccinations, and emotional wellbeing from MomCare's approved sources. I don't diagnose, assess symptoms, or replace healthcare professionals — and I never use your private journal or logs. What would you like to learn about?";
