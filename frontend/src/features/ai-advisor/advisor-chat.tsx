"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { MessageDomain, SafetyCategory } from "@/lib/api/types";
import { Bot, Send, ShieldAlert, Sparkles, User, Wrench } from "lucide-react";

interface AdvisorChatProps {
  messages: MessageDomain[];
  onSendMessage: (prompt: string) => Promise<void>;
  sending: boolean;
}

const PROMPT_SUGGESTIONS = [
  "Should my elderly parents go for a morning walk tomorrow?",
  "What size air purifier do I need for a 14x12 bedroom?",
  "How does Delhi winter smog affect indoor air when cooking?",
  "How much exposure do I save taking the Delhi Metro instead of driving?",
];

export function AdvisorChat({ messages, onSendMessage, sending }: AdvisorChatProps) {
  const [inputPrompt, setInputPrompt] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim() || sending) return;
    const promptToSend = inputPrompt;
    setInputPrompt("");
    await onSendMessage(promptToSend);
  };

  const handleSuggestionClick = async (suggestion: string) => {
    if (sending) return;
    await onSendMessage(suggestion);
  };

  const getSafetyBadge = (category?: SafetyCategory) => {
    switch (category) {
      case "medical_boundary":
        return <Badge tone="danger">Medical Boundary Protected</Badge>;
      case "needs_more_context":
        return <Badge tone="warning">Needs More Context</Badge>;
      case "general_environmental_guidance":
        return <Badge tone="success">Environmental Intelligence</Badge>;
      default:
        return <Badge tone="neutral">Advisory Response</Badge>;
    }
  };

  return (
    <div className="flex flex-col h-[700px] border border-border rounded-xl bg-surface overflow-hidden shadow-sm">
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-12">
            <div className="p-3 bg-primary/10 rounded-full mb-3 text-primary">
              <Bot className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">
              How can SaansSaathi assist your household today?
            </h3>
            <p className="text-xs text-muted mt-1 mb-6">
              Ask about daily outdoor routines, purifier sizing, indoor source control, or commute
              exposure. Responses are grounded in live CPCB data and scientific guidelines.
            </p>

            <div className="w-full space-y-2 text-left">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block px-1">
                Suggested Questions:
              </span>
              {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  disabled={sending}
                  className="w-full text-left p-3 text-xs bg-surface hover:bg-surface-muted/70 border border-border/80 rounded-lg transition-colors flex items-center justify-between group shadow-xs"
                >
                  <span className="text-foreground group-hover:text-primary transition-colors">
                    {suggestion}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-muted group-hover:text-primary shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-xl p-4 text-xs sm:text-sm ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground ml-12 shadow-xs"
                    : "bg-surface border border-border/80 text-foreground space-y-3 mr-12 shadow-card"
                }`}
              >
                {msg.role === "assistant" && msg.structured_payload ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                      <span className="font-semibold text-foreground">
                        {msg.structured_payload.headline || "Environmental Advisory"}
                      </span>
                      {getSafetyBadge(msg.structured_payload.safety_category)}
                    </div>

                    <div className="whitespace-pre-line leading-relaxed text-foreground/90">
                      {msg.structured_payload.answer}
                    </div>

                    {msg.structured_payload.tool_calls_executed &&
                      msg.structured_payload.tool_calls_executed.length > 0 && (
                        <div className="pt-2 border-t border-border flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                          <Wrench className="w-3 h-3 text-primary shrink-0" />
                          <span className="font-medium">Evidence Grounding:</span>
                          {msg.structured_payload.tool_calls_executed.map((tool, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded bg-surface border border-border text-[10px] text-foreground font-mono"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      )}

                    {msg.structured_payload.source_refs &&
                      msg.structured_payload.source_refs.length > 0 && (
                        <div className="flex flex-wrap gap-1 text-[10px] text-muted">
                          <span className="font-semibold">Sources:</span>
                          {msg.structured_payload.source_refs.join(" • ")}
                        </div>
                      )}

                    {msg.structured_payload.medical_disclaimer && (
                      <div className="p-2.5 rounded bg-warning-soft border border-warning/30 text-[11px] text-foreground flex items-start gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
                        <span className="text-muted leading-tight">
                          {msg.structured_payload.medical_disclaimer}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div>{msg.content}</div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-surface-muted border border-border text-foreground flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4 text-muted" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex gap-3 justify-start items-center">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3 bg-surface border border-border/80 rounded-xl shadow-xs">
              <Spinner
                className="size-4 text-primary"
                label="Reasoning with environmental tools..."
              />
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="p-4 bg-surface-muted/40 border-t border-border">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="Ask about air quality, morning walks, purifiers, or commute..."
            className="flex-1 text-xs sm:text-sm bg-surface"
            disabled={sending}
            aria-label="Ask assistant"
          />
          <Button type="submit" variant="primary" disabled={!inputPrompt.trim() || sending}>
            <Send className="w-4 h-4 mr-1.5" />
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
