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
  reach: "bg-red-100 text-red-700",
  match: "bg-yellow-100 text-yellow-700",
  safety: "bg-green-100 text-green-700",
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
    <div className="flex h-full w-72 shrink-0 flex-col overflow-y-auto border-l bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-neutral-900">Student Profile</h3>

      {profile ? (
        <div className="space-y-2 text-sm">
          {profile.gpa !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500">GPA</span>
              <span className="font-medium">
                {profile.gpa}/{profile.gpa_scale ?? 4.0}
              </span>
            </div>
          )}
          {profile.ielts_score !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500">IELTS</span>
              <span className="font-medium">{profile.ielts_score}</span>
            </div>
          )}
          {profile.toefl_score !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500">TOEFL</span>
              <span className="font-medium">{profile.toefl_score}</span>
            </div>
          )}
          {profile.budget_usd !== null && (
            <div className="flex justify-between">
              <span className="text-neutral-500">Budget</span>
              <span className="font-medium">${profile.budget_usd.toLocaleString()}/yr</span>
            </div>
          )}
          {profile.target_countries.length > 0 && (
            <div>
              <span className="text-neutral-500">Countries</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {profile.target_countries.map((c) => (
                  <Badge key={c} variant="outline" className="text-xs">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile.top_matches.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-yellow-500" />
                <span className="text-xs font-semibold text-neutral-700">Top Matches</span>
              </div>
              <div className="space-y-2">
                {profile.top_matches.map((match, i) => (
                  <div key={i} className="rounded-md border bg-neutral-50 p-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="max-w-[140px] truncate font-medium">
                        {i + 1}. {match.university_name}
                      </span>
                      <Badge
                        className={`text-xs ${TIER_COLORS[match.tier] ?? "bg-gray-100 text-gray-600"}`}
                      >
                        {Math.round((match.score ?? 0) * 100)}%
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-neutral-500">{match.program_name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-neutral-400">
          Profile will be extracted automatically as the conversation progresses.
        </p>
      )}

      <div className="mt-6">
        <label className="mb-1 block text-xs font-medium text-neutral-500">Pipeline Stage</label>
        <Select value={conversation.stage} onValueChange={handleStageChange}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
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
