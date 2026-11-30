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
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import type { AdminPhoto } from "@/lib/db/admin-vehicles";
import { resizePhoto } from "@/lib/storage/resize";
import { uploadVehiclePhoto } from "@/lib/storage/upload";
import { MAX_PHOTOS } from "@/lib/validation/constants";
import type { PhotoMeta } from "@/lib/validation/vehicle";

type Props = {
  vehicleId: string;
  dealerId: string;
  photos: AdminPhoto[];
  actions: {
    addPhoto: (vehicleId: string, meta: PhotoMeta) => Promise<ActionResult>;
    reorder: (vehicleId: string, photoIds: string[]) => Promise<ActionResult>;
    removePhoto: (photoId: string) => Promise<ActionResult>;
  };
};

type Upload = {
  key: string;
  file: File;
  progress: number;
  error: string | null;
};

const PARALLEL = 3;
const UNSUPPORTED = "This photo type is not supported. Please use JPEG.";
const FAILED = "Upload failed.";

export function PhotoUploader({ vehicleId, dealerId, photos, actions }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [seen, setSeen] = useState(photos);
  const [items, setItems] = useState(photos);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  // take the server's list whenever it changes
  if (photos !== seen) {
    setSeen(photos);
    setItems(photos);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const patch = (key: string, change: Partial<Upload>) =>
    setUploads((list) =>
      list.map((upload) =>
        upload.key === key ? { ...upload, ...change } : upload,
      ),
    );

  // resize, upload both files, then record the photo
  const run = async ({ key, file }: Pick<Upload, "key" | "file">) => {
    patch(key, { error: null, progress: 5 });
    try {
      const photo = await resizePhoto(file);
      patch(key, { progress: 25 });
      let progress = 25;
      await uploadVehiclePhoto(dealerId, vehicleId, key, photo, () => {
        progress += 30;
        patch(key, { progress });
      });
      const result = await actions.addPhoto(vehicleId, {
        photoId: key,
        ext: photo.ext,
        width: photo.width,
        height: photo.height,
        bytes: photo.full.size + photo.thumb.size,
      });
      if (!result.ok) return patch(key, { error: result.error });
      setUploads((list) => list.filter((upload) => upload.key !== key));
      router.refresh();
    } catch (cause) {
      const unsupported =
        cause instanceof Error && cause.message === "unsupported";
      patch(key, { error: unsupported ? UNSUPPORTED : FAILED });
    }
  };

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = MAX_PHOTOS - items.length - uploads.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    setMessage(
      chosen.length < files.length
        ? `A car can have up to ${MAX_PHOTOS} photos. Some were skipped.`
        : null,
    );

    const queue = chosen.map((file) => ({
      key: crypto.randomUUID(),
      file,
      progress: 0,
      error: null,
    }));
    setUploads((list) => [...list, ...queue]);
    if (input.current) input.current.value = "";

    // three at a time
    const waiting = [...queue];
    const worker = async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) {
        await run(next);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
  };

  const saveOrder = async (next: AdminPhoto[]) => {
    setItems(next);
    const result = await actions.reorder(
      vehicleId,
      next.map((photo) => photo.id),
    );
    setMessage(result.ok ? null : result.error);
    router.refresh();
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((photo) => photo.id === active.id);
    const to = items.findIndex((photo) => photo.id === over.id);
    if (from >= 0 && to >= 0) void saveOrder(arrayMove(items, from, to));
  };

  const remove = async (photo: AdminPhoto) => {
    if (!window.confirm("Delete this photo?")) return;
    setItems((list) => list.filter((item) => item.id !== photo.id));
    const result = await actions.removePhoto(photo.id);
    setMessage(result.ok ? null : result.error);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          className="h-11 px-4"
          disabled={items.length + uploads.length >= MAX_PHOTOS}
          onClick={() => input.current?.click()}
        >
          Add photos
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="sr-only"
          aria-label="Choose photos"
          onChange={(event) => void addFiles(event.target.files)}
        />
        <p className="text-sm text-muted-foreground">
          {items.length} of {MAX_PHOTOS} photos. Drag to reorder. The first
          photo is the cover.
        </p>
      </div>

      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}

      {uploads.length > 0 && (
        <ul className="flex flex-col gap-2">
          {uploads.map((upload) => (
            <li
              key={upload.key}
              className="flex items-center gap-3 rounded-lg border p-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate">
                {upload.file.name}
              </span>
              {upload.error ? (
                <>
                  <span role="alert" className="text-destructive">
                    {upload.error}
                  </span>
                  {upload.error !== UNSUPPORTED && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11"
                      onClick={() => void run(upload)}
                    >
                      Retry
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11"
                    onClick={() =>
                      setUploads((list) =>
                        list.filter((item) => item.key !== upload.key),
                      )
                    }
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <progress
                  value={upload.progress}
                  max={100}
                  aria-label={`Uploading ${upload.file.name}`}
                  className="h-2 w-32"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {items.length === 0 && uploads.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No photos yet. Cars with photos sell faster.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={items.map((photo) => photo.id)}
            strategy={rectSortingStrategy}
          >
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((photo, index) => (
                <PhotoTile
                  key={photo.id}
                  photo={photo}
                  isCover={index === 0}
                  onMakeCover={() => void saveOrder(arrayMove(items, index, 0))}
                  onRemove={() => void remove(photo)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

type TileProps = {
  photo: AdminPhoto;
  isCover: boolean;
  onMakeCover: () => void;
  onRemove: () => void;
};

function PhotoTile({ photo, isCover, onMakeCover, onRemove }: TileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: photo.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col gap-2 rounded-lg border bg-background p-2 ${isDragging ? "z-10 opacity-70" : ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        aria-label={`Move ${photo.alt}`}
        className="relative cursor-grab touch-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- stored sizes are used directly (SPEC 6) */}
        <img
          src={photo.thumbUrl}
          alt={photo.alt}
          width={480}
          height={Math.round((photo.height / photo.width) * 480)}
          loading="lazy"
          draggable={false}
          className="aspect-[4/3] w-full rounded object-cover"
        />
        {isCover && (
          <span className="absolute top-1 left-1 rounded bg-foreground px-2 py-0.5 text-xs text-background">
            Cover
          </span>
        )}
      </div>
      <div className="flex gap-2">
        {!isCover && (
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1 px-2"
            onClick={onMakeCover}
          >
            Make cover
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1 px-2"
          onClick={onRemove}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}
