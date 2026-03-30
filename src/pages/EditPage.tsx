import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import CreatableSelect from "react-select/creatable";
import ImageOrderer from "../components/ImageOrderer";
import ImageDropZone from "../components/ImageDropZone";
import {
  getCyoa,
  getPagesForCyoa,
  getTagsForCyoa,
  getAuthorsForCyoa,
  getAllTags,
  getAllAuthors,
  getOrCreateTag,
  getOrCreateAuthor,
  updateCyoa,
  replaceCyoaTags,
  replaceCyoaAuthors,
  replacePages,
  deleteCyoa,
} from "../lib/db";
import {
  getImageUrl,
  deleteImage,
  deleteCyoaImages,
  saveImagesToAppData,
} from "../lib/images";

interface ImportedImage {
  id: string;
  name: string;
  path: string;
  preview: string;
  file: File;
}

interface TagOption {
  label: string;
  value: string;
}

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const [allTags, setAllTags] = useState<TagOption[]>([]);
  const [selectedAuthors, setSelectedAuthors] = useState<TagOption[]>([]);
  const [allAuthors, setAllAuthors] = useState<TagOption[]>([]);
  const [interactiveUrl, setInteractiveUrl] = useState("");
  const [images, setImages] = useState<ImportedImage[]>([]);
  const [originalFilenames, setOriginalFilenames] = useState<string[]>([]);
  const [reordering, setReordering] = useState(false);

  // Replace image state
  const replaceIndexRef = useRef<number>(-1);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState(0);
  const deleteTimerRef = useRef<number | null>(null);
  const deleteStartRef = useRef<number>(0);
  const deleteAnimRef = useRef<number | null>(null);

  const cyoaId = Number(id);

  useEffect(() => {
    if (!id) return;
    async function load() {
      const [row, pageRows, tagNames, tagRows, authorNames, authorRows] = await Promise.all([
        getCyoa(cyoaId),
        getPagesForCyoa(cyoaId),
        getTagsForCyoa(cyoaId),
        getAllTags(),
        getAuthorsForCyoa(cyoaId),
        getAllAuthors(),
      ]);
      if (!row) {
        navigate("/");
        return;
      }
      setName(row.name);
      setOriginalName(row.name);
      setRating(row.rating);
      setInteractiveUrl(row.interactive_url ?? "");
      setSelectedTags(tagNames.map((t) => ({ label: t, value: t })));
      setAllTags(tagRows.map((t) => ({ label: t.name, value: t.name })));
      setSelectedAuthors(authorNames.map((a) => ({ label: a, value: a })));
      setAllAuthors(authorRows.map((a) => ({ label: a.name, value: a.name })));
      setOriginalFilenames(pageRows.map((p) => p.filename));

      const imgs: ImportedImage[] = await Promise.all(
        pageRows.map(async (p) => {
          const url = await getImageUrl(cyoaId, p.filename);
          return {
            id: String(p.id),
            name: p.filename,
            path: url,
            preview: url,
            file: new File([], p.filename), // placeholder — existing files are already on disk
          };
        })
      );
      setImages(imgs);
      setLoading(false);
    }
    load();
  }, [id]);

  const handleSave = async () => {
    if (saving || !name.trim()) return;
    setSaving(true);
    try {
      // Update name, rating, and interactive URL
      await updateCyoa(cyoaId, name.trim(), rating, interactiveUrl.trim() || null);

      // Update tags
      const tagIds: number[] = [];
      for (const tag of selectedTags) {
        tagIds.push(await getOrCreateTag(tag.value));
      }
      await replaceCyoaTags(cyoaId, tagIds);

      // Update authors
      const authorIds: number[] = [];
      for (const author of selectedAuthors) {
        authorIds.push(await getOrCreateAuthor(author.value));
      }
      await replaceCyoaAuthors(cyoaId, authorIds);

      // Determine which original files were removed (or replaced)
      const currentExistingFilenames = new Set(
        images.filter((img) => img.file.size === 0).map((img) => img.name)
      );
      for (const fn of originalFilenames) {
        if (!currentExistingFilenames.has(fn)) {
          await deleteImage(cyoaId, fn);
        }
      }

      // Save new images (those with real File data, size > 0) and track their saved filenames
      const newImageMap = new Map<number, string>();
      const newEntries = images
        .map((img, i) => ({ img, index: i }))
        .filter(({ img }) => img.file.size > 0);

      if (newEntries.length > 0) {
        const saved = await saveImagesToAppData(
          cyoaId,
          name.trim(),
          newEntries.map(({ img, index }) => ({
            file: img.file,
            position: index + 1,
          }))
        );
        newEntries.forEach(({ index }, i) => {
          newImageMap.set(index, saved[i].filename);
        });
      }

      // Build page records with correct filenames
      const pageRecords = images.map((img, i) => ({
        filename: newImageMap.get(i) ?? img.name,
        position: i + 1,
      }));
      await replacePages(cyoaId, pageRecords);

      navigate(`/view/${id}`);
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStart = useCallback(() => {
    deleteStartRef.current = Date.now();
    const HOLD_DURATION = 1500; // 1.5 seconds

    const tick = () => {
      const elapsed = Date.now() - deleteStartRef.current;
      const progress = Math.min(elapsed / HOLD_DURATION, 1);
      setDeleteProgress(progress);
      if (progress >= 1) {
        // Delete confirmed
        performDelete();
        return;
      }
      deleteAnimRef.current = requestAnimationFrame(tick);
    };
    deleteAnimRef.current = requestAnimationFrame(tick);
  }, [cyoaId]);

  const handleDeleteEnd = useCallback(() => {
    if (deleteAnimRef.current) {
      cancelAnimationFrame(deleteAnimRef.current);
      deleteAnimRef.current = null;
    }
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    setDeleteProgress(0);
  }, []);

  const handleReplace = (index: number) => {
    replaceIndexRef.current = index;
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replaceIndexRef.current < 0) return;
    const idx = replaceIndexRef.current;
    const url = URL.createObjectURL(file);
    setImages((prev) => {
      const copy = [...prev];
      copy[idx] = {
        id: `${Date.now()}-replace`,
        name: file.name,
        path: url,
        preview: url,
        file,
      };
      return copy;
    });
    replaceIndexRef.current = -1;
    e.target.value = "";
  };

  const handleAddFiles = useCallback(
    (newImgs: ImportedImage[]) => {
      setImages((prev) => [...prev, ...newImgs]);
    },
    []
  );

  const performDelete = async () => {
    try {
      await deleteCyoaImages(cyoaId);
      await deleteCyoa(cyoaId);
      navigate("/");
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  if (loading) {
    return <p style={{ padding: "2rem" }}>Loading…</p>;
  }

  if (reordering) {
    return (
      <ImageOrderer
        images={images}
        groupName={name}
        onAccept={(ordered) => {
          setImages(ordered);
          setReordering(false);
        }}
        onBack={() => setReordering(false)}
      />
    );
  }

  return (
    <div style={{ padding: "2rem", maxWidth: "700px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
        <Link to={`/view/${id}`} style={{ color: "#6c63ff", textDecoration: "none" }}>← Back</Link>
        <h1>Edit CYOA</h1>
      </div>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ width: "100%" }}
        />
      </label>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Rating</span>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(rating === star ? null : star)}
              style={{
                background: star <= (rating ?? 0) ? "#ffc107" : "#333",
                color: star <= (rating ?? 0) ? "#000" : "#888",
                padding: "0.3rem 0.6rem",
              }}
            >
              ★
            </button>
          ))}
        </div>
      </label>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Tags</span>
        <CreatableSelect
          isMulti
          options={allTags}
          value={selectedTags}
          onChange={(val) => setSelectedTags(val as TagOption[])}
          placeholder="Search or create tags…"
          styles={{
            control: (base) => ({ ...base, background: "#16213e", borderColor: "#333" }),
            menu: (base) => ({ ...base, background: "#16213e" }),
            option: (base, state) => ({
              ...base,
              background: state.isFocused ? "#6c63ff33" : "transparent",
              color: "#e0e0e0",
            }),
            multiValue: (base) => ({ ...base, background: "#6c63ff33" }),
            multiValueLabel: (base) => ({ ...base, color: "#a29bfe" }),
            input: (base) => ({ ...base, color: "#e0e0e0" }),
          }}
        />
      </label>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Author</span>
        <CreatableSelect
          isMulti
          options={allAuthors}
          value={selectedAuthors}
          onChange={(val) => setSelectedAuthors(val as TagOption[])}
          placeholder="Search or add authors…"
          styles={{
            control: (base) => ({ ...base, background: "#16213e", borderColor: "#333" }),
            menu: (base) => ({ ...base, background: "#16213e" }),
            option: (base, state) => ({
              ...base,
              background: state.isFocused ? "#6c63ff33" : "transparent",
              color: "#e0e0e0",
            }),
            multiValue: (base) => ({ ...base, background: "#6c63ff33" }),
            multiValueLabel: (base) => ({ ...base, color: "#a29bfe" }),
            input: (base) => ({ ...base, color: "#e0e0e0" }),
          }}
        />
      </label>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Interactive Version URL</span>
        <input
          type="url"
          value={interactiveUrl}
          onChange={(e) => setInteractiveUrl(e.target.value)}
          placeholder="https://example.com/interactive-cyoa"
          style={{ width: "100%" }}
        />
      </label>

      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleReplaceFile}
      />

      <h3 style={{ marginTop: "1.5rem", marginBottom: "0.5rem" }}>Pages</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "0.75rem" }}>
        {images.map((img, i) => (
          <div key={img.id} style={{ position: "relative" }}>
            <img
              src={img.preview}
              alt={img.name}
              style={{ width: "100%", borderRadius: "8px" }}
            />
            <span style={{
              position: "absolute",
              top: 4,
              left: 4,
              background: "#000a",
              color: "#fff",
              padding: "0.1rem 0.4rem",
              borderRadius: "4px",
              fontSize: "0.75rem",
            }}>
              {i + 1}
            </span>
            <button
              onClick={() => handleReplace(i)}
              title="Replace image"
              style={{
                position: "absolute",
                top: 4,
                right: 32,
                background: "#2980b9",
                padding: "0.1rem 0.4rem",
                fontSize: "0.75rem",
                borderRadius: "4px",
              }}
            >
              ↻
            </button>
            <button
              onClick={() => setImages(images.filter((_, j) => j !== i))}
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                background: "#e74c3c",
                padding: "0.1rem 0.4rem",
                fontSize: "0.75rem",
                borderRadius: "4px",
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "1rem" }}>
        <ImageDropZone onFilesAdded={handleAddFiles} existingCount={images.length} />
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem", alignItems: "center" }}>
        <button onClick={() => setReordering(true)}>Reorder Pages</button>
        <button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </button>
        <button
          onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
          style={{ background: "#e74c3c", marginLeft: "auto" }}
        >
          Delete CYOA
        </button>
      </div>

      {showDeleteConfirm && (
        <div style={{
          marginTop: "1rem",
          padding: "1rem",
          background: "#2a0a0a",
          border: "1px solid #e74c3c",
          borderRadius: "8px",
        }}>
          <p style={{ marginBottom: "0.75rem", color: "#ff6b6b" }}>
            Are you sure you want to delete "<strong>{originalName}</strong>" and all its images?
            This cannot be undone.
          </p>
          <p style={{ marginBottom: "0.75rem", fontSize: "0.85rem", color: "#888" }}>
            Hold the button below for 1.5 seconds to confirm deletion.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <button
              onMouseDown={handleDeleteStart}
              onMouseUp={handleDeleteEnd}
              onMouseLeave={handleDeleteEnd}
              onTouchStart={handleDeleteStart}
              onTouchEnd={handleDeleteEnd}
              style={{
                background: deleteProgress > 0
                  ? `linear-gradient(90deg, #e74c3c ${deleteProgress * 100}%, #551a1a ${deleteProgress * 100}%)`
                  : "#551a1a",
                color: "#ff6b6b",
                border: "1px solid #e74c3c",
                padding: "0.6em 1.5em",
                cursor: "pointer",
                userSelect: "none",
                minWidth: "180px",
                transition: deleteProgress === 0 ? "background 0.2s" : "none",
              }}
            >
              {deleteProgress > 0
                ? `Deleting… ${Math.round(deleteProgress * 100)}%`
                : "Hold to Delete"}
            </button>
            <button
              onClick={() => { setShowDeleteConfirm(false); setDeleteProgress(0); }}
              style={{ background: "#333" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
