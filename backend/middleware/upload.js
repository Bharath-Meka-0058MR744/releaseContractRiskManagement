'use strict';

/**
 * TASK-003: Server-side multipart file upload parsing (multer)
 *
 * Configures a multer instance that:
 *   • Receives the uploaded file into memory (memoryStorage) so validation
 *     logic in the Upload Handler stays in one place (architecture.md §4.4).
 *   • Enforces a hard 10 MB file-size limit at the transport layer so oversized
 *     uploads are rejected before the handler logic runs.
 *   • Expects the file under the field name defined by UPLOAD_FIELD_NAME —
 *     the frontend must use the same field name (tasks.md TASK-003).
 *
 * Constants:
 *   UPLOAD_FIELD_NAME  — multipart field name the frontend must match
 *   MAX_FILE_SIZE      — maximum allowed bytes (10 MiB)
 */

const multer = require('multer');

/** Multipart field name for the uploaded contract file. */
const UPLOAD_FIELD_NAME = 'file';

/** Maximum accepted file size in bytes: 10 MiB (design.md §2.3). */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10,485,760 bytes

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
});

/**
 * Single-file upload middleware for the `file` field.
 * Attaches the received file to req.file on success.
 * Rejects oversized uploads with a 4xx before the handler runs.
 */
const uploadMiddleware = upload.single(UPLOAD_FIELD_NAME);

module.exports = { uploadMiddleware, UPLOAD_FIELD_NAME, MAX_FILE_SIZE };
