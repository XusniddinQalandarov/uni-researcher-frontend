// app/[locale]/dashboard/inbox/settings/page.tsx
"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Phone, Trash2 } from "lucide-react";
import { listAccounts, deleteAccount } from "@/lib/inboxApi";
import { LinkAccountModal } from "@/components/inbox/LinkAccountModal";
import type { LinkedAccount } from "@/lib/inboxApi";
import { toast } from "sonner";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  expired: "bg-yellow-100 text-yellow-700",
  banned: "bg-red-100 text-red-700",
};

export default function InboxSettingsPage() {
  const workspace = useAuthStore((state) => state.workspace);
  const workspaceId = workspace?.id;
  const queryClient = useQueryClient();
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  const { data: accounts = [], isLoading } = useQuery<LinkedAccount[]>({
    queryKey: ["inbox-accounts", workspaceId],
    queryFn: () => listAccounts(workspaceId!),
    enabled: !!workspaceId,
  });

  const handleDelete = async (accountId: string, accountName: string | null) => {
    if (!confirm(`Disconnect ${accountName || "this account"}? Conversations will be preserved.`)) return;
    try {
      await deleteAccount(workspaceId!, accountId);
      queryClient.invalidateQueries({ queryKey: ["inbox-accounts", workspaceId] });
      toast.success("Account disconnected");
    } catch {
      toast.error("Failed to disconnect account");
    }
  };

  if (!workspaceId) return null;

  return (
    <div className="max-w-2xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Linked Social Accounts</h1>
          <p className="text-sm text-neutral-500">
            Link Telegram and Instagram accounts for your unified inbox workflow.
          </p>
        </div>
        <Button onClick={() => setIsLinkModalOpen(true)}>
          <Phone className="mr-2 h-4 w-4" />
          Link Social Account
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-neutral-400">Loading accounts...</p>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-neutral-400">
            No linked accounts yet. Click Link Social Account to connect Telegram.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="font-medium">{account.account_name || account.phone_number}</p>
                  <p className="text-sm text-neutral-500">{account.platform === 'instagram' ? account.phone_number.replace(/^ig:/, 'instagram:') : account.phone_number}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="capitalize">
                    {account.platform}
                  </Badge>
                  <Badge className={STATUS_COLORS[account.status] ?? ""}>
                    {account.status}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(account.id, account.account_name)}
                    className="text-red-500 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
