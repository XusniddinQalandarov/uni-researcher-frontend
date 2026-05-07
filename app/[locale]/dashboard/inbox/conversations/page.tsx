// app/[locale]/dashboard/inbox/conversations/page.tsx
"use client";

import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useInboxStream } from "@/hooks/useInboxStream";
import { PlatformTabs, type PlatformFilter } from "@/components/inbox/PlatformTabs";
import { ConversationList } from "@/components/inbox/ConversationList";
import { ConversationThread } from "@/components/inbox/ConversationThread";
import { LinkAccountModal } from "@/components/inbox/LinkAccountModal";
import {
  listAccounts,
  listConversations,
  getConversation,
  updateConversation,
  deleteConversation,
} from "@/lib/inboxApi";
import type { LinkedAccount, ConversationSummary, ConversationDetail } from "@/lib/inboxApi";

export default function InboxConversationsPage() {
  const workspace = useAuthStore((s) => s.workspace);
  const workspaceId = workspace?.id;
  const queryClient = useQueryClient();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  useInboxStream(workspaceId);

  const { data: accounts = [] } = useQuery<LinkedAccount[]>({
    queryKey: ["inbox-accounts", workspaceId],
    queryFn: () => listAccounts(workspaceId!),
    enabled: !!workspaceId,
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });

  const { data: allConversations = [] } = useQuery<ConversationSummary[]>({
    queryKey: ["inbox-conversations", workspaceId],
    queryFn: () => listConversations(workspaceId!),
    enabled: !!workspaceId,
    refetchInterval: 10_000,
    refetchIntervalInBackground: true,
  });

  const { data: selectedConversation } = useQuery<ConversationDetail>({
    queryKey: ["inbox-conversation", selectedConvId],
    queryFn: () => getConversation(workspaceId!, selectedConvId!),
    enabled: !!workspaceId && !!selectedConvId,
    refetchInterval: 10_000,
    refetchIntervalInBackground: true,
  });

  // Build account map for platform lookups
  const accountMap = useMemo(
    () => Object.fromEntries(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  // Filter conversations by platform tab
  const conversations = useMemo(() => {
    if (platformFilter === "all") return allConversations;
    return allConversations.filter((c) => {
      const account = accountMap[c.linked_account_id];
      return account?.platform === platformFilter;
    });
  }, [allConversations, accountMap, platformFilter]);

  // Unread counts per platform
  const telegramUnread = useMemo(() =>
    allConversations.filter((c) => !c.is_read && accountMap[c.linked_account_id]?.platform === "telegram").length,
    [allConversations, accountMap]
  );
  const instagramUnread = useMemo(() =>
    allConversations.filter((c) => !c.is_read && accountMap[c.linked_account_id]?.platform === "instagram").length,
    [allConversations, accountMap]
  );

  const telegramAccounts = accounts.filter((account) => account.platform === "telegram");
  const hasActiveTelegramAccount = telegramAccounts.some((account) => account.status === "active");

  const handleSelectConversation = async (convId: string) => {
    setSelectedConvId(convId);
    const conv = conversations.find((c) => c.id === convId);
    if (conv && !conv.is_read) {
      try {
        await updateConversation(workspaceId!, convId, { is_read: true });
        queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
      } catch { /* best-effort */ }
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    await deleteConversation(workspaceId!, convId);
    if (selectedConvId === convId) setSelectedConvId(null);
    queryClient.invalidateQueries({ queryKey: ["inbox-conversations", workspaceId] });
  };

  const selectedAccount = selectedConversation
    ? accountMap[selectedConversation.linked_account_id]
    : undefined;

  if (!workspaceId) return null;

  return (
    <div className="flex h-full bg-slate-900 text-slate-100">
      {/* ── Left panel ── */}
      <div className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900">
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-800">
          <h1 className="flex-1 text-base font-bold text-slate-100">Inbox</h1>
          <span className={cn(
            "rounded-full px-2 py-1 text-[10px] font-semibold",
            hasActiveTelegramAccount ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-800 text-slate-500"
          )}>
            {hasActiveTelegramAccount ? "Telegram connected" : "Telegram not connected"}
          </span>
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsLinkModalOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-700 text-white hover:bg-blue-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar */}
        {searchOpen && (
          <div className="px-3 py-2 border-b border-slate-800">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              className="w-full rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>
        )}

        {/* Platform tabs */}
        <PlatformTabs
          value={platformFilter}
          onChange={setPlatformFilter}
          telegramUnread={telegramUnread}
          instagramUnread={instagramUnread}
        />

        {/* Conversation list */}
        <ConversationList
          conversations={conversations}
          accounts={accounts}
          selectedId={selectedConvId}
          onSelect={handleSelectConversation}
          searchQuery={search}
          onDelete={handleDeleteConversation}
        />
      </div>

      {/* ── Chat panel ── */}
      <div className="flex flex-1 overflow-hidden">
        {selectedConversation ? (
          <ConversationThread
            conversation={selectedConversation}
            workspaceId={workspaceId}
            account={selectedAccount}
            onConversationDeleted={() => setSelectedConvId(null)}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-600">
            Select a conversation to start messaging.
          </div>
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
