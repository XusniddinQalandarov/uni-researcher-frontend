// components/inbox/StudentProfileSidebar.tsx
"use client";

import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateConversation } from "@/lib/inboxApi";
import type { ConversationDetail } from "@/lib/inboxApi";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface StudentProfileSidebarProps {
  conversation: ConversationDetail;
  workspaceId: string;
}

const STAGES = ["inquiry", "profiled", "matched", "applied", "enrolled"];

const TIER_COLORS: Record<string, string> = {
  reach: "bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300",
  match: "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300",
  safety: "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300",
};

export function StudentProfileSidebar({ conversation, workspaceId }: StudentProfileSidebarProps) {
  const queryClient = useQueryClient();
  const profile = conversation.student_profile;

  const handleStageChange = async (newStage: string | null) => {
    if (!newStage) return;
    try {
      await updateConversation(workspaceId, conversation.id, { stage: newStage });
      queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["inbox-conversation", conversation.id] });
    } catch {
      toast.error("Failed to update stage");
    }
  };

  return (
    <div className="flex h-full w-72 shrink-0 flex-col overflow-y-auto border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
      <h3 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">Student Profile</h3>

      {profile ? (
        <div className="space-y-2 text-sm">
          {profile.gpa !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">GPA</span>
              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                {profile.gpa}/{profile.gpa_scale ?? 4.0}
              </span>
            </div>
          )}
          {profile.ielts_score !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">IELTS</span>
              <span className="font-medium text-neutral-900 dark:text-neutral-100">{profile.ielts_score}</span>
            </div>
          )}
          {profile.toefl_score !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">TOEFL</span>
              <span className="font-medium text-neutral-900 dark:text-neutral-100">{profile.toefl_score}</span>
            </div>
          )}
          {profile.budget_usd !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500 dark:text-neutral-400">Budget</span>
              <span className="font-medium text-neutral-900 dark:text-neutral-100">${profile.budget_usd.toLocaleString()}/yr</span>
            </div>
          )}
          {profile.target_countries.length > 0 && (
            <div>
              <span className="text-neutral-500 dark:text-neutral-400">Countries</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {profile.target_countries.map((c) => (
                  <Badge key={c} variant="outline" className="text-xs border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile.top_matches.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-yellow-500 dark:text-yellow-400" />
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Top Matches</span>
              </div>
              <div className="space-y-2">
                {profile.top_matches.map((match, i) => (
                  <div key={i} className="rounded-md border border-slate-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-700 p-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="max-w-[140px] truncate font-medium text-neutral-900 dark:text-neutral-100">
                        {i + 1}. {match.university_name}
                      </span>
                      <Badge
                        className={`text-xs ${TIER_COLORS[match.tier] ?? "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"}`}
                      >
                        {Math.round((match.score ?? 0) * 100)}%
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-neutral-500 dark:text-neutral-400">{match.program_name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-neutral-400 dark:text-neutral-500">
          Profile will be extracted automatically as the conversation progresses.
        </p>
      )}

      <div className="mt-6">
        <label className="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Pipeline Stage</label>
        <Select value={conversation.stage} onValueChange={handleStageChange}>
          <SelectTrigger className="w-full border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            {STAGES.map((s) => (
              <SelectItem key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
