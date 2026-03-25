import Database from "@tauri-apps/plugin-sql";

let db: Database | null = null;

async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:cyoa.db");
  }
  return db;
}

// --- Tags ---

export interface TagRow {
  id: number;
  name: string;
}

export async function getAllTags(): Promise<TagRow[]> {
  const d = await getDb();
  return d.select<TagRow[]>("SELECT id, name FROM tags ORDER BY name");
}

export async function createTag(name: string): Promise<number> {
  const d = await getDb();
  const result = await d.execute("INSERT INTO tags (name) VALUES (?)", [name]);
  return result.lastInsertId!;
}

export async function getOrCreateTag(name: string): Promise<number> {
  const d = await getDb();
  const existing = await d.select<TagRow[]>(
    "SELECT id FROM tags WHERE name = ?",
    [name]
  );
  if (existing.length > 0) return existing[0].id;
  const result = await d.execute("INSERT INTO tags (name) VALUES (?)", [name]);
  return result.lastInsertId!;
}

// --- CYOAs ---

export interface CyoaRow {
  id: number;
  name: string;
  rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface PageRow {
  id: number;
  cyoa_id: number;
  filename: string;
  position: number;
}

export async function createCyoa(
  name: string,
  rating: number | null
): Promise<number> {
  const d = await getDb();
  const result = await d.execute(
    "INSERT INTO cyoas (name, rating) VALUES (?, ?)",
    [name, rating]
  );
  return result.lastInsertId!;
}

export async function linkCyoaTags(
  cyoaId: number,
  tagIds: number[]
): Promise<void> {
  const d = await getDb();
  for (const tagId of tagIds) {
    await d.execute(
      "INSERT OR IGNORE INTO cyoa_tags (cyoa_id, tag_id) VALUES (?, ?)",
      [cyoaId, tagId]
    );
  }
}

export async function insertPages(
  cyoaId: number,
  pages: { filename: string; position: number }[]
): Promise<void> {
  const d = await getDb();
  for (const page of pages) {
    await d.execute(
      "INSERT INTO pages (cyoa_id, filename, position) VALUES (?, ?, ?)",
      [cyoaId, page.filename, page.position]
    );
  }
}

// --- List page queries ---

export interface CyoaSummaryRow {
  id: number;
  name: string;
  rating: number | null;
  created_at: string;
  updated_at: string;
  first_page: string | null;
}

export async function getAllCyoas(): Promise<CyoaSummaryRow[]> {
  const d = await getDb();
  return d.select<CyoaSummaryRow[]>(`
    SELECT c.id, c.name, c.rating, c.created_at, c.updated_at,
           (SELECT p.filename FROM pages p WHERE p.cyoa_id = c.id ORDER BY p.position LIMIT 1) AS first_page
    FROM cyoas c
    ORDER BY c.updated_at DESC
  `);
}

export async function getTagsForCyoa(cyoaId: number): Promise<string[]> {
  const d = await getDb();
  const rows = await d.select<{ name: string }[]>(
    `SELECT t.name FROM tags t
     JOIN cyoa_tags ct ON ct.tag_id = t.id
     WHERE ct.cyoa_id = ?
     ORDER BY t.name`,
    [cyoaId]
  );
  return rows.map((r) => r.name);
}

export async function getTagsForCyoas(
  cyoaIds: number[]
): Promise<Map<number, string[]>> {
  if (cyoaIds.length === 0) return new Map();
  const d = await getDb();
  const placeholders = cyoaIds.map(() => "?").join(",");
  const rows = await d.select<{ cyoa_id: number; name: string }[]>(
    `SELECT ct.cyoa_id, t.name FROM tags t
     JOIN cyoa_tags ct ON ct.tag_id = t.id
     WHERE ct.cyoa_id IN (${placeholders})
     ORDER BY t.name`,
    cyoaIds
  );
  const map = new Map<number, string[]>();
  for (const row of rows) {
    const list = map.get(row.cyoa_id) ?? [];
    list.push(row.name);
    map.set(row.cyoa_id, list);
  }
  return map;
}
