'use strict';

/**
 * server.js — Express entry point
 *
 * Startup sequence:
 *   1. Require db/init.js  → opens/creates SQLite DB and contracts table (TASK-001)
 *   2. Call ensureUploadsDir() → creates uploads/ if absent (TASK-002)
 *   3. Mount POST /contracts with multer middleware + Upload Handler (TASK-003/004)
 */

const express = require('express');
const multer = require('multer');

// TASK-001 — DB init runs on require (side-effectful import is intentional).
const db = require('./db/init');

// TASK-002 — Ensure uploads/ directory exists.
const { ensureUploadsDir } = require('./storage/uploads');
ensureUploadsDir();

// TASK-003 — Multer upload middleware.
const { uploadMiddleware } = require('./middleware/upload');

// TASK-004 — Upload Handler.
const { handleUpload } = require('./handlers/uploadHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow cross-origin requests from the frontend dev server.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * GET /contracts
 *
 * Returns the full list of contract records ordered by upload_timestamp DESC.
 * Success response: 200 — Array of { id, filename, upload_timestamp, status, file_path }
 */
app.get('/contracts', (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT id, filename, upload_timestamp, status, file_path FROM contracts ORDER BY upload_timestamp DESC'
    ).all();
    return res.status(200).json(rows);
  } catch (err) {
    console.error(`event=get_contracts_failure error="${err.message}" timestamp=${new Date().toISOString()}`);
    return res.status(500).json({ error: 'Failed to retrieve contracts.' });
  }
});

/**
 * POST /contracts
 *
 * Accepts a multipart upload containing a single contract file.
 * Field name: "file"  (see middleware/upload.js — UPLOAD_FIELD_NAME)
 *
 * Success response:  201 — { id, filename, upload_timestamp, status, file_path }
 * Validation errors: 400 (no file), 413 (too large), 415 (wrong type)
 * Server errors:     500
 */
app.post('/contracts', (req, res, next) => {
  uploadMiddleware(req, res, (err) => {
    if (err) {
      // Multer raises MulterError for its own limit violations.
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: `File exceeds the maximum supported size of 10 MB.`,
        });
      }
      // Unexpected multer error — treat as server error.
      console.error(`event=multer_error error="${err.message}" timestamp=${new Date().toISOString()}`);
      return res.status(500).json({ error: 'Upload parsing failed. Please try again.' });
    }
    // Multer succeeded — hand off to the Upload Handler.
    handleUpload(req, res);
  });
});

// ---------------------------------------------------------------------------
// Server start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.info(`event=server_start port=${PORT} timestamp=${new Date().toISOString()}`);
});
