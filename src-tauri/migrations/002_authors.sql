-- Authors (global list, like tags)
CREATE TABLE IF NOT EXISTS authors (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE
);

-- Many-to-many: CYOA ↔ Author
CREATE TABLE IF NOT EXISTS cyoa_authors (
    cyoa_id   INTEGER NOT NULL REFERENCES cyoas(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
    PRIMARY KEY (cyoa_id, author_id)
);
