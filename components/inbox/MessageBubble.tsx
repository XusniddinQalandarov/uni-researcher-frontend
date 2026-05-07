// components/inbox/MessageBubble.tsx
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { VoiceMessage } from "./VoiceMessage";
import { TranslateBar } from "./TranslateBar";
import type { MessageItem } from "@/lib/inboxApi";

interface MessageBubbleProps {
  message: MessageItem;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Message text formats:
//   [STICKER:😊]           → large emoji, no bubble bg
//   [VOICE:dur=12]          → voice playback, no audio URL (unavailable)
//   [VOICE:dur=12,url=...] → voice playback with audio URL
//   anything else           → text bubble

function parseVoicePayload(raw: string): { duration: number; url: string | null } | null {
  const text = raw.trim();
  if (!text) return { duration: 0, url: null };

  try {
    const parsed = JSON.parse(text) as unknown;
    if (parsed && typeof parsed === "object") {
      const payload = parsed as { type?: string; duration?: unknown; url?: unknown; audio_url?: unknown };
      if (payload.type === "voice" || payload.type === "audio") {
        return {
          duration: typeof payload.duration === "number" ? payload.duration : 0,
          url: typeof payload.url === "string" ? payload.url : typeof payload.audio_url === "string" ? payload.audio_url : null,
        };
      }
    }
  } catch {
    // Not JSON, fall through to text patterns.
  }

  const voiceMatch = text.match(/^\[?(?:VOICE|AUDIO|VOICE_NOTE):(?:dur=)?(\d+)?(?:,url=(.+))?\]?$/i);
  if (voiceMatch) {
    return {
      duration: voiceMatch[1] ? parseInt(voiceMatch[1], 10) : 0,
      url: voiceMatch[2] ?? null,
    };
  }

  if (/^(voice|audio)(?:\s+message)?$/i.test(text)) {
    return { duration: 0, url: null };
  }

  return null;
}

function parseMessage(text: string):
  | { type: "text"; content: string }
  | { type: "sticker"; emoji: string }
  | { type: "voice"; duration: number; url: string | null }
{
  const trimmed = text.trim();

  const stickerMatch = trimmed.match(/^\[STICKER:(.+)\]$/);
  if (stickerMatch) return { type: "sticker", emoji: stickerMatch[1] };

  const voicePayload = parseVoicePayload(trimmed);
  if (voicePayload) return { type: "voice", duration: voicePayload.duration, url: voicePayload.url };

  if (!trimmed) return { type: "voice", duration: 0, url: null };

  return { type: "text", content: trimmed };
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [showTranslate, setShowTranslate] = useState(false);
  const isOutgoing = message.direction === "outgoing";
  const parsed = parseMessage(message.text);

  return (
    <div className={cn("group flex items-end gap-1.5 mb-2", isOutgoing ? "flex-row-reverse" : "flex-row")}>
      {/* Avatar dot for incoming */}
      {!isOutgoing && (
        <div className="mb-1 h-5 w-5 shrink-0 rounded-full bg-slate-700 flex items-center justify-center text-[9px] text-slate-300 font-bold select-none">
          A
        </div>
      )}

      <div className={cn("flex max-w-[65%] flex-col", isOutgoing ? "items-end" : "items-start")}>
        {/* Bubble */}
        {parsed.type === "sticker" ? (
          <span
            className="text-5xl leading-none cursor-pointer select-none"
            onMouseEnter={() => setShowTranslate(false)}
          >
            {parsed.emoji}
          </span>
        ) : parsed.type === "voice" ? (
          <div
            className={cn(
              "rounded-2xl px-3 py-2",
              isOutgoing
                ? "rounded-br-sm bg-blue-700"
                : "rounded-bl-sm bg-slate-800 border border-slate-700"
            )}
            onMouseEnter={() => setShowTranslate(false)}
          >
            <VoiceMessage src={parsed.url} duration={parsed.duration} isOutgoing={isOutgoing} />
          </div>
        ) : (
          <div
            className={cn(
              "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed cursor-default",
              isOutgoing
                ? "rounded-br-sm bg-blue-700 text-white"
                : "rounded-bl-sm bg-slate-800 border border-slate-700 text-slate-100"
            )}
            onMouseEnter={() => setShowTranslate(true)}
            onMouseLeave={() => setShowTranslate(false)}
          >
            {parsed.content}
          </div>
        )}

        {/* Meta row */}
        <div className={cn("mt-0.5 flex items-center gap-1 text-[10px] text-slate-500", isOutgoing ? "flex-row-reverse" : "flex-row")}>
          <span>{formatTime(message.created_at)}</span>
          {isOutgoing && (
            <span className="flex">
              <Check className="h-3 w-3" />
              <Check className="h-3 w-3 -ml-1.5" />
            </span>
          )}
        </div>

        {/* Translate bar — shown on hover for text messages */}
        {parsed.type === "text" && showTranslate && (
          <div
            onMouseEnter={() => setShowTranslate(true)}
            onMouseLeave={() => setShowTranslate(false)}
            className="w-full"
          >
            <TranslateBar text={parsed.content} isOutgoing={isOutgoing} />
          </div>
        )}
      </div>
    </div>
  );
}
