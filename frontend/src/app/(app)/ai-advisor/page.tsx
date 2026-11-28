"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AdvisorChat } from "@/features/ai-advisor/advisor-chat";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type { ConversationDomain, MessageDomain } from "@/lib/api/types";
import { Bot, MessageSquare, Plus, Trash2 } from "lucide-react";

export default function AIAdvisorPage() {
  const [conversations, setConversations] = useState<ConversationDomain[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const client = getBrowserApi();

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      const convs = await api.listConversations(client).catch(() => [] as ConversationDomain[]);
      setConversations(convs);
      const first = convs[0];
      if (first && !activeConvId) {
        setActiveConvId(first.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load conversations");
    } finally {
      setLoading(false);
    }
  }, [client, activeConvId]);

  const loadMessages = useCallback(
    async (convId: string) => {
      try {
        const msgs = await api
          .getConversationMessages(client, convId)
          .catch(() => [] as MessageDomain[]);
        setMessages(msgs);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load messages");
      }
    },
    [client],
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeConvId) {
      void loadMessages(activeConvId);
    } else {
      setMessages([]);
    }
  }, [activeConvId, loadMessages]);

  const handleSendMessage = async (prompt: string) => {
    try {
      setSending(true);
      setError(null);
      const res = await api.sendAssistantMessage(client, {
        prompt,
        conversation_id: activeConvId ?? undefined,
      });

      if (!activeConvId) {
        setActiveConvId(res.conversation.id);
        setConversations((prev) => [res.conversation, ...prev]);
        setMessages([res.user_message, res.assistant_message]);
      } else {
        setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleNewSession = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const handleDeleteSession = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteConversation(client, convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConvId === convId) {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete session");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="border-b border-border/80 pb-4">
        <div className="flex items-center gap-2.5">
          <Bot className="w-6 h-6 text-primary" />
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            SaansSaathi AI Advisor
          </h1>
        </div>
        <p className="text-sm text-muted mt-1.5 max-w-2xl leading-relaxed">
          GenAI-powered environmental decision intelligence with deterministic tool grounding and
          medical safety guardrails.
        </p>
      </div>

      {error && (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      )}

      {loading && conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Spinner className="size-6 text-primary" />
          <p className="text-sm text-muted">Loading advisory sessions...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sessions Sidebar */}
          <div className="md:col-span-1 space-y-3">
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center"
              onClick={handleNewSession}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Conversation
            </Button>

            <div className="space-y-1 overflow-y-auto max-h-[640px]">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block px-2 py-1">
                Recent Sessions
              </span>
              {conversations.length === 0 ? (
                <p className="text-xs text-muted p-2">No prior sessions</p>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConvId(conv.id)}
                    className={`p-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center justify-between group ${
                      activeConvId === conv.id
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "hover:bg-surface-muted text-muted hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{conv.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSession(conv.id, e)}
                      className="opacity-0 group-hover:opacity-100 hover:text-danger p-1 transition-opacity"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat Container */}
          <div className="md:col-span-3">
            <AdvisorChat messages={messages} onSendMessage={handleSendMessage} sending={sending} />
          </div>
        </div>
      )}
    </div>
  );
}
