// components/inbox/AiSuggestionPanel.tsx
"use client";

import { useState } from "react";
import { Check, Edit2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AiSuggestion } from "@/lib/inboxApi";

interface AiSuggestionPanelProps {
  suggestion: AiSuggestion;
  onSend: (suggestionId: string, finalText?: string) => Promise<void>;
  isSending: boolean;
}

export function AiSuggestionPanel({ suggestion, onSend, isSending }: AiSuggestionPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(suggestion.suggested_text);

  const handleSend = async () => {
    const textToSend = isEditing ? editedText : undefined;
    await onSend(suggestion.id, textToSend);
  };

  return (
    <div className="border-t bg-blue-50 p-3">
      <div className="mb-2 flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
        <span className="text-xs font-medium text-blue-700">AI Suggestion</span>
      </div>

      {isEditing ? (
        <textarea
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
          className="w-full rounded-md border bg-white p-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          autoFocus
        />
      ) : (
        <p className="rounded-md border bg-white p-2.5 text-sm text-neutral-800 whitespace-pre-wrap">
          {suggestion.suggested_text}
        </p>
      )}

      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          onClick={handleSend}
          disabled={isSending}
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          <Check className="mr-1 h-3.5 w-3.5" />
          {isSending ? "Sending..." : "Send"}
        </Button>
        {isEditing ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditedText(suggestion.suggested_text);
              setIsEditing(false);
            }}
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Cancel
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
            <Edit2 className="mr-1 h-3.5 w-3.5" />
            Edit
          </Button>
        )}
      </div>
    </div>
  );
}
