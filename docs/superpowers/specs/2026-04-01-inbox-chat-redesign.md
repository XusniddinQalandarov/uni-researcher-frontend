# Inbox Chat Page Redesign

**Date:** 2026-04-01  
**Status:** Approved

## Overview

Complete redesign of `/dashboard/inbox/conversations` — a unified Telegram + Instagram chat interface with modern dark UI, platform tabs, voice message playback/recording, hover-to-translate, and AI suggestions. Student profile sidebar removed; this page is chat-only.

---

## Layout

Three-column → Two-column layout:

```
┌─────────────────────┬──────────────────────────────┐
│  Left panel (280px) │  Chat panel (flex)            │
│  ─ Header + Search  │  ─ Contact header             │
│  ─ Platform tabs    │  ─ Message list               │
│  ─ Conversation     │  ─ AI suggestion bar          │
│    list             │  ─ Input bar                  │
└─────────────────────┴──────────────────────────────┘
```

No right sidebar.

---

## Left Panel

### Header
- Title "Inbox"
- Search icon button (toggles search bar)
- Plus icon button → opens LinkAccountModal

### Platform Tabs
- **Telegram** tab (paper-plane icon, blue) — shows unread count badge
- **Instagram** tab (camera icon, pink)
- **All** tab (list icon)
- Active tab: white text + blue bottom border
- Empty state per tab: "No [platform] account linked yet" with a link to settings

### Conversation List
Each item:
- Avatar with platform dot badge (Telegram=blue, Instagram=pink)
- Name + message preview (voice messages show mic icon + duration, stickers show smile icon)
- Timestamp + unread blue dot
- Active item: highlighted background

---

## Chat Panel

### Contact Header
- Avatar + online dot
- Name + platform sub-label (icon + "Telegram · online")
- Search icon button, More (…) icon button

### Message Bubbles

| Type | Incoming | Outgoing |
|------|----------|----------|
| Text | Dark bg, left-radius clipped | Blue bg, right-radius clipped |
| Voice | Play icon + waveform + duration | Same, lighter colors |
| Sticker | Large emoji (48px), transparent bg | — (not sent from web) |
| System | Centered gray label | — |

**Voice messages:**
- Waveform: 15 bars of varying heights, played portion highlighted in blue
- Play/pause toggle, duration label
- Received: dark bubble; Sent: blue bubble

**Stickers:** Displayed as large emoji (48px), no bubble background.

**Read receipts:** Double-check SVG icons on outgoing messages.

### Hover-to-Translate
- On hover over any message bubble, a globe icon button appears
- Click → translation bar appears below the bubble
- Translation bar: globe icon + translated text + `RU → UZ` badge + ⇄ Switch button
- Switch button flips direction (UZ → RU)
- Translation fetched via `/api/translate` (OpenRouter or a free API — TBD at implementation)
- "Show original" link to collapse

### AI Suggestion Bar
- Shown above input when a pending suggestion exists (polled from `GET /conversations/{id}/suggestion`)
- Sparkles icon + "AI Suggestion" label
- Suggested text
- Actions: **Send** (check icon), **Edit** (pencil icon), **Dismiss** (X icon)
- Send → calls approve endpoint, inserts message
- Edit → copies text into input field, dismisses bar
- Dismiss → hides bar for this session

### Input Bar
- Smiley icon button → emoji picker popover (simple grid)
- Text input (rounded, dark bg)
- Mic icon button:
  - Click → starts recording (button turns red, animated pulse)
  - Click again → stops and sends voice message as audio blob via `/send` endpoint
- Send icon button → sends text

---

## Implementation Notes

- **Icons:** Lucide React throughout UI; emoji only inside message content
- **State:** React Query for conversations/messages, Zustand for auth
- **Realtime:** existing SSE hook `useInboxStream` — no changes needed
- **Voice recording:** `MediaRecorder` API, output as `audio/webm`, send as multipart or base64 — backend must accept audio in the send endpoint (needs extension)
- **Translation:** on-demand, cached per message in local React state (no DB)
- **Tabs filter:** replaces the old account dropdown in InboxHeader — filter `conversations` query by `platform` derived from linked account's `phone_number`

---

## Files to Create / Modify

| File | Action |
|------|--------|
| `app/[locale]/dashboard/inbox/conversations/page.tsx` | Rewrite |
| `components/inbox/InboxHeader.tsx` | Remove (replaced inline) |
| `components/inbox/ConversationList.tsx` | Rewrite |
| `components/inbox/ConversationThread.tsx` | Rewrite |
| `components/inbox/PlatformTabs.tsx` | Create |
| `components/inbox/MessageBubble.tsx` | Create |
| `components/inbox/VoiceMessage.tsx` | Create |
| `components/inbox/TranslateBar.tsx` | Create |
| `components/inbox/AiSuggestionBar.tsx` | Create |
| `components/inbox/VoiceRecorder.tsx` | Create |
| `lib/inboxApi.ts` | Extend (voice send, translate) |
