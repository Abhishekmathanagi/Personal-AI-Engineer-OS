"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { EllipsisVertical } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type BoardItem = { id: string; status: string };

type BoardProps<Item extends BoardItem> = {
  label: string;
  /** Column names by status, in order. */
  columns: Record<Item["status"], string>;
  items: Item[];
  itemName: (item: Item) => string;
  renderCard: (item: Item) => React.ReactNode;
  onMove: (item: Item, status: Item["status"]) => Promise<unknown>;
};

/** Cards in columns. Drag a card, or use its menu, which also works with a keyboard. */
export function Board<Item extends BoardItem>({
  label,
  columns,
  items,
  itemName,
  renderCard,
  onMove,
}: BoardProps<Item>) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  // Where a card was dropped, until the server confirms it. The card doesn't jump back.
  const [moved, setMoved] = useState<Record<string, string>>({});
  const sensors = useSensors(
    // A small distance or a short press first, so clicking and scrolling still work.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );
  const statuses = Object.entries(columns) as [Item["status"], string][];
  const statusOf = (item: Item) => moved[item.id] ?? item.status;
  const dragged = items.find(({ id }) => id === draggedId);

  async function move(item: Item, status: Item["status"]) {
    if (status === statusOf(item)) return;
    setMoved((current) => ({ ...current, [item.id]: status }));
    try {
      await onMove(item, status);
    } catch {
      // The query client has already shown the message. The card goes back below.
    } finally {
      setMoved((current) => {
        const rest = { ...current };
        delete rest[item.id];
        return rest;
      });
    }
  }

  function onDragEnd({ over }: DragEndEvent) {
    setDraggedId(null);
    if (dragged && over) void move(dragged, over.id as Item["status"]);
  }

  return (
    <DndContext
      id={label}
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setDraggedId(String(active.id))}
      onDragCancel={() => setDraggedId(null)}
      onDragEnd={onDragEnd}
    >
      <div role="group" aria-label={label} className="flex gap-3 overflow-x-auto pb-2">
        {statuses.map(([status, name]) => {
          const cards = items.filter((item) => statusOf(item) === status);
          return (
            <Column key={status} status={status} name={name} count={cards.length}>
              {cards.map((item) => (
                <Card key={item.id} id={item.id}>
                  <div className="min-w-0 flex-1">{renderCard(item)}</div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move ${itemName(item)}`}
                        className="-mt-0.5 -mr-1 text-muted-foreground"
                      >
                        <EllipsisVertical aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Move to</DropdownMenuLabel>
                      {statuses.map(([target, targetName]) => (
                        <DropdownMenuItem
                          key={target}
                          disabled={target === status}
                          onSelect={() => void move(item, target)}
                        >
                          {targetName}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Card>
              ))}
            </Column>
          );
        })}
      </div>
      <DragOverlay dropAnimation={null}>
        {dragged && (
          <div className="rotate-2 cursor-grabbing rounded-lg border border-primary/50 bg-card p-3 shadow-xl">
            {renderCard(dragged)}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

type ColumnProps = { status: string; name: string; count: number; children: React.ReactNode };

function Column({ status, name, count, children }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={name}
      className={cn(
        "flex min-h-44 w-52 shrink-0 grow flex-col rounded-xl border bg-muted/30 p-2 transition-colors",
        isOver && "border-primary/60 bg-primary/10",
      )}
    >
      <h3 className="flex items-center justify-between px-1.5 pt-1 pb-2.5 text-sm font-medium">
        {name}
        <span className="text-xs font-normal text-muted-foreground tabular-nums">{count}</span>
      </h3>
      <ul className="grid content-start gap-2">{children}</ul>
    </section>
  );
}

function Card({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={cn(
        "flex cursor-grab items-start gap-1 rounded-lg border bg-card p-3 transition-colors hover:border-foreground/20",
        isDragging && "opacity-40",
      )}
    >
      {children}
    </li>
  );
}
