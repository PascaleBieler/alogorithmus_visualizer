import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ALGORITHMS } from './seed.js';

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS algorithms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  time_best TEXT NOT NULL,
  time_average TEXT NOT NULL,
  time_worst TEXT NOT NULL,
  space TEXT NOT NULL,
  stable INTEGER,
  in_place INTEGER,
  year INTEGER,
  description_en TEXT NOT NULL,
  description_de TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS datasets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  distribution TEXT NOT NULL,
  values_json TEXT NOT NULL,
  size INTEGER NOT NULL,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  algorithm_id TEXT NOT NULL REFERENCES algorithms(id),
  engine TEXT NOT NULL,
  input_size INTEGER NOT NULL,
  duration_ms REAL NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
`;

/** Opens (or creates) the SQLite database, applies the schema and seeds the algorithm catalog. */
export function openDatabase(file: string): Db {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  const upsert = db.prepare(`
    INSERT INTO algorithms (id, name, category, time_best, time_average, time_worst, space, stable, in_place, year, description_en, description_de)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, category = excluded.category,
      time_best = excluded.time_best, time_average = excluded.time_average, time_worst = excluded.time_worst,
      space = excluded.space, stable = excluded.stable, in_place = excluded.in_place, year = excluded.year,
      description_en = excluded.description_en, description_de = excluded.description_de`);
  for (const a of ALGORITHMS) {
    upsert.run(
      a.id, a.name, a.category, a.timeBest, a.timeAverage, a.timeWorst, a.space,
      a.stable === null ? null : Number(a.stable),
      a.inPlace === null ? null : Number(a.inPlace),
      a.year, a.descriptionEn, a.descriptionDe,
    );
  }
  return db;
}
