import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";

interface ImportedImage {
  id: string;
  name: string;
  path: string;
  preview: string;
  file: File;
}

interface Props {
  images: ImportedImage[];
  groupName: string;
  onAccept: (ordered: ImportedImage[]) => void;
  onBack: () => void;
  saving?: boolean;
}

function SortableImage({ image, index, onRemove }: { image: ImportedImage; index: number; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: image.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: "relative" as const,
    cursor: "grab",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <img
        src={image.preview}
        alt={image.name}
        style={{ width: "100%", borderRadius: "8px", pointerEvents: "none" }}
      />
      <span
        style={{
          position: "absolute",
          top: 4,
          left: 4,
          background: "#6c63ff",
          color: "#fff",
          padding: "0.15rem 0.5rem",
          borderRadius: "6px",
          fontSize: "0.85rem",
          fontWeight: 600,
        }}
      >
        {index + 1}
      </span>
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        style={{
          position: "absolute",
          top: 4,
          right: 4,
          background: "#e74c3c",
          color: "#fff",
          border: "none",
          padding: "0.1rem 0.4rem",
          borderRadius: "4px",
          fontSize: "0.75rem",
          cursor: "pointer",
        }}
      >
        ✕
      </button>
    </div>
  );
}

export default function ImageOrderer({ images, groupName, onAccept, onBack, saving }: Props) {
  const [ordered, setOrdered] = useState<ImportedImage[]>(images);
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setOrdered((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1 style={{ marginBottom: "0.5rem" }}>Set Page Order</h1>
      <p style={{ color: "#888", marginBottom: "1.5rem" }}>
        Drag and drop to reorder pages for <strong>{groupName}</strong>
      </p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={ordered.map((i) => i.id)} strategy={rectSortingStrategy}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
              gap: "1rem",
            }}
          >
            {ordered.map((image, index) => (
              <SortableImage
                key={image.id}
                image={image}
                index={index}
                onRemove={() => setOrdered((prev) => prev.filter((_, i) => i !== index))}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
        <button onClick={onBack} style={{ background: "#333" }} disabled={saving}>
          ← Back
        </button>
        <button
          onClick={() => onAccept(ordered)}
          disabled={saving}
          style={{ minWidth: "140px", position: "relative" }}
        >
          {saving ? (
            <span className="pulsating-dots">
              <span>.</span><span>.</span><span>.</span>
            </span>
          ) : (
            "Accept Order"
          )}
        </button>
      </div>
    </div>
  );
}
