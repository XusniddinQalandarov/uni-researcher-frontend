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
