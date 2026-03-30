// components/inbox/PipelineCard.tsx
'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import type { ConversationSummary } from '@/lib/inboxApi';

function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return '';
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

interface PipelineCardProps {
  conversation: ConversationSummary;
  onClick?: () => void;
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export function PipelineCard({ conversation, onClick, selectMode, selected, onToggleSelect }: PipelineCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(conversation.id),
    data: { stage: conversation.stage },
    disabled: selectMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = () => {
    if (selectMode) {
      onToggleSelect?.(String(conversation.id));
    } else {
      onClick?.();
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(selectMode ? {} : { ...attributes, ...listeners })}
      onClick={handleClick}
      className={cn(
        'cursor-pointer rounded-lg border bg-white p-3 shadow-sm transition-all hover:shadow-md',
        isDragging && 'opacity-50 shadow-lg',
        !conversation.is_read && 'border-l-2 border-l-blue-500',
        selected && 'ring-2 ring-primary border-primary'
      )}
    >
      <div className="flex items-start gap-2">
        {selectMode && (
          <div className={cn(
            'mt-0.5 h-4 w-4 shrink-0 rounded border-2 transition-colors',
            selected ? 'border-primary bg-primary' : 'border-neutral-300'
          )}>
            {selected && (
              <svg viewBox="0 0 10 8" className="h-full w-full p-0.5 text-white" fill="currentColor">
                <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" />
              </svg>
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-neutral-900 truncate">
            {conversation.student_name || conversation.student_username || 'Unknown'}
          </p>
          {conversation.student_username && (
            <p className="text-xs text-neutral-400">@{conversation.student_username}</p>
          )}
          {conversation.last_message_text && (
            <p className="mt-1.5 text-xs text-neutral-500 line-clamp-2">
              {conversation.last_message_text}
            </p>
          )}
          {conversation.last_message_at && (
            <p className="mt-1 text-xs text-neutral-400">
              {formatRelativeTime(conversation.last_message_at)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
