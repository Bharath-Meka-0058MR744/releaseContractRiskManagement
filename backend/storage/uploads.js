'use strict';

/**
 * TASK-002: uploads/ directory creation and file-naming convention
 *
 * - Ensures the uploads/ directory exists on server start (idempotent).
 * - Provides storedFilename(id, extension) — derives the stored filename
 *   from the contract's UUID and validated file extension, e.g. "<uuid>.pdf".
 *
 * Design notes (architecture.md §4.8; design.md §2.1; tasks.md TASK-002):
 *   • The original filename is never used verbatim to avoid duplicate-name
 *     collisions and filesystem-unsafe characters.
 *   • Files are written once and never read back for MVP.
 */

const path = require('path');
const fs = require('fs');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

/**
 * Create the uploads/ directory if it does not already exist.
 * Called once during server start.
 */
function ensureUploadsDir() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Derive the stored filename from a contract ID and a validated file extension.
 *
 * @param {string} id        - UUID v4 assigned to the contract record.
 * @param {string} extension - Lowercase file extension without the dot ('pdf' or 'docx').
 * @returns {string}         - Full resolved path: <UPLOADS_DIR>/<id>.<extension>
 */
function storedFilePath(id, extension) {
  return path.join(UPLOADS_DIR, `${id}.${extension}`);
}

module.exports = { ensureUploadsDir, storedFilePath, UPLOADS_DIR };
