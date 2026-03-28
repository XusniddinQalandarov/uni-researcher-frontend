// components/inbox/InboxHeader.tsx
"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LinkedAccount } from "@/lib/inboxApi";

interface InboxHeaderProps {
  accounts: LinkedAccount[];
  selectedAccountId: string | null;
  onAccountChange: (accountId: string | null) => void;
  search: string;
  onSearchChange: (value: string) => void;
  onLinkAccount: () => void;
}

export function InboxHeader({
  accounts,
  selectedAccountId,
  onAccountChange,
  search,
  onSearchChange,
  onLinkAccount,
}: InboxHeaderProps) {
  return (
    <div className="flex items-center gap-3 border-b bg-white px-4 py-3">
      <Select
        value={selectedAccountId ?? "all"}
        onValueChange={(val) => onAccountChange(val === "all" ? null : val)}
      >
        <SelectTrigger className="w-52">
          <SelectValue placeholder="All accounts" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All accounts</SelectItem>
          {accounts.map((acct) => (
            <SelectItem key={acct.id} value={acct.id}>
              {acct.account_name || acct.phone_number}
              {acct.status !== "active" && (
                <span className="ml-1 text-xs text-red-500">({acct.status})</span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="relative flex-1">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
        <Input
          placeholder="Search conversations..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>

      <Button onClick={onLinkAccount} size="sm">
        + Link Account
      </Button>
    </div>
  );
}
