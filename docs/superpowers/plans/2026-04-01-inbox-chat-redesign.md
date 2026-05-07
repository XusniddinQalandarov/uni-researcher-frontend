# Inbox Chat Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completely redesign the `/dashboard/inbox/conversations` page with platform tabs (Telegram/Instagram), dark modern UI, voice playback + recording, hover-to-translate, and AI suggestion bar — removing the student profile sidebar.

**Architecture:** Replace the three-column layout (list | thread | profile sidebar) with a two-column layout (list | chat). The conversation list gains platform tabs that filter by account platform. New isolated components handle voice, translation, and AI suggestions. A Next.js API route powers translation via OpenRouter.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Lucide React, @tanstack/react-query, MediaRecorder API (voice recording), OpenRouter API (translation).

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `app/[locale]/dashboard/inbox/conversations/page.tsx` | Rewrite | Page shell, state, queries, platform tab filter |
| `components/inbox/PlatformTabs.tsx` | Create | Telegram / Instagram / All tab selector |
| `components/inbox/ConversationList.tsx` | Rewrite | List with platform-badged items, search, delete |
| `components/inbox/ConversationThread.tsx` | Rewrite | Chat header, message list, input bar, voice recorder |
| `components/inbox/MessageBubble.tsx` | Rewrite | Text / voice / sticker bubble + translate-on-hover |
| `components/inbox/VoiceMessage.tsx` | Create | Waveform playback UI (play/pause, progress) |
| `components/inbox/VoiceRecorder.tsx` | Create | MediaRecorder integration, hold-to-record UI |
| `components/inbox/TranslateBar.tsx` | Create | Inline translation bar with language switch |
| `components/inbox/AiSuggestionBar.tsx` | Create | AI suggestion panel (Send / Edit / Dismiss) |
| `app/api/translate/route.ts` | Create | Next.js API route → OpenRouter translation |
| `components/inbox/InboxHeader.tsx` | Delete | Replaced by inline header in page |
| `lib/inboxApi.ts` | Extend | Add `sendVoiceMessage` function |

---

## Task 1: Create `PlatformTabs` component

**Files:**
- Create: `components/inbox/PlatformTabs.tsx`

- [ ] **Step 1: Create the component**

```tsx
// components/inbox/PlatformTabs.tsx
"use client";

import { cn } from "@/lib/utils";
import { Send, Camera, List } from "lucide-react";

export type PlatformFilter = "all" | "telegram" | "instagram";

interface PlatformTabsProps {
  value: PlatformFilter;
  onChange: (v: PlatformFilter) => void;
  telegramUnread: number;
  instagramUnread: number;
}

const TABS: { value: PlatformFilter; label: string; icon: React.ReactNode; unreadKey: "telegramUnread" | "instagramUnread" | null }[] = [
  { value: "telegram", label: "Telegram", icon: <Send className="h-3 w-3" />, unreadKey: "telegramUnread" },
  { value: "instagram", label: "Instagram", icon: <Camera className="h-3 w-3" />, unreadKey: "instagramUnread" },
  { value: "all", label: "All", icon: <List className="h-3 w-3" />, unreadKey: null },
];

export function PlatformTabs({ value, onChange, telegramUnread, instagramUnread }: PlatformTabsProps) {
  const counts = { telegramUnread, instagramUnread };

  return (
    <div className="flex border-b border-slate-800 px-2 gap-0.5 bg-slate-900">
      {TABS.map((tab) => {
        const unread = tab.unreadKey ? counts[tab.unreadKey] : 0;
        return (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors",
              value === tab.value
                ? "border-blue-500 text-slate-100"
                : "border-transparent text-slate-500 hover:text-slate-300"
            )}
          >
            <span className={cn(
              value === tab.value && tab.value === "telegram" ? "text-sky-400" : "",
              value === tab.value && tab.value === "instagram" ? "text-pink-400" : "",
            )}>
              {tab.icon}
            </span>
            {tab.label}
            {unread > 0 && (
              <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white leading-none">
                {unread}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep PlatformTabs
```
Expected: no output (no errors).

- [ ] **Step 3: Commit**

```bash
git add components/inbox/PlatformTabs.tsx
git commit -m "feat(inbox): add PlatformTabs component"
```

---

## Task 2: Create `VoiceMessage` playback component

**Files:**
- Create: `components/inbox/VoiceMessage.tsx`

- [ ] **Step 1: Create the component**

```tsx
// components/inbox/VoiceMessage.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceMessageProps {
  src: string | null;   // audio URL; null = unknown/unavailable
  duration: number;     // seconds
  isOutgoing: boolean;
}

const BARS = 20;

export function VoiceMessage({ src, duration, isOutgoing }: VoiceMessageProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0-1
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!src) return;
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.addEventListener("timeupdate", () => {
      setProgress(audio.currentTime / (audio.duration || duration));
      setElapsed(Math.floor(audio.currentTime));
    });
    audio.addEventListener("ended", () => { setPlaying(false); setProgress(0); setElapsed(0); });
    return () => { audio.pause(); };
  }, [src, duration]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); }
    else { audio.play(); setPlaying(true); }
  };

  const playedBars = Math.round(progress * BARS);
  const displayTime = elapsed > 0 ? elapsed : duration;
  const mins = Math.floor(displayTime / 60);
  const secs = displayTime % 60;

  const barBase = isOutgoing ? "bg-white/25" : "bg-slate-600";
  const barPlayed = isOutgoing ? "bg-white/80" : "bg-blue-500";
  const btnBg = isOutgoing ? "bg-white/20 hover:bg-white/30" : "bg-blue-600 hover:bg-blue-500";
  const textColor = isOutgoing ? "text-white/60" : "text-slate-400";

  return (
    <div className="flex items-center gap-2 min-w-[160px]">
      <button
        onClick={src ? toggle : undefined}
        disabled={!src}
        className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors", btnBg, !src && "opacity-40 cursor-not-allowed")}
      >
        {playing
          ? <Pause className="h-3 w-3 text-white" />
          : <Play className="h-3 w-3 text-white ml-0.5" />}
      </button>

      <div className="flex flex-1 items-end gap-[2px] h-6">
        {Array.from({ length: BARS }).map((_, i) => {
          const heights = [8,13,9,17,11,15,8,19,12,16,9,14,18,10,15,8,12,17,11,14];
          return (
            <div
              key={i}
              style={{ height: heights[i % heights.length] }}
              className={cn("w-[2px] rounded-sm transition-colors", i < playedBars ? barPlayed : barBase)}
            />
          );
        })}
      </div>

      <span className={cn("shrink-0 text-[10px] tabular-nums", textColor)}>
        {mins}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep VoiceMessage
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add components/inbox/VoiceMessage.tsx
git commit -m "feat(inbox): add VoiceMessage playback component"
```

---

## Task 3: Create `TranslateBar` component

**Files:**
- Create: `components/inbox/TranslateBar.tsx`
- Create: `app/api/translate/route.ts`

- [ ] **Step 1: Create the Next.js API route for translation**

```ts
// app/api/translate/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { text, from, to } = await req.json();
  if (!text || !from || !to) {
    return NextResponse.json({ error: "Missing params" }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "No API key" }, { status: 500 });
  }

  const prompt = `Translate the following text from ${from} to ${to}. Reply with ONLY the translated text, no explanations:\n\n${text}`;

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-001",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Translation failed" }, { status: 502 });
  }

  const data = await res.json();
  const translated = data.choices?.[0]?.message?.content?.trim() ?? "";
  return NextResponse.json({ translated });
}
```

- [ ] **Step 2: Create the `TranslateBar` component**

```tsx
// components/inbox/TranslateBar.tsx
"use client";

import { useState } from "react";
import { Globe, ArrowLeftRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type LangPair = { from: string; to: string; label: string };

const PAIRS: LangPair[] = [
  { from: "Russian", to: "Uzbek", label: "RU → UZ" },
  { from: "Uzbek", to: "Russian", label: "UZ → RU" },
  { from: "English", to: "Uzbek", label: "EN → UZ" },
  { from: "Uzbek", to: "English", label: "UZ → EN" },
];

interface TranslateBarProps {
  text: string;
  isOutgoing: boolean;
}

export function TranslateBar({ text, isOutgoing }: TranslateBarProps) {
  const [pairIdx, setPairIdx] = useState(0);
  const [translated, setTranslated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pair = PAIRS[pairIdx];

  const translate = async () => {
    setLoading(true);
    setTranslated(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, from: pair.from, to: pair.to }),
      });
      const data = await res.json();
      setTranslated(data.translated ?? "Translation failed");
    } catch {
      setTranslated("Translation failed");
    } finally {
      setLoading(false);
    }
  };

  const switchPair = () => {
    setPairIdx((i) => (i + 1) % PAIRS.length);
    setTranslated(null);
  };

  return (
    <div className={cn(
      "mt-1 flex flex-col gap-1 rounded-lg border p-2 text-xs",
      isOutgoing
        ? "border-white/10 bg-white/5 text-white/70"
        : "border-slate-700 bg-slate-800/60 text-slate-400"
    )}>
      <div className="flex items-center gap-1.5">
        <Globe className="h-3 w-3 shrink-0 text-blue-400" />
        {translated ? (
          <span className={cn("flex-1", isOutgoing ? "text-white/90" : "text-slate-200")}>
            {translated}
          </span>
        ) : (
          <button
            onClick={translate}
            disabled={loading}
            className="flex-1 text-left text-blue-400 hover:text-blue-300 disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" /> Translating…
              </span>
            ) : (
              `Translate (${pair.label})`
            )}
          </button>
        )}
        <span className={cn(
          "shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium",
          isOutgoing ? "bg-white/10 text-white/50" : "bg-slate-700 text-slate-400"
        )}>
          {pair.label}
        </span>
        <button
          onClick={switchPair}
          className="shrink-0 text-blue-400 hover:text-blue-300"
          title="Switch language direction"
        >
          <ArrowLeftRight className="h-3 w-3" />
        </button>
      </div>
      {translated && (
        <button
          onClick={() => setTranslated(null)}
          className="self-start text-[10px] text-slate-500 hover:text-slate-400 underline"
        >
          Show original
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Add `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` to frontend `.env.local`**

```bash
echo "OPENROUTER_API_KEY=<your-api-key-here>" >> /Users/macstore.uz/uni-researcher-frontend/.env.local
echo "OPENROUTER_MODEL=google/gemini-2.0-flash-001" >> /Users/macstore.uz/uni-researcher-frontend/.env.local
```

- [ ] **Step 4: Verify compilation**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep -E "TranslateBar|translate"
```
Expected: no output.

- [ ] **Step 5: Commit**

```bash
git add components/inbox/TranslateBar.tsx app/api/translate/route.ts
git commit -m "feat(inbox): add TranslateBar component and /api/translate route"
```

---

## Task 4: Create `AiSuggestionBar` component

**Files:**
- Create: `components/inbox/AiSuggestionBar.tsx`

- [ ] **Step 1: Create the component**

```tsx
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
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep AiSuggestion
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add components/inbox/AiSuggestionBar.tsx
git commit -m "feat(inbox): add AiSuggestionBar component"
```

---

## Task 5: Create `VoiceRecorder` component

**Files:**
- Create: `components/inbox/VoiceRecorder.tsx`

- [ ] **Step 1: Create the component**

```tsx
// components/inbox/VoiceRecorder.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
  onRecorded: (blob: Blob, durationSeconds: number) => void;
  disabled?: boolean;
}

export function VoiceRecorder({ onRecorded, disabled }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const start = async () => {
    if (disabled) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
        onRecorded(blob, duration);
      };
      recorder.start();
      recorderRef.current = recorder;
      startTimeRef.current = Date.now();
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      // microphone permission denied — silently ignore
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => () => { stop(); }, []);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <button
      type="button"
      onClick={recording ? stop : start}
      disabled={disabled}
      title={recording ? "Stop recording" : "Record voice message"}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all",
        recording
          ? "bg-red-600 hover:bg-red-500 animate-pulse"
          : "bg-slate-700 hover:bg-slate-600",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      {recording ? (
        <span className="flex items-center gap-1">
          <Square className="h-3 w-3 text-white fill-white" />
          <span className="text-[9px] text-white tabular-nums">{mins}:{String(secs).padStart(2,"0")}</span>
        </span>
      ) : (
        <Mic className="h-4 w-4 text-slate-300" />
      )}
    </button>
  );
}
```

- [ ] **Step 2: Add `sendVoiceMessage` to `lib/inboxApi.ts`**

Add this function at the end of `lib/inboxApi.ts`:

```ts
export async function sendVoiceMessage(
  workspaceId: string,
  convId: string,
  audioBlob: Blob,
  durationSeconds: number
): Promise<MessageItem> {
  const form = new FormData();
  form.append("audio", audioBlob, "voice.webm");
  form.append("duration", String(durationSeconds));
  const res = await api.post(
    `/workspaces/${workspaceId}/inbox/conversations/${convId}/send-voice`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data as MessageItem;
}
```

- [ ] **Step 3: Compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep -E "VoiceRecorder|sendVoice"
```
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add components/inbox/VoiceRecorder.tsx lib/inboxApi.ts
git commit -m "feat(inbox): add VoiceRecorder component and sendVoiceMessage API"
```

---

## Task 6: Rewrite `MessageBubble`

**Files:**
- Modify: `components/inbox/MessageBubble.tsx`

- [ ] **Step 1: Rewrite the file**

```tsx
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

function parseMessage(text: string): 
  | { type: "text"; content: string }
  | { type: "sticker"; emoji: string }
  | { type: "voice"; duration: number; url: string | null }
{
  const stickerMatch = text.match(/^\[STICKER:(.+)\]$/);
  if (stickerMatch) return { type: "sticker", emoji: stickerMatch[1] };

  const voiceMatch = text.match(/^\[VOICE:dur=(\d+)(?:,url=(.+))?\]$/);
  if (voiceMatch) return { type: "voice", duration: parseInt(voiceMatch[1]), url: voiceMatch[2] ?? null };

  return { type: "text", content: text };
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
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep MessageBubble
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add components/inbox/MessageBubble.tsx
git commit -m "feat(inbox): rewrite MessageBubble with voice, sticker, and translate support"
```

---

## Task 7: Rewrite `ConversationList`

**Files:**
- Modify: `components/inbox/ConversationList.tsx`

- [ ] **Step 1: Rewrite the file**

```tsx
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
  if (text.startsWith("[VOICE:")) return <Mic className="h-3 w-3 shrink-0" />;
  if (text.startsWith("[STICKER:")) return <Smile className="h-3 w-3 shrink-0" />;
  return null;
}

function previewText(text: string | null): string {
  if (!text) return "No messages yet";
  if (text.startsWith("[VOICE:")) return "Voice message";
  if (text.startsWith("[STICKER:")) return "Sticker";
  return text;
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
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep ConversationList
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add components/inbox/ConversationList.tsx
git commit -m "feat(inbox): rewrite ConversationList with platform badges and dark UI"
```

---

## Task 8: Rewrite `ConversationThread`

**Files:**
- Modify: `components/inbox/ConversationThread.tsx`

- [ ] **Step 1: Rewrite the file**

```tsx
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
  deleteConversation,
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
  onConversationDeleted,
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
            {platformLabel} · online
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
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1 | grep ConversationThread
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add components/inbox/ConversationThread.tsx
git commit -m "feat(inbox): rewrite ConversationThread with voice, AI bar, dark UI"
```

---

## Task 9: Rewrite the page and wire everything together

**Files:**
- Modify: `app/[locale]/dashboard/inbox/conversations/page.tsx`
- Delete: `components/inbox/InboxHeader.tsx` (inline the header into the page)

- [ ] **Step 1: Rewrite the page**

```tsx
// app/[locale]/dashboard/inbox/conversations/page.tsx
"use client";

import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { useInboxStream } from "@/hooks/useInboxStream";
import { PlatformTabs, type PlatformFilter } from "@/components/inbox/PlatformTabs";
import { ConversationList } from "@/components/inbox/ConversationList";
import { ConversationThread } from "@/components/inbox/ConversationThread";
import { LinkAccountModal } from "@/components/inbox/LinkAccountModal";
import {
  listAccounts,
  listConversations,
  getConversation,
  updateConversation,
  deleteConversation,
} from "@/lib/inboxApi";
import type { LinkedAccount, ConversationSummary, ConversationDetail } from "@/lib/inboxApi";

export default function InboxConversationsPage() {
  const workspace = useAuthStore((s) => s.workspace);
  const workspaceId = workspace?.id;
  const queryClient = useQueryClient();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  useInboxStream(workspaceId);

  const { data: accounts = [] } = useQuery<LinkedAccount[]>({
    queryKey: ["inbox-accounts", workspaceId],
    queryFn: () => listAccounts(workspaceId!),
    enabled: !!workspaceId,
  });

  const { data: allConversations = [] } = useQuery<ConversationSummary[]>({
    queryKey: ["inbox-conversations", workspaceId],
    queryFn: () => listConversations(workspaceId!),
    enabled: !!workspaceId,
    refetchInterval: false,
  });

  const { data: selectedConversation } = useQuery<ConversationDetail>({
    queryKey: ["inbox-conversation", selectedConvId],
    queryFn: () => getConversation(workspaceId!, selectedConvId!),
    enabled: !!workspaceId && !!selectedConvId,
  });

  // Build account map for platform lookups
  const accountMap = useMemo(
    () => Object.fromEntries(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  // Filter conversations by platform tab
  const conversations = useMemo(() => {
    if (platformFilter === "all") return allConversations;
    return allConversations.filter((c) => {
      const account = accountMap[c.linked_account_id];
      return account?.platform === platformFilter;
    });
  }, [allConversations, accountMap, platformFilter]);

  // Unread counts per platform
  const telegramUnread = useMemo(() =>
    allConversations.filter((c) => !c.is_read && accountMap[c.linked_account_id]?.platform === "telegram").length,
    [allConversations, accountMap]
  );
  const instagramUnread = useMemo(() =>
    allConversations.filter((c) => !c.is_read && accountMap[c.linked_account_id]?.platform === "instagram").length,
    [allConversations, accountMap]
  );

  const handleSelectConversation = async (convId: string) => {
    setSelectedConvId(convId);
    const conv = conversations.find((c) => c.id === convId);
    if (conv && !conv.is_read) {
      try {
        await updateConversation(workspaceId!, convId, { is_read: true });
        queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
      } catch { /* best-effort */ }
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    await deleteConversation(workspaceId!, convId);
    if (selectedConvId === convId) setSelectedConvId(null);
    queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
  };

  const selectedAccount = selectedConversation
    ? accountMap[selectedConversation.linked_account_id]
    : undefined;

  if (!workspaceId) return null;

  return (
    <div className="flex h-full bg-slate-900 text-slate-100">
      {/* ── Left panel ── */}
      <div className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900">
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-800">
          <h1 className="flex-1 text-base font-bold text-slate-100">Inbox</h1>
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsLinkModalOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-700 text-white hover:bg-blue-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar */}
        {searchOpen && (
          <div className="px-3 py-2 border-b border-slate-800">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              className="w-full rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>
        )}

        {/* Platform tabs */}
        <PlatformTabs
          value={platformFilter}
          onChange={setPlatformFilter}
          telegramUnread={telegramUnread}
          instagramUnread={instagramUnread}
        />

        {/* Conversation list */}
        <ConversationList
          conversations={conversations}
          accounts={accounts}
          selectedId={selectedConvId}
          onSelect={handleSelectConversation}
          searchQuery={search}
          onDelete={handleDeleteConversation}
        />
      </div>

      {/* ── Chat panel ── */}
      <div className="flex flex-1 overflow-hidden">
        {selectedConversation ? (
          <ConversationThread
            conversation={selectedConversation}
            workspaceId={workspaceId}
            account={selectedAccount}
            onConversationDeleted={() => setSelectedConvId(null)}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-600">
            Select a conversation to start messaging.
          </div>
        )}
      </div>

      <LinkAccountModal
        workspaceId={workspaceId}
        isOpen={isLinkModalOpen}
        onClose={() => {
          setIsLinkModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["inbox-accounts", workspaceId] });
        }}
      />
    </div>
  );
}
```

- [ ] **Step 2: Full compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1
```
Expected: no errors. Fix any type errors before proceeding.

- [ ] **Step 3: Start dev server and visually verify**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npm run dev
```

Open `http://localhost:3000/en/dashboard/inbox/conversations`. Verify:
- Dark background throughout
- Telegram / Instagram / All tabs visible
- Conversation list items show platform badge dots
- Clicking a conversation opens the chat panel
- Input bar shows emoji / mic / send icons (not emoji characters)
- No student profile sidebar

- [ ] **Step 4: Commit**

```bash
git add app/[locale]/dashboard/inbox/conversations/page.tsx
git commit -m "feat(inbox): rewrite conversations page with platform tabs, dark UI, voice, translate"
```

---

## Task 10: Clean up and final polish

**Files:**
- Delete: `components/inbox/InboxHeader.tsx`
- Modify: `components/inbox/AiSuggestionPanel.tsx` (keep — still used in old thread, remove if unused)

- [ ] **Step 1: Check if `InboxHeader` is still imported anywhere**

```bash
grep -r "InboxHeader" /Users/macstore.uz/uni-researcher-frontend/app /Users/macstore.uz/uni-researcher-frontend/components --include="*.tsx"
```
If no results: safe to delete.

- [ ] **Step 2: Delete `InboxHeader` if unused**

```bash
rm /Users/macstore.uz/uni-researcher-frontend/components/inbox/InboxHeader.tsx
```

- [ ] **Step 3: Check `AiSuggestionPanel` usage**

```bash
grep -r "AiSuggestionPanel" /Users/macstore.uz/uni-researcher-frontend/components /Users/macstore.uz/uni-researcher-frontend/app --include="*.tsx"
```
If only referenced in old `ConversationThread` (now replaced), delete it too:
```bash
rm /Users/macstore.uz/uni-researcher-frontend/components/inbox/AiSuggestionPanel.tsx 2>/dev/null || true
```

- [ ] **Step 4: Add `.superpowers/` to frontend `.gitignore`**

```bash
echo ".superpowers/" >> /Users/macstore.uz/uni-researcher-frontend/.gitignore
```

- [ ] **Step 5: Final compile check**

```bash
cd /Users/macstore.uz/uni-researcher-frontend && npx tsc --noEmit 2>&1
```
Expected: no errors.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore(inbox): remove unused InboxHeader and AiSuggestionPanel, update .gitignore"
```
