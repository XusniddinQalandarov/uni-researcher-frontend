// components/inbox/PipelineKanban.tsx
"use client";

import React, { useState } from "react";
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
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { PipelineCard } from "./PipelineCard";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/lib/inboxApi";

const STAGES = [
  { id: "inquiry", label: "Inquiry", color: "border-gray-200 bg-gray-50" },
  { id: "profiled", label: "Profiled", color: "border-blue-200 bg-blue-50" },
  { id: "matched", label: "Matched", color: "border-purple-200 bg-purple-50" },
  { id: "applied", label: "Applied", color: "border-yellow-200 bg-yellow-50" },
  { id: "enrolled", label: "Enrolled", color: "border-green-200 bg-green-50" },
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
    <div
      className={cn(
        "flex w-64 shrink-0 flex-col rounded-xl border-2 p-3",
        stage.color
      )}
    >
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const byStage = (stageId: string) =>
    conversations.filter((c) => c.stage === stageId);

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

    const targetStage = STAGES.find((s) => s.id === over.id)?.id
      ?? conversations.find((c) => String(c.id) === String(over.id))?.stage;

    if (!targetStage) return;

    const activeConv = conversations.find((c) => String(c.id) === String(active.id));
    if (!activeConv || activeConv.stage === targetStage) return;

    await onStageChange(String(active.id), targetStage);
  };

  return (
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
  );
}
