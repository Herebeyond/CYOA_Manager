import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllCyoas, getTagsForCyoas, getAuthorsForCyoas } from "../lib/db";
import { getImageUrl } from "../lib/images";

interface CyoaSummary {
  id: number;
  name: string;
  thumbnail: string;
  rating: number | null;
  hasInteractive: boolean;
  tags: string[];
  authors: string[];
  pageCount: number;
  createdAt: string;
  updatedAt: string;
}

type SortKey = "name" | "rating" | "createdAt" | "updatedAt";

export default function ListPage() {
  const [cyoas, setCyoas] = useState<CyoaSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    loadCyoas();
  }, []);

  async function loadCyoas() {
    try {
      const rows = await getAllCyoas();
      const ids = rows.map((r) => r.id);
      const tagsMap = await getTagsForCyoas(ids);
      const authorsMap = await getAuthorsForCyoas(ids);

      const summaries: CyoaSummary[] = await Promise.all(
        rows.map(async (row) => {
          let thumbnail = "";
          if (row.first_page) {
            try {
              thumbnail = await getImageUrl(row.id, row.first_page);
            } catch {
              /* image may be missing */
            }
          }
          return {
            id: row.id,
            name: row.name,
            thumbnail,
            rating: row.rating,
            hasInteractive: !!row.interactive_url,
            tags: tagsMap.get(row.id) ?? [],
            authors: authorsMap.get(row.id) ?? [],
            pageCount: row.page_count,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
        })
      );

      setCyoas(summaries);
    } catch (err) {
      console.error("Failed to load CYOAs:", err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = cyoas.filter((c) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q)) ||
      c.authors.some((a) => a.toLowerCase().includes(q))
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case "name":
        cmp = a.name.localeCompare(b.name);
        break;
      case "rating":
        cmp = (a.rating ?? 0) - (b.rating ?? 0);
        break;
      case "createdAt":
        cmp = a.createdAt.localeCompare(b.createdAt);
        break;
      case "updatedAt":
        cmp = a.updatedAt.localeCompare(b.updatedAt);
        break;
    }
    return sortAsc ? cmp : -cmp;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === "name"); // name defaults A→Z, others default newest-first
    }
  };

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1>My CYOAs</h1>
        <Link to="/add">
          <button>+ Add CYOA</button>
        </Link>
      </div>

      <input
        type="text"
        placeholder="Search by name or tag…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: "100%", marginBottom: "0.75rem" }}
      />

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <span style={{ color: "#888", alignSelf: "center", fontSize: "0.85rem" }}>Sort:</span>
        {([
          ["name", "A–Z"],
          ["rating", "Rating"],
          ["createdAt", "Created"],
          ["updatedAt", "Updated"],
        ] as [SortKey, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => handleSort(key)}
            style={{
              padding: "0.3rem 0.7rem",
              fontSize: "0.8rem",
              background: sortKey === key ? "#6c63ff" : "#16213e",
              color: sortKey === key ? "#fff" : "#aaa",
              border: sortKey === key ? "1px solid #6c63ff" : "1px solid #333",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            {label} {sortKey === key ? (sortAsc ? "▲" : "▼") : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: "#888" }}>Loading…</p>
      ) : sorted.length === 0 ? (
        <p style={{ color: "#888" }}>No CYOAs found. Add your first one!</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "1.5rem" }}>
          {sorted.map((cyoa) => (
            <Link to={`/view/${cyoa.id}`} key={cyoa.id} style={{ textDecoration: "none" }}>
              <div style={{
                background: "#16213e",
                borderRadius: "12px",
                overflow: "hidden",
                transition: "transform 0.2s",
              }}>
                {cyoa.thumbnail ? (
                  <img
                    src={cyoa.thumbnail}
                    alt={cyoa.name}
                    style={{ width: "100%", height: "180px", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ width: "100%", height: "180px", background: "#1a1a2e", display: "flex", alignItems: "center", justifyContent: "center", color: "#555" }}>
                    No image
                  </div>
                )}
                <div style={{ padding: "1rem" }}>
                  <h3 style={{ color: "#e0e0e0" }}>{cyoa.name}</h3>
                  <p style={{ fontSize: "0.75rem", color: "#888" }}>
                    Created {cyoa.createdAt} · Updated {cyoa.updatedAt}
                  </p>
                  <p style={{ fontSize: "0.75rem", color: "#aaa" }}>
                    {cyoa.pageCount} page{cyoa.pageCount !== 1 ? "s" : ""}
                  </p>
                  {cyoa.rating != null && (
                    <p style={{ color: "#ffc107" }}>{"★".repeat(cyoa.rating)}</p>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginTop: "0.5rem" }}>
                    {cyoa.hasInteractive && (
                      <span style={{
                        background: "#2980b933",
                        color: "#5dade2",
                        padding: "0.15rem 0.5rem",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                      }}>
                        Interactive ↗
                      </span>
                    )}
                    {cyoa.tags.map((tag) => (
                      <span key={tag} style={{
                        background: "#6c63ff33",
                        color: "#a29bfe",
                        padding: "0.15rem 0.5rem",
                        borderRadius: "999px",
                        fontSize: "0.75rem",
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  {cyoa.authors.length > 0 && (
                    <p style={{ fontSize: "0.75rem", color: "#888", marginTop: "0.4rem" }}>
                      by {cyoa.authors.join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
