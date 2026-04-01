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
