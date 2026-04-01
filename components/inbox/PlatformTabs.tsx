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
