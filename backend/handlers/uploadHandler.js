'use strict';

/**
 * TASK-004: Upload Handler — POST /contracts
 *
 * Executes the full server-side upload path in sequence:
 *
 *   Step 1 — MIME-type validation       (design.md §2.3 — File type)
 *   Step 2 — File-size validation        (design.md §2.3 — File size)
 *   Step 3 — Write file to uploads/      (architecture.md §4.8)
 *   Step 4 — Insert contract into SQLite (design.md §2.1, §2.2)
 *   Step 5 — Return 201 with record      (plan.md §4 — POST /contracts response)
 *
 * Logging follows design.md §2.6 — structured key/value pairs to stdout.
 * Contract file content is never logged (design.md §2.6 — what must not be logged).
 */

const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const db = require('../db/init');
const { storedFilePath } = require('../storage/uploads');
const { validateUpload } = require('./uploadValidation');

/** Maps accepted MIME types to their file extensions. */
const MIME_TO_EXT = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

/**
 * Prepared statement for inserting a new contract row.
 * Prepared once at module load to avoid repeated compilation overhead.
 */
const insertContract = db.prepare(`
  INSERT INTO contracts (id, filename, upload_timestamp, status, file_path)
  VALUES (@id, @filename, @upload_timestamp, @status, @file_path)
`);

/**
 * POST /contracts — Upload Handler
 *
 * Expects req.file populated by the multer middleware (middleware/upload.js).
 */
function handleUpload(req, res) {
  const now = new Date().toISOString();

  // multer rejects files > MAX_FILE_SIZE before this handler is reached, but
  // the middleware error is handled in server.js. If no file is attached at all
  // the request is malformed.
  if (!req.file) {
    return res.status(400).json({
      error: 'No file received. Send the contract file under the "file" field.',
    });
  }

  const { originalname, mimetype, size, buffer } = req.file;

  // ------------------------------------------------------------------
  // Step 1 — MIME-type validation (design.md §2.3 — File type)
  // Step 2 — File-size validation (design.md §2.3 — File size)
  // Both delegated to the pure helper in uploadValidation.js.
  // ------------------------------------------------------------------
  const validation = validateUpload(mimetype, size);
  if (!validation.ok) {
    const reason = validation.status === 415 ? 'invalid_type' : 'size_exceeded';
    console.warn(
      `event=upload_validation_failure filename="${originalname}" reason=${reason}` +
        ` mime="${mimetype}" size=${size} timestamp=${now}`
    );
    return res.status(validation.status).json({ error: validation.error });
  }

  // ------------------------------------------------------------------
  // Step 3 — Write file to uploads/ (architecture.md §4.8)
  // ------------------------------------------------------------------
  const id = uuidv4();
  const extension = MIME_TO_EXT[mimetype];
  const filePath = storedFilePath(id, extension);

  try {
    fs.writeFileSync(filePath, buffer);
  } catch (writeErr) {
    console.error(
      `event=upload_file_write_failure contract_id=${id} filename="${originalname}"` +
        ` error="${writeErr.message}" timestamp=${now}`
    );
    // Do not attempt SQLite insert — no partial record (design.md §2.4).
    return res.status(500).json({
      error: 'Failed to store the uploaded file. Please try again.',
    });
  }

  // ------------------------------------------------------------------
  // Step 4 — Insert contract record into SQLite (design.md §2.1, §2.2)
  // ------------------------------------------------------------------
  const record = {
    id,
    filename: originalname,
    upload_timestamp: now,
    status: 'Pending',
    file_path: filePath,
  };

  try {
    insertContract.run(record);
  } catch (dbErr) {
    console.error(
      `event=upload_db_insert_failure contract_id=${id} filename="${originalname}"` +
        ` error="${dbErr.message}" timestamp=${now}`
    );
    // Orphaned file is acceptable for MVP (design.md §2.4; plan.md §7).
    return res.status(500).json({
      error: 'Failed to create contract record. Please try again.',
    });
  }

  // ------------------------------------------------------------------
  // Step 5 — Return 201 with the new contract record
  // ------------------------------------------------------------------
  console.info(
    `event=upload_received contract_id=${id} filename="${originalname}"` +
      ` file_size=${size} timestamp=${now}`
  );

  return res.status(201).json(record);
}

module.exports = { handleUpload };
