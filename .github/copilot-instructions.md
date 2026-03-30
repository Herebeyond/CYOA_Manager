# CYOA Image Manager

A self-hosted app to store, organize, and browse community-made CYOA (Choose Your Own Adventure) image sets — replacing dozens of open browser tabs with a lightweight, searchable collection.

## Purpose

Replace keeping many browser tabs open for CYOA images by providing a local app that stores them as organized image groups, viewable without a browser.

## VERY IMPORTANT!!!

No matter what you do, **do not** do anything that could cause the loss of existing data (images or database records). Always back up the `cyoa.db` file and the `images/` directory before making changes to the codebase, especially when modifying anything related to file handling, database schema, or Tauri commands. Data integrity is paramount. If you need to make changes that could affect data, implement a backup-and-restore mechanism first.

## Tech Stack

- [x] **Framework**: [Tauri v2](https://v2.tauri.app/) — lightweight desktop app using the system WebView2 (no bundled Chromium). Builds to a small `.exe`.
- [x] **Frontend**: React 18 + TypeScript, bundled with Vite.
- [x] **Backend / Native layer**: Rust (via Tauri). Handles file I/O, image management, and SQLite access.
- [x] **Database**: SQLite via `@tauri-apps/plugin-sql` — stores CYOA metadata, tags, ratings, build sheets.
- **Key libraries**:
  - [x] `@dnd-kit/core` + `@dnd-kit/sortable` — drag-and-drop for image reordering.
  - [x] `react-select` (Creatable) — tag input with search, filter, and create-new-tag UX.
  - [x] `react-router-dom` — client-side page routing (List, Add, View, Edit).
- [x] **Image storage**: Images are stored on the local filesystem under a dedicated data directory, referenced by path in the database.

## Features

### Add a New CYOA

1. [x] **Name the group** — the user provides a name for the new CYOA (e.g. "The Dark Night").
2. **Import images** — two methods must both be available:
   - [ ] Browse the local filesystem to select files (Tauri dialog not yet wired).
   - [x] Drag and drop files onto the app.
3. [x] **Rating (optional)** — the user may assign a rating to the CYOA.
4. **Tags (optional)** — the user may assign tags:
   - [x] A dropdown lists all existing tags in the system.
   - [x] Typing in the tag field filters the dropdown in real time (search-engine style).
   - [x] The user can select existing tags or type a brand-new tag.
   - [x] New tags are persisted to the global tag list once the CYOA is created.
5. **Order the pages** — clicking the validation/create button opens an ordering step:
   - [x] All imported images are shown as thumbnails.
   - [x] The user reorders them via drag and drop.
   - [x] Accepting the order renames every image to `<group_name_snake_case>_<position>` (e.g. `the_dark_night_1`, `the_dark_night_2`, …).
     - [ ] If some images are added or deleted later, the naming should stay consistent with the new order (e.g. if the second image is deleted, the remaining images are renamed to `the_dark_night_1`, `the_dark_night_2`, …) to ensure the order is always clear from the filename.
6. [x] **Save** — the CYOA and its images are stored via Tauri backend commands.

### List Page

- [x] Displays all saved CYOAs loaded from DB.
- Each entry shows:
  - [x] The first page as a thumbnail preview.
  - [x] The CYOA name.
  - [x] Creation date and last-update date (displayed small).
  - [x] Tags.
  - [x] Rating.
- [x] **Search** — filter by name or by tags (logic implemented, works once data is loaded).

### View a CYOA

- [x] Clicking a CYOA in the list opens the viewer (data loaded from DB).
- [x] Pages are displayed **vertically stacked** (not side by side) — the user scrolls down to see subsequent pages.
- [x] **Zoom** — the user can zoom in/out on pages, with a reset button to return to default zoom.
- [x] **Navigation mode toggle** — the user can choose between:
  - [x] Smooth scroll between pages.
  - [x] Instant jump from one page to the next (no scroll, snap navigation).

### Edit a CYOA

- [x] Change tags (add/remove) — wired to DB.
- [x] Change rating — wired to DB.
- [x] Replace individual images (e.g. higher-quality version found elsewhere).
- [x] Remove specific images (deletes from DB and filesystem on save).
- [x] Add new images (inserted into the ordering).
- [x] Reorder existing images (drag-and-drop via ImageOrderer).
- [x] **Delete a CYOA** — confirmation dialog with a 1.5-second long-click to confirm. Deletes all images and DB records.

### Character / Build Notes

Each CYOA can have an associated **build sheet** where the user takes notes as if doing a character creation while reading through the CYOA pages. The structure is entirely user-defined — the user decides what sections and fields exist.

#### User-Defined Sections

- [ ] The user creates **sections** freely (e.g. "Stats", "Skills", "Magic", "Perks", "Companions", "Items", …).
- [ ] Each section contains **entries** that the user adds and names.

#### Entry Properties

Each entry can have the following user-defined properties:

- [ ] **Name** — the entry label (e.g. "Fireball", "Strength", "Night Vision").
- [ ] **Power level / Value** — a free-form field (number, text, or rank) representing the entry's strength or tier.
- [ ] **Type** — the user assigns a type from a flexible set, including but not limited to:
  - **Active** — something the character consciously activates.
  - **Passive** — always in effect.
  - **Toggle** — can be switched on/off.
  - Custom types the user defines.
- [ ] **Description / Notes** — free-text area for the user to write details, conditions, or reminders about the entry.

#### Usage

- [ ] The build sheet is accessible from the CYOA viewer so the user can fill it in while reading pages.
- [ ] Each CYOA stores its own independent build sheet.
- [ ] Multiple builds per CYOA may be supported (e.g. "Build A", "Build B") to let the user try different combinations.
- [ ] Build sheets are saved and persist with the CYOA data.

#### Persistence & Cross-CYOA Builds

- [ ] A build sheet remains open and editable until the user explicitly closes/finalizes it.
- [ ] While open, navigating between different CYOAs does **not** reset or change the active build sheet — the user can browse multiple CYOAs and combine choices from several of them into a single build.
- [ ] Only when the user deliberately closes a build is it considered finalized.

#### Layout (TBD)

- [ ] The build sheet panel may appear as a **side panel** docked to the main app or as a **separate window** — not yet decided.

## Infrastructure

- [x] SQLite schema defined (all tables: cyoas, tags, cyoa_tags, pages, builds, build_sections, build_entries).
- [x] Tauri backend commands (Rust) — image file operations (save, delete, get path) implemented.
- [x] Tauri plugins registered (fs, dialog, sql) with migrations.
- [x] App compiles and launches.

### Running & Building

- **Dev mode**: `npm run tauri dev` — hot-reloads frontend, rebuilds Rust on change.
- **Build release**: `npm run tauri build` — produces all three outputs in one go:
  - **Portable exe** (current choice): `cyoa-image-manager.exe` at project root (copied from `src-tauri\target\release\cyoa-image-manager.exe`). Just double-click, no install needed.
  - **NSIS installer**: `src-tauri\target\release\bundle\nsis\CYOA Image Manager_0.1.0_x64-setup.exe` — traditional installer wizard, creates Start Menu shortcut + uninstaller.
  - **MSI installer**: `src-tauri\target\release\bundle\msi\CYOA Image Manager_0.1.0_x64_en-US.msi` — enterprise-style installer, same result as NSIS but for managed IT deployments.
- After code changes, run `npm run tauri build` again and re-copy the exe to the project root.

---

## Developer Reference

### Project Structure

```
cyoa/
├── .github/
│   └── copilot-instructions.md    # This file — project spec & dev reference
├── index.html                      # Vite entry HTML, mounts React at #root
├── package.json                    # npm deps & scripts (dev, build, tauri)
├── tsconfig.json                   # TypeScript config (strict mode, React JSX)
├── tsconfig.node.json              # TS config for vite.config.ts only
├── vite.config.ts                  # Dev server on port 1420, ignores src-tauri/
├── src/
│   ├── main.tsx                    # React entry — BrowserRouter + ReactDOM.render
│   ├── App.tsx                     # Route definitions (/, /add, /view/:id, /edit/:id)
│   ├── styles/
│   │   └── index.css               # Global styles, dark theme, base elements
│   ├── pages/
│   │   ├── ListPage.tsx            # Grid of all CYOAs with search bar
│   │   ├── AddPage.tsx             # Two-step: details form → ImageOrderer
│   │   ├── ViewPage.tsx            # Image viewer with zoom & scroll mode
│   │   └── EditPage.tsx            # Edit form + image management
│   ├── lib/
│   │   ├── db.ts                   # Database utilities (SQL queries via plugin-sql)
│   │   └── images.ts               # Image file operations (save, delete, URL conversion)
│   └── components/
│       ├── ImageDropZone.tsx        # Drag-and-drop + click-to-browse file input
│       └── ImageOrderer.tsx         # Drag-to-reorder thumbnails (dnd-kit)
├── src-tauri/
│   ├── tauri.conf.json             # App window (1200×800), SQL plugin preload, bundle config
│   ├── Cargo.toml                  # Rust deps: tauri, tauri-plugin-{dialog,fs,sql}
│   ├── build.rs                    # Tauri build script (do not edit)
│   ├── capabilities/
│   │   └── default.json            # Permission ACL for plugins (fs, dialog, sql)
│   ├── icons/                      # App icons (.ico, .png) for the .exe
│   ├── migrations/
│   │   └── 001_init.sql            # SQLite schema — all 7 tables
│   └── src/
│       ├── main.rs                 # Calls lib::run()
│       └── lib.rs                  # Plugin registration, Tauri commands go here
└── node_modules/                   # (gitignored)
```

### Database Schema

All tables are in `src-tauri/migrations/001_init.sql`. The SQL plugin auto-loads `sqlite:cyoa.db` on startup (configured in `tauri.conf.json` → `plugins.sql.preload`).

```
cyoas
├── id          INTEGER PK AUTOINCREMENT
├── name        TEXT NOT NULL
├── rating      INTEGER (nullable, 1–5)
├── created_at  TEXT DEFAULT datetime('now')
└── updated_at  TEXT DEFAULT datetime('now')

tags
├── id   INTEGER PK AUTOINCREMENT
└── name TEXT NOT NULL UNIQUE

cyoa_tags  (many-to-many join)
├── cyoa_id  → cyoas(id) ON DELETE CASCADE
└── tag_id   → tags(id)  ON DELETE CASCADE

pages
├── id        INTEGER PK AUTOINCREMENT
├── cyoa_id   → cyoas(id) ON DELETE CASCADE
├── filename  TEXT NOT NULL
└── position  INTEGER NOT NULL

builds
├── id          INTEGER PK AUTOINCREMENT
├── cyoa_id     → cyoas(id) ON DELETE SET NULL (nullable — cross-CYOA builds)
├── name        TEXT DEFAULT 'Build A'
├── is_open     INTEGER DEFAULT 1 (1 = active, 0 = finalized)
└── created_at  TEXT DEFAULT datetime('now')

build_sections
├── id        INTEGER PK AUTOINCREMENT
├── build_id  → builds(id) ON DELETE CASCADE
├── name      TEXT NOT NULL
└── position  INTEGER DEFAULT 0

build_entries
├── id          INTEGER PK AUTOINCREMENT
├── section_id  → build_sections(id) ON DELETE CASCADE
├── name        TEXT NOT NULL
├── value       TEXT (free-form: number, text, rank)
├── entry_type  TEXT DEFAULT 'passive' (active, passive, toggle, custom)
├── description TEXT
└── position    INTEGER DEFAULT 0
```

**Cascade rules:** Deleting a CYOA cascades to its pages, tags links, and build sections/entries. Deleting a build cascades to its sections and entries. Build `cyoa_id` is SET NULL on CYOA deletion (build survives as an orphan).

### Routing

Routes are defined in `src/App.tsx`. Every `<Link>` and `navigate()` call across all pages must match these paths.

| Path | Page | URL params |
|------|------|------------|
| `/` | ListPage | — |
| `/add` | AddPage | — |
| `/view/:id` | ViewPage | `id` = cyoa ID (string from URL, integer in DB) |
| `/edit/:id` | EditPage | `id` = cyoa ID (string from URL, integer in DB) |

**Where routes are referenced:**
- `src/App.tsx` — route definitions
- `src/pages/ListPage.tsx` — Link to `/add`, Link to `/view/:id`
- `src/pages/ViewPage.tsx` — Link to `/`, Link to `/edit/:id`
- `src/pages/EditPage.tsx` — `navigate(/view/:id)` on save
- `src/pages/AddPage.tsx` — `navigate(/)` on save

### Shared Types (Duplicated — needs cleanup)

The `ImportedImage` interface is copy-pasted in **4 files**. The `TagOption` interface is in **2 files**. When modifying these, update all locations:

| Type | Files |
|------|-------|
| `ImportedImage { id, name, path, preview }` | `AddPage.tsx`, `EditPage.tsx`, `ImageDropZone.tsx`, `ImageOrderer.tsx` |
| `TagOption { label, value }` | `AddPage.tsx`, `EditPage.tsx` |
| `CyoaSummary { id, name, thumbnail, rating, tags, createdAt, updatedAt }` | `ListPage.tsx` only |
| `CyoaDetail { id, name, rating, tags, pages }` | `ViewPage.tsx` only |
| `CyoaPage { id, path, position }` | `ViewPage.tsx` only |

### Component Hierarchy

```
App.tsx
├── ListPage ─────────────────── standalone (no child components)
├── AddPage
│   ├── ImageDropZone            props: onFilesAdded, existingCount
│   └── ImageOrderer             props: images, groupName, onAccept, onBack
├── ViewPage ─────────────────── standalone
└── EditPage
    └── ImageOrderer             props: images, groupName, onAccept, onBack
```

### Config Files — What They Control

| File | What to change here |
|------|-------------------|
| `package.json` | Add/remove npm dependencies, change project name/version, modify scripts |
| `vite.config.ts` | Dev server port (1420), add Vite plugins, change build output |
| `tsconfig.json` | TypeScript strictness, path aliases, compiler target |
| `src-tauri/tauri.conf.json` | Window size/title, bundle settings, plugin config, dev URL |
| `src-tauri/Cargo.toml` | Add Rust crates, change Tauri plugin features |
| `src-tauri/capabilities/default.json` | **Security permissions** — which Tauri APIs the frontend can call |

### Critical Coupling Points

Changes that **must** be synchronized across multiple files:

1. **Route paths** — If you rename a route in `App.tsx`, update all `<Link to="...">` and `navigate("...")` calls in every page (see Routing table above).

2. **ImportedImage fields** — Duplicated in 4 files. Change one → change all. Should eventually be extracted to `src/types/index.ts`.

3. **Database columns ↔ Frontend fields** — When the backend is wired up, the SQL column names (`created_at`, `updated_at`, `entry_type`) must map correctly to the frontend interfaces (`createdAt`, `updatedAt`). Decide on a convention (snake_case in SQL, camelCase in TS) and build mappers.

4. **Tauri command names** — When adding Rust commands in `lib.rs`, the `#[tauri::command]` function name must exactly match the `invoke("command_name")` string in the frontend JS.

5. **Plugin permissions** — If you add a new Tauri plugin or use new plugin APIs, you must add the corresponding permission to `src-tauri/capabilities/default.json` or the call will be blocked at runtime.

6. **SQL plugin preload** — The database filename `sqlite:cyoa.db` is in `tauri.conf.json` → `plugins.sql.preload`. The same connection string must be used in frontend `Database.load()` calls.

7. **Image filename format** — The naming pattern `<snake_case_name>_<position>` (e.g. `the_dark_night_1`) will be referenced in: the rename logic (Rust), the DB `pages.filename` column, and the frontend image `src` construction. Change the pattern → update all three.

8. **CSS colors** — Currently hardcoded as inline styles in ~20 places across pages/components. The dark theme colors (`#1a1a2e`, `#16213e`, `#6c63ff`, `#e0e0e0`) are in both `index.css` and scattered in JSX. Changing the theme means editing every file.

### Where Data Lives

| Data | Storage | Location |
|------|---------|----------|
| CYOA metadata (name, rating, dates) | SQLite | `cyoas` table |
| Tags | SQLite | `tags` + `cyoa_tags` tables |
| Page order & filenames | SQLite | `pages` table |
| Build sheets | SQLite | `builds` + `build_sections` + `build_entries` tables |
| CYOA images (actual files) | Filesystem | `<app_data>/images/<cyoa_id>/` — each CYOA gets its own subdirectory |
| App settings | Not yet planned | — |
| Database file | Filesystem | Auto-created as `cyoa.db` by Tauri SQL plugin in the app data dir |

### What's Not Wired Yet (All TODOs)

| File | Line area | What's missing |
|------|-----------|---------------|
| — | — | All edit features wired |
