// components/inbox/AiSuggestionBar.tsx
"use client";

import { Sparkles, Check, Pencil, X } from "lucide-react";
import type { AiSuggestion } from "@/lib/inboxApi";

interface AiSuggestionBarProps {
  suggestion: AiSuggestion;
  onSend: (suggestionId: string, finalText?: string) => Promise<void>;
  onEdit: (text: string) => void;
  onDismiss: () => void;
  isSending: boolean;
}

export function AiSuggestionBar({ suggestion, onSend, onEdit, onDismiss, isSending }: AiSuggestionBarProps) {
  return (
    <div className="mx-3 mb-2 rounded-xl border border-blue-900/60 bg-blue-950/40 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-blue-400">
        <Sparkles className="h-3 w-3" />
        AI Suggestion
      </div>
      <p className="mb-2.5 text-xs leading-relaxed text-slate-300">{suggestion.suggested_text}</p>
      <div className="flex gap-2">
        <button
          onClick={() => onSend(suggestion.id)}
          disabled={isSending}
          className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
        >
          <Check className="h-3 w-3" /> Send
        </button>
        <button
          onClick={() => { onEdit(suggestion.suggested_text); onDismiss(); }}
          className="flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-600 transition-colors"
        >
          <Pencil className="h-3 w-3" /> Edit
        </button>
        <button
          onClick={onDismiss}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-400 transition-colors"
        >
          <X className="h-3 w-3" /> Dismiss
        </button>
      </div>
    </div>
  );
}
