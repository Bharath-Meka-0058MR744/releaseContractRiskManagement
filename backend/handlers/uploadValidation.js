'use strict';

/**
 * Pure validation helpers extracted from the Upload Handler (uploadHandler.js).
 *
 * Keeping side-effect-free validation in its own module makes it directly
 * unit-testable without requiring a database, a filesystem, or HTTP plumbing.
 *
 * Production callers (uploadHandler.js) import and delegate to these helpers
 * so no validation behaviour changes.
 *
 * Spec source: feature-spec.md §6 — FR-1 / NFR-3
 * Task source:  tasks.md TASK-004 Step 1 and Step 2
 */

/** Maximum accepted file size in bytes: 10 MiB (design.md §2.3). */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10,485,760 bytes

/** Accepted MIME types (design.md §2.3 — File type). */
const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/**
 * Validate the MIME type of an uploaded file.
 *
 * Type check runs before size check (tasks.md TASK-004 Step 1 precedes Step 2).
 *
 * @param {string} mimetype - MIME type reported by the multipart parser.
 * @returns {{ ok: true } | { ok: false; status: number; error: string }}
 */
function validateMimeType(mimetype) {
  if (!ACCEPTED_MIME_TYPES.has(mimetype)) {
    return {
      ok: false,
      status: 415,
      error: `Unsupported file type: "${mimetype}". Only PDF and DOCX are accepted.`,
    };
  }
  return { ok: true };
}

/**
 * Validate the byte size of an uploaded file.
 *
 * @param {number} size - File size in bytes.
 * @returns {{ ok: true } | { ok: false; status: number; error: string }}
 */
function validateFileSize(size) {
  if (size > MAX_FILE_SIZE) {
    return {
      ok: false,
      status: 413,
      error: `File exceeds the maximum supported size of 10 MB (received ${size} bytes).`,
    };
  }
  return { ok: true };
}

/**
 * Run both validations in the order mandated by TASK-004 (type first, then size).
 * Returns the first failure encountered, or { ok: true } when both pass.
 *
 * @param {string} mimetype
 * @param {number} size
 * @returns {{ ok: true } | { ok: false; status: number; error: string }}
 */
function validateUpload(mimetype, size) {
  const typeResult = validateMimeType(mimetype);
  if (!typeResult.ok) return typeResult;

  const sizeResult = validateFileSize(size);
  if (!sizeResult.ok) return sizeResult;

  return { ok: true };
}

module.exports = { validateMimeType, validateFileSize, validateUpload, MAX_FILE_SIZE };
