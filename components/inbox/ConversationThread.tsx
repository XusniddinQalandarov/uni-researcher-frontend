// components/inbox/ConversationThread.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Send, Camera, Search, MoreHorizontal, Smile } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MessageBubble } from "./MessageBubble";
import { AiSuggestionBar } from "./AiSuggestionBar";
import { VoiceRecorder } from "./VoiceRecorder";
import {
  sendMessage,
  approveSuggestion,
  getSuggestion,
  sendVoiceMessage,
} from "@/lib/inboxApi";
import type { ConversationDetail, AiSuggestion, LinkedAccount } from "@/lib/inboxApi";

interface ConversationThreadProps {
  conversation: ConversationDetail;
  workspaceId: string;
  account: LinkedAccount | undefined;
  onConversationDeleted?: () => void;
}

export function ConversationThread({
  conversation,
  workspaceId,
  account,
}: ConversationThreadProps) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [dismissedSuggestion, setDismissedSuggestion] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: suggestion } = useQuery<AiSuggestion | null>({
    queryKey: ["inbox-suggestion", conversation.id],
    queryFn: () => getSuggestion(workspaceId, conversation.id),
    refetchInterval: false,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["inbox-conversation", conversation.id] });
    queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    setIsSending(true);
    try {
      await sendMessage(workspaceId, conversation.id, text.trim());
      setText("");
      invalidate();
    } catch {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleVoiceRecorded = async (blob: Blob, duration: number) => {
    setIsSending(true);
    try {
      await sendVoiceMessage(workspaceId, conversation.id, blob, duration);
      invalidate();
    } catch {
      toast.error("Failed to send voice message");
    } finally {
      setIsSending(false);
    }
  };

  const handleApproveSuggestion = async (suggestionId: string, finalText?: string) => {
    setIsSending(true);
    try {
      await approveSuggestion(workspaceId, conversation.id, suggestionId, finalText);
      queryClient.invalidateQueries({ queryKey: ["inbox-suggestion", conversation.id] });
      invalidate();
    } catch {
      toast.error("Failed to send AI suggestion");
    } finally {
      setIsSending(false);
    }
  };

  const platform = account?.platform ?? "telegram";
  const platformLabel = platform === "telegram" ? "Telegram" : "Instagram";
  const PlatformIcon = platform === "telegram" ? Send : Camera;
  const platformColor = platform === "telegram" ? "text-sky-400" : "text-pink-400";
  const connectionLabel = account?.status === "active"
    ? "connected"
    : account
      ? account.status
      : "not connected";

  const visibleSuggestion =
    suggestion && suggestion.status === "pending" && suggestion.id !== dismissedSuggestion
      ? suggestion
      : null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-900">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
        <div className="relative shrink-0">
          <div className="h-8 w-8 rounded-full bg-violet-700 flex items-center justify-center text-sm font-bold text-white">
            {(conversation.student_name || conversation.student_username || "?")[0].toUpperCase()}
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-emerald-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-semibold text-slate-100">
            {conversation.student_name || conversation.student_username || "Unknown"}
          </p>
          <p className={cn("flex items-center gap-1 text-[10px]", platformColor)}>
            <PlatformIcon className="h-2.5 w-2.5" />
            {platformLabel} · {connectionLabel}
          </p>
        </div>
        <button className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors">
          <Search className="h-4 w-4" />
        </button>
        <button className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        {conversation.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No messages yet.
          </div>
        ) : (
          conversation.messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* AI Suggestion */}
      {visibleSuggestion && (
        <AiSuggestionBar
          suggestion={visibleSuggestion}
          onSend={handleApproveSuggestion}
          onEdit={(t) => setText(t)}
          onDismiss={() => setDismissedSuggestion(visibleSuggestion.id)}
          isSending={isSending}
        />
      )}

      {/* Input bar */}
      <div className="flex items-center gap-2 border-t border-slate-800 bg-slate-900 px-3 py-2.5">
        <button className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors">
          <Smile className="h-4 w-4" />
        </button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Type a message…"
          className="flex-1 rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:ring-1 focus:ring-blue-700 transition"
        />
        <VoiceRecorder onRecorded={handleVoiceRecorded} disabled={isSending} />
        <button
          onClick={handleSend}
          disabled={isSending || !text.trim()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-700 text-white hover:bg-blue-600 disabled:opacity-40 transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
