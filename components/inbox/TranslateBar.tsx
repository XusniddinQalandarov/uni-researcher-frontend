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
