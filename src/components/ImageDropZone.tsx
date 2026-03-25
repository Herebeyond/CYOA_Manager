import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { readFile } from "@tauri-apps/plugin-fs";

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

  // Tauri native file drop — OS file drops are intercepted by Tauri
  // and don't reach the WebView's HTML drag events.
  useEffect(() => {
    const webview = getCurrentWebviewWindow();
    const unlisten = webview.onDragDropEvent(async (event) => {
      if (event.payload.type === "over") {
        setDragging(true);
      } else if (event.payload.type === "leave") {
        setDragging(false);
      } else if (event.payload.type === "drop") {
        setDragging(false);
        const paths: string[] = event.payload.paths;
        const imageExts = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"];
        const imagePaths = paths.filter((p) => {
          const ext = p.substring(p.lastIndexOf(".")).toLowerCase();
          return imageExts.includes(ext);
        });

        const newImages: ImportedImage[] = [];
        for (let i = 0; i < imagePaths.length; i++) {
          const filePath = imagePaths[i];
          const fileName = filePath.split(/[\\/]/).pop() ?? `image_${i}`;
          const bytes = await readFile(filePath);
          const blob = new Blob([bytes]);
          const file = new File([blob], fileName);
          const url = URL.createObjectURL(blob);
          newImages.push({
            id: `${Date.now()}-${existingCount + i}`,
            name: fileName,
            path: url,
            preview: url,
            file,
          });
        }
        if (newImages.length > 0) {
          onFilesAdded(newImages);
        }
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, [existingCount, onFilesAdded]);

  return (
    <div
      onClick={() => inputRef.current?.click()}
      style={{
        border: dragging ? "2px dashed #6c63ff" : "2px dashed #6c63ff55",
        background: dragging ? "#6c63ff11" : "transparent",
        borderRadius: "12px",
        padding: "2rem",
        textAlign: "center",
        cursor: "pointer",
        color: "#888",
        transition: "border-color 0.2s, background 0.2s",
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
        {dragging ? "Drop images here!" : "Drop images here or click to browse"}
      </p>
      <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
        Supports PNG, JPG, WebP, GIF
      </p>
    </div>
  );
}
