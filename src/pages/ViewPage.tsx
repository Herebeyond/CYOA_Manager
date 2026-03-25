import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

interface CyoaPage {
  id: number;
  path: string;
  position: number;
}

interface CyoaDetail {
  id: number;
  name: string;
  rating: number | null;
  tags: string[];
  pages: CyoaPage[];
}

type NavMode = "smooth" | "snap";

export default function ViewPage() {
  const { id } = useParams<{ id: string }>();
  const [cyoa, setCyoa] = useState<CyoaDetail | null>(null);
  const [zoom, setZoom] = useState(1);
  const [navMode, setNavMode] = useState<NavMode>("smooth");

  useEffect(() => {
    // TODO: load CYOA detail from DB via Tauri command
    void setCyoa;
  }, [id]);

  const resetZoom = () => setZoom(1);

  if (!cyoa) {
    return <p style={{ padding: "2rem" }}>Loading…</p>;
  }

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "1rem",
        position: "sticky",
        top: 0,
        background: "#1a1a2e",
        padding: "0.5rem 0",
        zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link to="/">← Back</Link>
          <h2>{cyoa.name}</h2>
          <Link to={`/edit/${cyoa.id}`}>
            <button style={{ fontSize: "0.85rem", padding: "0.3rem 0.8rem" }}>Edit</button>
          </Link>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}>−</button>
          <button onClick={resetZoom}>Reset</button>
          <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>+</button>
          <span style={{ fontSize: "0.85rem", color: "#888", minWidth: "3rem", textAlign: "center" }}>
            {Math.round(zoom * 100)}%
          </span>
          <select
            value={navMode}
            onChange={(e) => setNavMode(e.target.value as NavMode)}
            style={{ marginLeft: "1rem" }}
          >
            <option value="smooth">Smooth Scroll</option>
            <option value="snap">Snap Pages</option>
          </select>
        </div>
      </div>

      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: navMode === "smooth" ? "1rem" : 0,
        scrollSnapType: navMode === "snap" ? "y mandatory" : undefined,
        overflowY: "auto",
        height: navMode === "snap" ? "calc(100vh - 80px)" : undefined,
      }}>
        {cyoa.pages.map((page) => (
          <div
            key={page.id}
            style={{
              scrollSnapAlign: navMode === "snap" ? "start" : undefined,
              minHeight: navMode === "snap" ? "calc(100vh - 80px)" : undefined,
              display: "flex",
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            <img
              src={page.path}
              alt={`Page ${page.position}`}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                maxWidth: "100%",
                transition: "transform 0.2s",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
