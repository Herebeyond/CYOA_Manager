-- CYOA groups
CREATE TABLE IF NOT EXISTS cyoas (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    rating      INTEGER,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Tags (global list)
CREATE TABLE IF NOT EXISTS tags (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE
);

-- Many-to-many: CYOA ↔ Tag
CREATE TABLE IF NOT EXISTS cyoa_tags (
    cyoa_id INTEGER NOT NULL REFERENCES cyoas(id) ON DELETE CASCADE,
    tag_id  INTEGER NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
    PRIMARY KEY (cyoa_id, tag_id)
);

-- CYOA pages (images)
CREATE TABLE IF NOT EXISTS pages (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    cyoa_id  INTEGER NOT NULL REFERENCES cyoas(id) ON DELETE CASCADE,
    filename TEXT    NOT NULL,
    position INTEGER NOT NULL
);

-- Build sheets
CREATE TABLE IF NOT EXISTS builds (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    cyoa_id   INTEGER REFERENCES cyoas(id) ON DELETE SET NULL,
    name      TEXT    NOT NULL DEFAULT 'Build A',
    is_open   INTEGER NOT NULL DEFAULT 1,
    created_at TEXT   NOT NULL DEFAULT (datetime('now'))
);

-- Build sections (user-defined categories)
CREATE TABLE IF NOT EXISTS build_sections (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    build_id INTEGER NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
    name     TEXT    NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
);

-- Build entries (items within sections)
CREATE TABLE IF NOT EXISTS build_entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id  INTEGER NOT NULL REFERENCES build_sections(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    value       TEXT,
    entry_type  TEXT    DEFAULT 'passive',
    description TEXT,
    position    INTEGER NOT NULL DEFAULT 0
);
