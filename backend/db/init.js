'use strict';

/**
 * TASK-001: Database initialisation module
 *
 * Opens (or creates) the SQLite database file and ensures the `contracts`
 * table exists. Uses CREATE TABLE IF NOT EXISTS so repeated calls are safe.
 *
 * Exports the database connection for use by other modules.
 */

const path = require('path');
const Database = require('better-sqlite3');

const DB_FILE = path.resolve(__dirname, '..', 'data', 'contracts.db');

// Ensure the data directory exists before opening the database file.
const fs = require('fs');
const dataDir = path.dirname(DB_FILE);
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_FILE);

// Enable WAL mode for better concurrent read performance (optional but recommended).
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS contracts (
    id               TEXT NOT NULL PRIMARY KEY,
    filename         TEXT NOT NULL,
    upload_timestamp TEXT NOT NULL,
    status           TEXT NOT NULL,
    file_path        TEXT NOT NULL
  );
`);

module.exports = db;
