import { useCallback, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface ImportedImage {
  id: string;
  name: string;
  path: string;
  preview: string;
  file: File;
}

interface Props {
  onFilesAdded: (files: ImportedImage[]) => void;
  existingCount: number;
}

export default function ImageDropZone({ onFilesAdded, existingCount }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const processFiles = useCallback(
    (fileList: FileList) => {
      const newImages: ImportedImage[] = Array.from(fileList).map((file, i) => ({
        id: `${Date.now()}-${existingCount + i}`,
        name: file.name,
        path: URL.createObjectURL(file),
        preview: URL.createObjectURL(file),
        file,
      }));
      onFilesAdded(newImages);
    },
    [onFilesAdded, existingCount]
  );

  const extractImageUrl = (dt: DataTransfer): string | null => {
    const uriList = dt.getData("text/uri-list");
    if (uriList) {
      const first = uriList.split("\n").find((l) => l.trim() && !l.startsWith("#"))?.trim();
      if (first && (first.startsWith("http://") || first.startsWith("https://"))) return first;
    }
    const html = dt.getData("text/html");
    if (html) {
      const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match && (match[1].startsWith("http://") || match[1].startsWith("https://"))) return match[1];
    }
    const text = dt.getData("text/plain")?.trim();
    if (text && (text.startsWith("http://") || text.startsWith("https://"))) return text;
    return null;
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    // Local files dropped from the OS file explorer
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const imageExts = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"];
      const imageFiles = Array.from(e.dataTransfer.files).filter((f) => {
        const ext = f.name.substring(f.name.lastIndexOf(".")).toLowerCase();
        return imageExts.includes(ext);
      });
      if (imageFiles.length > 0) {
        const dt = new DataTransfer();
        imageFiles.forEach((f) => dt.items.add(f));
        processFiles(dt.files);
        return;
      }
    }

    // Web image dragged from a browser — extract the URL and download
    const url = extractImageUrl(e.dataTransfer);
    if (!url) return;

    setDownloading(true);
    try {
      const result = await invoke<{ data: number[]; filename: string }>("download_image_from_url", { url });
      const bytes = new Uint8Array(result.data);
      const blob = new Blob([bytes]);
      const file = new File([blob], result.filename);
      const objectUrl = URL.createObjectURL(blob);
      onFilesAdded([{
        id: `${Date.now()}-${existingCount}`,
        name: result.filename,
        path: objectUrl,
        preview: objectUrl,
        file,
      }]);
    } catch (err) {
      console.error("Failed to download image from URL:", err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
      onDrop={handleDrop}
      style={{
        border: dragging ? "2px dashed #6c63ff" : "2px dashed #6c63ff55",
        background: dragging ? "#6c63ff11" : "transparent",
        borderRadius: "12px",
        padding: "2rem",
        textAlign: "center",
        cursor: downloading ? "wait" : "pointer",
        color: "#888",
        transition: "border-color 0.2s, background 0.2s",
        opacity: downloading ? 0.7 : 1,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          if (e.target.files) processFiles(e.target.files);
        }}
      />
      <p style={{ fontSize: "1.1rem" }}>
        {downloading
          ? "Downloading image from URL…"
          : dragging
            ? "Drop images here!"
            : "Drop images here or click to browse"}
      </p>
      <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
        Supports PNG, JPG, WebP, GIF — local files or images from the web
      </p>
    </div>
  );
}
