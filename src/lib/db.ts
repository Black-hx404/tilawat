import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const path = process.env.DB_PATH ?? 'data/tilawat.db';
mkdirSync(dirname(path), { recursive: true });

export const db = new DatabaseSync(path);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS reciters(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS recitations(
  id INTEGER PRIMARY KEY,
  reciter_id INTEGER NOT NULL REFERENCES reciters(id) ON DELETE CASCADE,
  surah INTEGER NOT NULL CHECK(surah BETWEEN 1 AND 114),
  riwaya TEXT NOT NULL, url TEXT NOT NULL, plays INTEGER NOT NULL DEFAULT 0,
  UNIQUE(reciter_id, surah, riwaya));
CREATE INDEX IF NOT EXISTS idx_rec_surah ON recitations(surah);
CREATE TABLE IF NOT EXISTS admins(
  id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL);
`);

export type Row = Record<string, any>;
export const all = (sql: string, ...p: any[]) => db.prepare(sql).all(...p) as Row[];
export const get = (sql: string, ...p: any[]) => db.prepare(sql).get(...p) as Row | undefined;
export const run = (sql: string, ...p: any[]) => db.prepare(sql).run(...p);
