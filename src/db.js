import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const newId = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

export function openDatabase(dataDir) {
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'ma-ry.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('admin','client')), password_hash TEXT,
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS invites (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_plain_for_admin TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT);
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, client_id TEXT REFERENCES users(id),
      sample INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT, name TEXT NOT NULL, type TEXT NOT NULL,
      size INTEGER NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, data TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS gallery (
      id TEXT PRIMARY KEY, album TEXT NOT NULL, project TEXT NOT NULL DEFAULT '', caption TEXT NOT NULL,
      upload_id TEXT NOT NULL REFERENCES uploads(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS scraps (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, message TEXT NOT NULL, giphy_id TEXT NOT NULL DEFAULT '',
      giphy_type TEXT NOT NULL DEFAULT '', status TEXT NOT NULL, ip_hash TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL,
      text TEXT NOT NULL, consent_at TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS music (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, artist TEXT NOT NULL, upload_id TEXT NOT NULL REFERENCES uploads(id),
      position INTEGER NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL, content TEXT NOT NULL, cover_upload_id TEXT REFERENCES uploads(id),
      published INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS themes (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, user_id TEXT, action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '');
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS invites_user ON invites(user_id);
    CREATE INDEX IF NOT EXISTS projects_client ON projects(client_id);
    CREATE INDEX IF NOT EXISTS uploads_owner ON uploads(owner);
    CREATE INDEX IF NOT EXISTS scraps_status ON scraps(status, created_at);
  `);
  return db;
}

export function audit(db, userId, action, detail = '') {
  db.prepare('INSERT INTO audit (at, user_id, action, detail) VALUES (?, ?, ?, ?)').run(now(), userId ?? null, action, String(detail).slice(0, 500));
}
