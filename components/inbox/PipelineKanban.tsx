// components/inbox/PipelineKanban.tsx
'use client';

import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  useDroppable,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { PipelineCard } from './PipelineCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { ConversationSummary } from '@/lib/inboxApi';
import { CheckSquare, X } from 'lucide-react';

const STAGES = [
  { id: 'inquiry', label: 'Inquiry', color: 'border-gray-200 bg-gray-50' },
  { id: 'profiled', label: 'Profiled', color: 'border-blue-200 bg-blue-50' },
  { id: 'matched', label: 'Matched', color: 'border-purple-200 bg-purple-50' },
  { id: 'applied', label: 'Applied', color: 'border-yellow-200 bg-yellow-50' },
  { id: 'enrolled', label: 'Enrolled', color: 'border-green-200 bg-green-50' },
];

interface PipelineKanbanProps {
  conversations: ConversationSummary[];
  onStageChange: (convId: string, newStage: string) => Promise<void>;
  onCardClick?: (convId: string) => void;
}

function DroppableColumn({
  stage,
  count,
  children,
}: {
  stage: { id: string; label: string; color: string };
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({ id: stage.id });
  return (
    <div className={cn('flex w-64 shrink-0 flex-col rounded-xl border-2 p-3', stage.color)}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-700">{stage.label}</h3>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-neutral-500 shadow-sm">
          {count}
        </span>
      </div>
      <div ref={setNodeRef} className="flex flex-col gap-2 min-h-[100px]">
        {children}
      </div>
    </div>
  );
}

export function PipelineKanban({ conversations, onStageChange, onCardClick }: PipelineKanbanProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkTargetStage, setBulkTargetStage] = useState<string>('');
  const [isBulkMoving, setIsBulkMoving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const byStage = (stageId: string) => conversations.filter((c) => c.stage === stageId);

  const handleBulkTargetStageChange = (value: string | null) => {
    if (value !== null) {
      setBulkTargetStage(value);
    }
  };

  const activeConv = activeId ? conversations.find((c) => String(c.id) === activeId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
    setIsDragging(true);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);
    setIsDragging(false);

    const { active, over } = event;
    if (!over) return;

    const targetStage =
      STAGES.find((s) => s.id === over.id)?.id ??
      conversations.find((c) => String(c.id) === String(over.id))?.stage;

    if (!targetStage) return;

    const activeConvItem = conversations.find((c) => String(c.id) === String(active.id));
    if (!activeConvItem || activeConvItem.stage === targetStage) return;

    await onStageChange(String(active.id), targetStage);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
    setBulkTargetStage('');
  };

  const handleBulkMove = async () => {
    if (!bulkTargetStage || selectedIds.size === 0) return;
    setIsBulkMoving(true);
    for (const id of Array.from(selectedIds)) {
      try {
        await onStageChange(id, bulkTargetStage);
      } catch {
        // continue on individual failure
      }
    }
    setIsBulkMoving(false);
    exitSelectMode();
  };

  return (
    <div className="relative flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <Button
          variant={selectMode ? 'default' : 'outline'}
          size="sm"
          className="h-8 text-xs gap-1.5"
          onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          {selectMode ? 'Cancel Select' : 'Select Cards'}
        </Button>
        {selectMode && selectedIds.size > 0 && (
          <span className="text-xs text-muted-foreground">{selectedIds.size} selected</span>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageCards = byStage(stage.id);
            return (
              <DroppableColumn key={stage.id} stage={stage} count={stageCards.length}>
                <SortableContext
                  items={stageCards.map((c) => String(c.id))}
                  strategy={verticalListSortingStrategy}
                >
                  {stageCards.map((conv) => (
                    <PipelineCard
                      key={conv.id}
                      conversation={conv}
                      selectMode={selectMode}
                      selected={selectedIds.has(String(conv.id))}
                      onToggleSelect={toggleSelect}
                      onClick={() => !isDragging && onCardClick?.(String(conv.id))}
                    />
                  ))}
                </SortableContext>
              </DroppableColumn>
            );
          })}
        </div>

        <DragOverlay>
          {activeConv ? (
            <div className="rotate-2 opacity-90">
              <PipelineCard conversation={activeConv} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Bulk action floating bar */}
      {selectMode && selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-border/60 bg-white px-5 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)] z-50">
          <span className="text-sm font-medium text-foreground">
            {selectedIds.size} card{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <Select value={bulkTargetStage} onValueChange={handleBulkTargetStageChange}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue placeholder="Move to stage…" />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-8 text-xs"
            disabled={!bulkTargetStage || isBulkMoving}
            onClick={handleBulkMove}
          >
            {isBulkMoving ? 'Moving…' : 'Move All'}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={exitSelectMode}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
