import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import CreatableSelect from "react-select/creatable";
import ImageOrderer from "../components/ImageOrderer";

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
  const [name, setName] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const [allTags] = useState<TagOption[]>([]); // TODO: load from DB
  const [images, setImages] = useState<ImportedImage[]>([]);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    // TODO: load CYOA data from DB via Tauri command
  }, [id]);

  const handleSave = () => {
    // TODO: save changes via Tauri command
    navigate(`/view/${id}`);
  };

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
      <h1 style={{ marginBottom: "1.5rem" }}>Edit CYOA</h1>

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

      <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
        <button onClick={() => setReordering(true)}>Reorder Pages</button>
        <button onClick={handleSave}>Save Changes</button>
      </div>
    </div>
  );
}
