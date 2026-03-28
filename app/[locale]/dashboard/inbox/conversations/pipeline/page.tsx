// app/[locale]/dashboard/inbox/conversations/pipeline/page.tsx
"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/i18n/routing";
import { useAuthStore } from "@/lib/store";
import { PipelineKanban } from "@/components/inbox/PipelineKanban";
import { listConversations, updateConversation } from "@/lib/inboxApi";
import type { ConversationSummary } from "@/lib/inboxApi";
import { toast } from "sonner";
import { Link } from "@/i18n/routing";

export default function PipelinePage() {
  const workspace = useAuthStore((state) => state.workspace);
  const workspaceId = workspace?.id;
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data: conversations = [], isLoading } = useQuery<ConversationSummary[]>({
    queryKey: ["pipeline-conversations", workspaceId],
    queryFn: () => listConversations(workspaceId!),
    enabled: !!workspaceId,
  });

  const handleStageChange = async (convId: string, newStage: string) => {
    try {
      await updateConversation(workspaceId!, convId, { stage: newStage });
      await queryClient.invalidateQueries({ queryKey: ["pipeline-conversations", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
    } catch {
      toast.error("Failed to update stage");
    }
  };

  const handleCardClick = (convId: string) => {
    router.push(`/dashboard/inbox/conversations?conv=${convId}`);
  };

  if (!workspaceId) return null;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Lead Pipeline</h1>
          <p className="text-sm text-neutral-500">
            Drag cards between columns to update student stage.
          </p>
        </div>
        <Link
          href="/dashboard/inbox/conversations"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Inbox
        </Link>
      </div>

      {isLoading ? (
        <p className="text-sm text-neutral-400">Loading pipeline...</p>
      ) : (
        <PipelineKanban
          conversations={conversations}
          onStageChange={handleStageChange}
          onCardClick={handleCardClick}
        />
      )}
    </div>
  );
}
