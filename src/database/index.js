'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { config } = require('../config');
const { runMigrations, LATEST_VERSION } = require('./migrations');

let db = null;

/**
 * Copies the database file before a pending migration runs,
 * so a failed upgrade can never destroy user data.
 */
function backupBeforeMigration() {
  if (!fs.existsSync(config.databasePath)) return;

  const probe = new DatabaseSync(config.databasePath, { readOnly: true });
  const version = Number(probe.prepare('PRAGMA user_version').get().user_version) || 0;
  probe.close();
  if (version >= LATEST_VERSION) return;

  const backupDir = path.join(path.dirname(config.databasePath), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(backupDir, `loayx-v${version}-${stamp}.sqlite`);

  const source = new DatabaseSync(config.databasePath);
  source.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  source.close();
  console.log(`[database] backup written before migration: ${target}`);
}

/**
 * Opens the SQLite database once and reuses the same connection.
 * Uses Node's built-in "node:sqlite" module, so there is nothing
 * native to compile - perfect for developing from a phone.
 */
function getDatabase() {
  if (db) return db;

  fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
  backupBeforeMigration();

  db = new DatabaseSync(config.databasePath);
  db.exec('PRAGMA journal_mode = WAL;');
  // Wait for competing writers instead of throwing "database is locked".
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  runMigrations(db);
  return db;
}

function closeDatabase() {
  if (!db) return;
  db.close();
  db = null;
}

module.exports = { getDatabase, closeDatabase };
