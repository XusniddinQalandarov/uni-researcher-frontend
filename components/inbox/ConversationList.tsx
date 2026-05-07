// components/inbox/ConversationList.tsx
"use client";

import { cn } from "@/lib/utils";
import { Send, Camera, Mic, Smile, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ConversationSummary, LinkedAccount } from "@/lib/inboxApi";

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function previewIcon(text: string | null) {
  if (!text) return null;
  const trimmed = text.trim();
  if (!trimmed) return <Mic className="h-3 w-3 shrink-0" />;
  try {
    const parsed = JSON.parse(trimmed) as { type?: string };
    if (parsed.type === "voice" || parsed.type === "audio") {
      return <Mic className="h-3 w-3 shrink-0" />;
    }
  } catch {
    // not JSON
  }
  if (/^\[?(?:VOICE|AUDIO|VOICE_NOTE):/i.test(trimmed) || /^(voice|audio)(?:\s+message)?$/i.test(trimmed)) {
    return <Mic className="h-3 w-3 shrink-0" />;
  }
  if (text.startsWith("[STICKER:")) return <Smile className="h-3 w-3 shrink-0" />;
  return null;
}

function previewText(text: string | null): string {
  if (!text) return "No messages yet";
  const trimmed = text.trim();
  if (!trimmed) return "Voice message";
  try {
    const parsed = JSON.parse(trimmed) as { type?: string };
    if (parsed.type === "voice" || parsed.type === "audio") {
      return "Voice message";
    }
  } catch {
    // not JSON
  }
  if (/^\[?(?:VOICE|AUDIO|VOICE_NOTE):/i.test(trimmed) || /^(voice|audio)(?:\s+message)?$/i.test(trimmed)) return "Voice message";
  if (trimmed.startsWith("[STICKER:")) return "Sticker";
  return trimmed;
}

interface ConversationListProps {
  conversations: ConversationSummary[];
  accounts: LinkedAccount[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchQuery: string;
  onDelete?: (id: string) => Promise<void>;
}

export function ConversationList({
  conversations,
  accounts,
  selectedId,
  onSelect,
  searchQuery,
  onDelete,
}: ConversationListProps) {
  const [deleting, setDeleting] = useState<string | null>(null);

  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a]));

  const filtered = conversations.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.student_name?.toLowerCase().includes(q) ||
      c.student_username?.toLowerCase().includes(q) ||
      c.last_message_text?.toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-xs text-slate-500">
        No conversations yet.
      </div>
    );
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!onDelete) return;
    setDeleting(id);
    try { await onDelete(id); } finally { setDeleting(null); }
  };

  return (
    <div className="flex flex-col overflow-y-auto flex-1">
      {filtered.map((conv) => {
        const account = accountMap[conv.linked_account_id];
        const platform = account?.platform ?? "telegram";
        const initials = (conv.student_name || conv.student_username || "?")[0].toUpperCase();
        const avatarColors = ["bg-violet-700", "bg-emerald-700", "bg-amber-700", "bg-cyan-700", "bg-pink-700"];
        const avatarColor = avatarColors[initials.charCodeAt(0) % avatarColors.length];
        const icon = previewIcon(conv.last_message_text);
        const preview = previewText(conv.last_message_text);

        return (
          <div key={conv.id} className="group relative">
            <button
              onClick={() => onSelect(conv.id)}
              className={cn(
                "w-full flex items-center gap-3 border-b border-slate-800 px-3 py-3 text-left transition-colors",
                "hover:bg-slate-800/50",
                selectedId === conv.id && "bg-slate-800/80"
              )}
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                <div className={cn("h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold text-white", avatarColor)}>
                  {initials}
                </div>
                <div className={cn(
                  "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-slate-900 flex items-center justify-center",
                  platform === "telegram" ? "bg-sky-500" : "bg-pink-500"
                )}>
                  {platform === "telegram"
                    ? <Send className="h-1.5 w-1.5 text-white" />
                    : <Camera className="h-1.5 w-1.5 text-white" />}
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-1">
                  <span className={cn("truncate text-sm font-semibold", conv.is_read ? "text-slate-300" : "text-white")}>
                    {conv.student_name || conv.student_username || "Unknown"}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {formatRelativeTime(conv.last_message_at)}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {icon && <span className="text-slate-500">{icon}</span>}
                  <span className="truncate text-xs text-slate-500">{preview}</span>
                </div>
              </div>

              {/* Unread dot */}
              {!conv.is_read && (
                <div className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
              )}
            </button>

            {onDelete && (
              <button
                onClick={(e) => handleDelete(e, conv.id)}
                disabled={deleting === conv.id}
                className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-slate-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
