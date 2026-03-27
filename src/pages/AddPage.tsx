import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import CreatableSelect from "react-select/creatable";
import ImageDropZone from "../components/ImageDropZone";
import ImageOrderer from "../components/ImageOrderer";
import {
  getAllTags,
  createCyoa,
  getOrCreateTag,
  linkCyoaTags,
  insertPages,
} from "../lib/db";
import { saveImagesToAppData } from "../lib/images";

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

type Step = "details" | "order";

export default function AddPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const [allTags, setAllTags] = useState<TagOption[]>([]);
  const [images, setImages] = useState<ImportedImage[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllTags().then((rows) => {
      setAllTags(rows.map((r) => ({ label: r.name, value: r.name })));
    });
  }, []);

  const handleFilesAdded = (files: ImportedImage[]) => {
    setImages((prev) => [...prev, ...files]);
  };

  const handleValidate = () => {
    if (!name.trim()) return;
    if (images.length === 0) return;
    setStep("order");
  };

  const handleOrderAccepted = async (ordered: ImportedImage[]) => {
    if (saving) return;
    setSaving(true);
    try {
      // 1. Create the CYOA record
      const cyoaId = await createCyoa(name.trim(), rating);

      // 2. Handle tags (create new ones, get IDs, link to CYOA)
      const tagIds: number[] = [];
      for (const tag of selectedTags) {
        const tagId = await getOrCreateTag(tag.value);
        tagIds.push(tagId);
      }
      if (tagIds.length > 0) {
        await linkCyoaTags(cyoaId, tagIds);
      }

      // 3. Save images to filesystem
      const filesToSave = ordered.map((img, i) => ({
        file: img.file,
        position: i + 1,
      }));
      const pages = await saveImagesToAppData(cyoaId, name.trim(), filesToSave);

      // 4. Insert page records in DB
      await insertPages(cyoaId, pages);

      navigate("/");
    } catch (err) {
      console.error("Failed to save CYOA:", err);
      alert("Failed to save CYOA. Check the console for details.");
    } finally {
      setSaving(false);
    }
  };

  if (step === "order") {
    return (
      <ImageOrderer
        images={images}
        groupName={name}
        onAccept={handleOrderAccepted}
        onBack={() => setStep("details")}
        saving={saving}
      />
    );
  }

  return (
    <div style={{ padding: "2rem", maxWidth: "700px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
        <Link to="/" style={{ color: "#6c63ff", textDecoration: "none" }}>← Back</Link>
        <h1>Add New CYOA</h1>
      </div>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. The Dark Night"
          style={{ width: "100%" }}
        />
      </label>

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Rating (optional)</span>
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
        <span style={{ display: "block", marginBottom: "0.3rem" }}>Tags (optional)</span>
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

      <ImageDropZone onFilesAdded={handleFilesAdded} existingCount={images.length} />

      {images.length > 0 && (
        <p style={{ margin: "1rem 0", color: "#888" }}>
          {images.length} image{images.length > 1 ? "s" : ""} selected
        </p>
      )}

      <button onClick={handleValidate} style={{ marginTop: "1rem" }} disabled={saving}>
        Next → Set Page Order
      </button>
    </div>
  );
}
