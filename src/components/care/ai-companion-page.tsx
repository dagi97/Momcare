"use client";

import { useState, useRef, useEffect } from "react";
import { updateDb, getDb } from "@/lib/momcare/store";
import { askCompanion, COMPANION_GREETING } from "@/lib/momcare/ai";
import { useUser, Button } from "./ui";
import PromptComposer from "@/components/ui/prompt-composer";

const COMPANION_PROMPTS = [
  "What should I expect at my next antenatal check-up...",
  "How do I know if my newborn is feeding well...",
  "What are the early signs of postpartum depression...",
  "Which vaccines does my baby need this month...",
];

const COMPANION_TOPICS = [
  { label: "Pregnancy", icon: "spark" as const },
  { label: "Postpartum", icon: "chat" as const },
  { label: "Baby care", icon: "eye" as const },
  { label: "Wellbeing", icon: "window" as const },
];

export default function AICompanionPage() {
  const { db, userId } = useUser();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  if (!userId) return null;

  const conversations = db.aiConversations.filter((c) => c.userId === userId);
  const active = conversations.find((c) => c.id === conversationId) ?? conversations[0];
  const messages = active?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setLoading(true);

    const currentDb = getDb();
    const result = askCompanion(currentDb, userId!, active?.id ?? null, q);

    updateDb((d) => {
      let conv = d.aiConversations.find((c) => c.id === result.conversationId);
      if (!conv) {
        conv = { id: result.conversationId, userId: userId!, title: q.slice(0, 40), createdAt: new Date().toISOString(), messages: [] };
        d.aiConversations.push(conv);
      }
      conv.messages.push(result.userMessage, result.assistantMessage);
    });

    setConversationId(result.conversationId);
    setLoading(false);
  }

  function newConversation() {
    setConversationId(null);
  }

  return (
    <div className="mc-page mc-ai-page">
      <div className="mc-ai-head">
        <h2>AI Educational Companion</h2>
        <Button variant="secondary" onClick={newConversation}>New chat</Button>
      </div>

      <div className="mc-ai-chat">
          {messages.length === 0 && !active && (
            <div className="mc-ai-greeting">
              <p>{COMPANION_GREETING}</p>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`mc-ai-msg mc-ai-${m.role}`}>
              <div className="mc-ai-bubble">
                {m.content.split("\n").map((line, i) => <p key={i}>{line}</p>)}
                {m.citations && m.citations.length > 0 && (
                  <div className="mc-ai-citations">
                    <small>Sources:</small>
                    {m.citations.map((c) => <span key={c.sourceId}>{c.sourceTitle} ({c.sourceOrg})</span>)}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && <div className="mc-ai-msg mc-ai-assistant"><div className="mc-ai-bubble"><p>Thinking…</p></div></div>}
          <div ref={bottomRef} />
        </div>

        <div className="mc-ai-composer">
          <PromptComposer
            prompts={COMPANION_PROMPTS}
            platforms={COMPANION_TOPICS}
            models={["Quick answer", "Detailed", "With sources"]}
            modelNotes={["Short summary", "Full explanation", "Cites approved sources"]}
            simulate={false}
            hint={false}
            accent="sage"
            placeholder="Ask about pregnancy, postpartum, or baby care..."
            onSubmit={(s) => send(s.prompt)}
          />
        </div>
    </div>
  );
}
