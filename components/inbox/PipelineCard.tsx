// components/inbox/PipelineCard.tsx
"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/lib/inboxApi";

interface PipelineCardProps {
  conversation: ConversationSummary;
  onClick?: () => void;
}

function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return "";
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function PipelineCard({ conversation, onClick }: PipelineCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(conversation.id),
    data: { stage: conversation.stage },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        "cursor-grab rounded-lg border bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing",
        isDragging && "opacity-50 shadow-lg",
        !conversation.is_read && "border-l-2 border-l-blue-500"
      )}
    >
      <p className="text-sm font-medium text-neutral-900 truncate">
        {conversation.student_name || conversation.student_username || "Unknown"}
      </p>
      {conversation.student_username && (
        <p className="text-xs text-neutral-400">@{conversation.student_username}</p>
      )}
      {conversation.last_message_text && (
        <p className="mt-1.5 text-xs text-neutral-500 line-clamp-2">
          {conversation.last_message_text}
        </p>
      )}
      {conversation.last_message_at && (
        <p className="mt-1 text-xs text-neutral-400">
          {formatRelativeTime(conversation.last_message_at)}
        </p>
      )}
    </div>
  );
}
