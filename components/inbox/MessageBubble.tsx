// components/inbox/MessageBubble.tsx
"use client";

import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";
import type { MessageItem } from "@/lib/inboxApi";

interface MessageBubbleProps {
  message: MessageItem;
}

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isOutgoing = message.direction === "outgoing";

  return (
    <div className={cn("mb-3 flex", isOutgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[70%] rounded-2xl px-4 py-2.5 text-sm",
          isOutgoing
            ? "rounded-br-sm bg-blue-600 text-white"
            : "rounded-bl-sm border bg-white text-neutral-900 shadow-sm"
        )}
      >
        {message.is_ai_suggestion && (
          <div className="mb-1 flex items-center gap-1 opacity-70">
            <Sparkles className="h-3 w-3" />
            <span className="text-xs">AI suggestion</span>
          </div>
        )}
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        <p
          className={cn(
            "mt-1 text-right text-xs",
            isOutgoing ? "text-blue-200" : "text-neutral-400"
          )}
        >
          {formatTime(message.created_at)}
        </p>
      </div>
    </div>
  );
}
