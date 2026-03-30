// hooks/useUnreadCount.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { listConversations } from '@/lib/inboxApi';

export function useUnreadCount(): number {
  const workspace = useAuthStore((state) => state.workspace);
  const workspaceId = workspace?.id;

  const { data = [] } = useQuery({
    queryKey: ['inbox-conversations', workspaceId, null],
    queryFn: () => listConversations(workspaceId!, {}),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  return data.filter((c) => !c.is_read).length;
}
