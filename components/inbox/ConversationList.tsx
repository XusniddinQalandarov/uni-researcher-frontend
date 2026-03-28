// components/inbox/ConversationList.tsx
"use client";

import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/lib/inboxApi";

interface ConversationListProps {
  conversations: ConversationSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchQuery: string;
}

function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return "";
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const STAGE_COLORS: Record<string, string> = {
  inquiry: "bg-gray-100 text-gray-600",
  profiled: "bg-blue-100 text-blue-600",
  matched: "bg-purple-100 text-purple-600",
  applied: "bg-yellow-100 text-yellow-700",
  enrolled: "bg-green-100 text-green-700",
};

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  searchQuery,
}: ConversationListProps) {
  const filtered = conversations.filter((conv) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      conv.student_name?.toLowerCase().includes(q) ||
      conv.student_username?.toLowerCase().includes(q) ||
      conv.last_message_text?.toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-neutral-400">
        No conversations yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-y-auto">
      {filtered.map((conv) => (
        <button
          key={conv.id}
          onClick={() => onSelect(conv.id)}
          className={cn(
            "flex flex-col gap-1 border-b px-4 py-3 text-left transition-colors hover:bg-neutral-50",
            selectedId === conv.id && "bg-blue-50 hover:bg-blue-50",
            !conv.is_read && "border-l-2 border-l-blue-500"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="max-w-[140px] truncate text-sm font-medium text-neutral-900">
              {conv.student_name || conv.student_username || "Unknown"}
            </span>
            <span className="shrink-0 text-xs text-neutral-400">
              {formatRelativeTime(conv.last_message_at)}
            </span>
          </div>
          <p className="truncate text-xs text-neutral-500">
            {conv.last_message_text || "No messages yet"}
          </p>
          <span
            className={cn(
              "self-start rounded-full px-2 py-0.5 text-xs font-medium",
              STAGE_COLORS[conv.stage] ?? "bg-gray-100 text-gray-600"
            )}
          >
            {conv.stage}
          </span>
        </button>
      ))}
    </div>
  );
}
