// hooks/useInboxStream.ts
"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";

interface InboxEvent {
  type: "new_message" | "suggestion_ready" | "profile_updated";
  conversation_id: string;
  message_id?: string;
  suggestion_id?: string;
}

export function useInboxStream(workspaceId: string | undefined) {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!workspaceId || !token) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const url = `${apiBase}/workspaces/${workspaceId}/inbox/stream`;

    let retryDelay = 1000;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let mounted = true;

    function connect() {
      if (!mounted) return;
      const es = new EventSource(`${url}?token=${token}`);
      esRef.current = es;

      es.onopen = () => {
        retryDelay = 1000;
      };

      es.onmessage = (event) => {
        if (!event.data || event.data.trim() === "") return;
        try {
          const data: InboxEvent = JSON.parse(event.data);
          if (data.type === "new_message") {
            queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
            queryClient.invalidateQueries({ queryKey: ["inbox-conversation", data.conversation_id] });
          }
          if (data.type === "suggestion_ready") {
            queryClient.invalidateQueries({ queryKey: ["inbox-suggestion", data.conversation_id] });
          }
          if (data.type === "profile_updated") {
            queryClient.invalidateQueries({ queryKey: ["inbox-conversation", data.conversation_id] });
          }
        } catch {
          // Ignore keep-alive pings (": ping") and non-JSON
        }
      };

      es.onerror = () => {
        es.close();
        esRef.current = null;
        if (mounted) {
          retryTimer = setTimeout(() => {
            retryDelay = Math.min(retryDelay * 2, 30000);
            connect();
          }, retryDelay);
        }
      };
    }

    connect();

    return () => {
      mounted = false;
      if (retryTimer) clearTimeout(retryTimer);
      esRef.current?.close();
      esRef.current = null;
    };
  }, [workspaceId, token, queryClient]);
}
