// components/inbox/ConversationThread.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Send, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MessageBubble } from "./MessageBubble";
import { AiSuggestionPanel } from "./AiSuggestionPanel";
import { MessageTemplates } from "./MessageTemplates";
import { sendMessage, approveSuggestion, getSuggestion } from "@/lib/inboxApi";
import type { ConversationDetail, AiSuggestion } from "@/lib/inboxApi";

interface ConversationThreadProps {
  conversation: ConversationDetail;
  workspaceId: string;
}

export function ConversationThread({ conversation, workspaceId }: ConversationThreadProps) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: suggestion } = useQuery<AiSuggestion | null>({
    queryKey: ["inbox-suggestion", conversation.id],
    queryFn: () => getSuggestion(workspaceId, conversation.id),
    refetchInterval: false,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages]);

  const handleSend = async () => {
    if (!text.trim()) return;
    setIsSending(true);
    try {
      await sendMessage(workspaceId, conversation.id, text.trim());
      setText("");
      queryClient.invalidateQueries({ queryKey: ["inbox-conversation", conversation.id] });
      queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
    } catch {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleApproveSuggestion = async (suggestionId: string, finalText?: string) => {
    setIsSending(true);
    try {
      await approveSuggestion(workspaceId, conversation.id, suggestionId, finalText);
      queryClient.invalidateQueries({ queryKey: ["inbox-suggestion", conversation.id] });
      queryClient.invalidateQueries({ queryKey: ["inbox-conversation", conversation.id] });
      queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
    } catch {
      toast.error("Failed to send AI suggestion");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="border-b bg-white px-4 py-3">
        <h2 className="font-semibold text-neutral-900">
          {conversation.student_name || conversation.student_username || "Unknown Student"}
        </h2>
        {conversation.student_username && (
          <p className="text-xs text-neutral-500">@{conversation.student_username}</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto bg-neutral-50 p-4">
        {conversation.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-400">
            No messages yet.
          </div>
        ) : (
          conversation.messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
        )}
        <div ref={bottomRef} />
      </div>

      {suggestion && suggestion.status === "pending" && (
        <AiSuggestionPanel
          suggestion={suggestion}
          onSend={handleApproveSuggestion}
          isSending={isSending}
        />
      )}

      {showTemplates && (
        <MessageTemplates
          onInsert={(text) => setText(text)}
          onClose={() => setShowTemplates(false)}
        />
      )}

      <div className="border-t bg-white p-3">
        <div className="flex gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
            rows={2}
            className="flex-1 resize-none rounded-lg border border-border/60 bg-neutral-50 px-3 py-2 text-[13px] outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-shadow"
          />
          <div className="flex flex-col gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => setShowTemplates((v) => !v)}
              title="Message templates"
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              onClick={handleSend}
              disabled={isSending || !text.trim()}
              className="h-8 w-8 rounded-lg bg-primary hover:bg-primary/90"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
