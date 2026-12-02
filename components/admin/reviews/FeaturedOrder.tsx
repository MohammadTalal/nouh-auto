"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { MAX_FEATURED, type AdminReviewRow } from "@/lib/reviews";
import { Stars } from "./ReviewParts";

// the reviews on the home page: drag them, or use the arrows, to set the order
export function FeaturedOrder({
  featured,
  save,
}: {
  featured: AdminReviewRow[];
  save: (ids: string[]) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [items, setItems] = useState(featured);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const order = (next: AdminReviewRow[]) => {
    const before = items;
    setItems(next);
    startTransition(async () => {
      const result = await save(next.map((row) => row.id));
      if (!result.ok) {
        setItems(before);
        setError(result.error);
        return;
      }
      setError(null);
      router.refresh();
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((row) => row.id === active.id);
    const to = items.findIndex((row) => row.id === over.id);
    order(arrayMove(items, from, to));
  };

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        None yet. Press &quot;Feature on the home page&quot; on a published
        review. With none picked, the home page shows the 3 newest published
        reviews.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        {items.length} of {MAX_FEATURED}. Drag to change the order.
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={items.map((row) => row.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol
            className="flex flex-col gap-2"
            aria-label="Order on the home page"
          >
            {items.map((row, at) => (
              <FeaturedRow
                key={row.id}
                row={row}
                place={at + 1}
                disabled={pending}
                onUp={at > 0 ? () => order(arrayMove(items, at, at - 1)) : null}
                onDown={
                  at < items.length - 1
                    ? () => order(arrayMove(items, at, at + 1))
                    : null
                }
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function FeaturedRow({
  row,
  place,
  disabled,
  onUp,
  onDown,
}: {
  row: AdminReviewRow;
  place: number;
  disabled: boolean;
  onUp: (() => void) | null;
  onDown: (() => void) | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-lg border bg-background p-2 ${isDragging ? "z-10 opacity-70" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag the review by ${row.author}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
      >
        <GripVertical aria-hidden className="size-5" />
      </button>
      <span className="w-5 text-sm text-muted-foreground tabular-nums">
        {place}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{row.author}</span>
        <Stars rating={row.rating} />
      </div>
      <Button
        type="button"
        variant="outline"
        className="size-11"
        aria-label={`Move the review by ${row.author} up`}
        disabled={disabled || !onUp}
        onClick={() => onUp?.()}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        type="button"
        variant="outline"
        className="size-11"
        aria-label={`Move the review by ${row.author} down`}
        disabled={disabled || !onDown}
        onClick={() => onDown?.()}
      >
        <ArrowDown aria-hidden />
      </Button>
    </li>
  );
}
