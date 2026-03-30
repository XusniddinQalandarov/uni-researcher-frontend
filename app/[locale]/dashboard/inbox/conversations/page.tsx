// app/[locale]/dashboard/inbox/conversations/page.tsx
"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";
import { useInboxStream } from "@/hooks/useInboxStream";
import { InboxHeader } from "@/components/inbox/InboxHeader";
import { ConversationList } from "@/components/inbox/ConversationList";
import { ConversationThread } from "@/components/inbox/ConversationThread";
import { StudentProfileSidebar } from "@/components/inbox/StudentProfileSidebar";
import { LinkAccountModal } from "@/components/inbox/LinkAccountModal";
import { Link } from "@/i18n/routing";
import {
  listAccounts,
  listConversations,
  getConversation,
  updateConversation,
} from "@/lib/inboxApi";
import type { LinkedAccount, ConversationSummary, ConversationDetail } from "@/lib/inboxApi";

export default function InboxConversationsPage() {
  const workspace = useAuthStore((state) => state.workspace);
  const workspaceId = workspace?.id;
  const queryClient = useQueryClient();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  useInboxStream(workspaceId);

  const { data: accounts = [] } = useQuery<LinkedAccount[]>({
    queryKey: ["inbox-accounts", workspaceId],
    queryFn: () => listAccounts(workspaceId!),
    enabled: !!workspaceId,
  });

  const { data: conversations = [] } = useQuery<ConversationSummary[]>({
    queryKey: ["inbox-conversations", workspaceId, selectedAccountId],
    queryFn: () =>
      listConversations(workspaceId!, selectedAccountId ? { account_id: selectedAccountId } : {}),
    enabled: !!workspaceId,
    refetchInterval: false,
  });

  const { data: selectedConversation } = useQuery<ConversationDetail>({
    queryKey: ["inbox-conversation", selectedConvId],
    queryFn: () => getConversation(workspaceId!, selectedConvId!),
    enabled: !!workspaceId && !!selectedConvId,
  });

  const handleSelectConversation = async (convId: string) => {
    setSelectedConvId(convId);
    const conv = conversations.find((c) => c.id === convId);
    if (conv && !conv.is_read) {
      try {
        await updateConversation(workspaceId!, convId, { is_read: true });
        queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId, selectedAccountId] });
      } catch {
        // Best-effort
      }
    }
  };

  if (!workspaceId) return null;

  return (
    <div className="flex h-full flex-col">
      <InboxHeader
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        onAccountChange={setSelectedAccountId}
        search={search}
        onSearchChange={setSearch}
        onLinkAccount={() => setIsLinkModalOpen(true)}
      />

      <div className="flex items-center gap-3 border-b bg-white px-4 py-2">
        <span className="text-xs font-medium text-neutral-500">View:</span>
        <span className="text-xs font-medium text-blue-700">Inbox</span>
        <Link
          href="/dashboard/inbox/conversations/pipeline"
          className="text-xs text-neutral-500 hover:text-blue-700 hover:underline"
        >
          Pipeline
        </Link>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex w-72 shrink-0 flex-col overflow-hidden border-r bg-white">
          <ConversationList
            conversations={conversations}
            selectedId={selectedConvId}
            onSelect={handleSelectConversation}
            searchQuery={search}
          />
        </div>

        <div className="flex flex-1 overflow-hidden">
          {selectedConversation ? (
            <ConversationThread conversation={selectedConversation} workspaceId={workspaceId} />
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-neutral-400">
              Select a conversation to start messaging.
            </div>
          )}
        </div>

        {selectedConversation && (
          <StudentProfileSidebar conversation={selectedConversation} workspaceId={workspaceId} />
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
