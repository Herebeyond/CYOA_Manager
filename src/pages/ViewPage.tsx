import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCyoa, getPagesForCyoa, getTagsForCyoa } from "../lib/db";
import { getImageUrl } from "../lib/images";

interface CyoaPage {
  id: number;
  path: string;
  position: number;
}

interface CyoaDetail {
  id: number;
  name: string;
  rating: number | null;
  interactiveUrl: string | null;
  tags: string[];
  pages: CyoaPage[];
}

type NavMode = "smooth" | "snap";

export default function ViewPage() {
  const { id } = useParams<{ id: string }>();
  const [cyoa, setCyoa] = useState<CyoaDetail | null>(null);
  const [zoom, setZoom] = useState(1);
  const [navMode, setNavMode] = useState<NavMode>("smooth");
  const [snapIndex, setSnapIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const pageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    const cyoaId = Number(id);
    async function load() {
      const row = await getCyoa(cyoaId);
      if (!row) return;
      const [pageRows, tags] = await Promise.all([
        getPagesForCyoa(cyoaId),
        getTagsForCyoa(cyoaId),
      ]);
      const pages: CyoaPage[] = await Promise.all(
        pageRows.map(async (p) => ({
          id: p.id,
          path: await getImageUrl(cyoaId, p.filename),
          position: p.position,
        }))
      );
      setCyoa({
        id: row.id,
        name: row.name,
        rating: row.rating,
        interactiveUrl: row.interactive_url ?? null,
        tags,
        pages,
      });
    }
    load();
  }, [id]);

  // Reset snap index when switching modes or loading new data
  useEffect(() => {
    setSnapIndex(0);
  }, [navMode, cyoa?.id]);

  // Keyboard navigation for snap mode
  useEffect(() => {
    if (navMode !== "snap" || !cyoa) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setSnapIndex((i) => Math.min(cyoa.pages.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setSnapIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navMode, cyoa]);

  // Track visible page in smooth scroll mode via scroll position
  useEffect(() => {
    if (navMode !== "smooth" || !cyoa) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      const containerMid = containerTop + container.clientHeight / 2;
      let closest = 0;
      let closestDist = Infinity;
      pageRefs.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const imgMid = rect.top + rect.height / 2;
        const dist = Math.abs(imgMid - containerMid);
        if (dist < closestDist) {
          closestDist = dist;
          closest = i;
        }
      });
      setCurrentPage(closest);
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => container.removeEventListener("scroll", handleScroll);
  }, [navMode, cyoa]);

  // Ctrl + scroll wheel zoom (window-level to intercept before WebView2 native zoom)
  useEffect(() => {
    const handler = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.01 : 0.01;
      setZoom((z) => Math.min(10, Math.max(0.01, z + delta)));
    };
    window.addEventListener("wheel", handler, { passive: false });
    return () => window.removeEventListener("wheel", handler);
  }, []);

  const resetZoom = () => setZoom(1);

  if (!cyoa) {
    return <p style={{ padding: "2rem" }}>Loading…</p>;
  }

  const totalPages = cyoa.pages.length;

  return (
    <div style={{
      height: "100vh",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "#1a1a2e",
        padding: "0.5rem 1rem",
        zIndex: 10,
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link to="/">← Back</Link>
          <h2>{cyoa.name}</h2>
          <Link to={`/edit/${cyoa.id}`}>
            <button style={{ fontSize: "0.85rem", padding: "0.3rem 0.8rem" }}>Edit</button>
          </Link>
          {cyoa.interactiveUrl && (
            <a
              href={cyoa.interactiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: "none" }}
            >
              <button style={{ fontSize: "0.85rem", padding: "0.3rem 0.8rem", background: "#2980b9" }}>
                Interactive ↗
              </button>
            </a>
          )}
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button onClick={() => setZoom((z) => Math.max(0.01, z - 0.25))}>−</button>
          <button onClick={resetZoom}>Reset</button>
          <button onClick={() => setZoom((z) => Math.min(10, z + 0.25))}>+</button>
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
          {navMode === "snap" && (
            <>
              <button
                onClick={() => setSnapIndex((i) => Math.max(0, i - 1))}
                disabled={snapIndex === 0}
                style={{ marginLeft: "0.5rem" }}
              >
                ◀ Prev
              </button>
              <span style={{ fontSize: "0.85rem", color: "#888" }}>
                {snapIndex + 1} / {totalPages}
              </span>
              <button
                onClick={() => setSnapIndex((i) => Math.min(totalPages - 1, i + 1))}
                disabled={snapIndex === totalPages - 1}
              >
                Next ▶
              </button>
            </>
          )}
          {navMode === "smooth" && (
            <span style={{ fontSize: "0.85rem", color: "#888", marginLeft: "0.5rem" }}>
              {currentPage + 1} / {totalPages}
            </span>
          )}
        </div>
      </div>

      <div ref={scrollContainerRef} style={{
        flex: 1,
        overflowY: "auto",
        overflowX: "hidden",
      }}>
        {navMode === "smooth" ? (
          cyoa.pages.map((page, i) => (
            <img
              key={page.id}
              ref={(el) => { pageRefs.current[i] = el; }}
              src={page.path}
              alt={`Page ${page.position}`}
              style={{
                width: `${zoom * 100}%`,
                display: "block",
                margin: "0 auto",
              }}
            />
          ))
        ) : (
          cyoa.pages[snapIndex] && (
            <img
              src={cyoa.pages[snapIndex].path}
              alt={`Page ${cyoa.pages[snapIndex].position}`}
              style={{
                width: `${zoom * 100}%`,
                display: "block",
                margin: "0 auto",
              }}
            />
          )
        )}
      </div>
    </div>
  );
}
