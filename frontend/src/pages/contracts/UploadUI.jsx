/**
 * Copyright IBM Corp. 2025, 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * TASK-FE-001 — Scaffold the Upload UI component with file input and field name constant
 * TASK-FE-002 — Client-side file-type and file-size validation with inline error messages
 * TASK-FE-003 — Upload submission: multipart POST, progress feedback, and response handling
 */

import { useRef, useState } from 'react';
import { Button, InlineLoading, InlineNotification } from '@carbon/react';

/**
 * Multipart field name sent to POST /contracts.
 * Must match UPLOAD_FIELD_NAME in backend/middleware/upload.js.
 */
export const UPLOAD_FIELD_NAME = 'file';

/** Maximum accepted file size in bytes: 10 MiB (design.md §2.3). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10,485,760

/** Accepted MIME types (design.md §2.3 — File type). */
const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/**
 * Validate the selected File object against type and size rules.
 * Returns an error string if invalid, or null if valid.
 *
 * @param {File} file
 * @returns {string|null}
 */
export function validateFile(file) {
  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    return `Unsupported file type: only PDF and DOCX are accepted. Selected file reported type "${file.type}".`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `File exceeds the maximum supported size of 10 MB (${(file.size / 1024 / 1024).toFixed(1)} MB selected).`;
  }
  return null;
}

/**
 * UploadUI — file selection, validation, and submission.
 *
 * @param {{ onUploadSuccess: (contract: object) => void }} props
 */
const UploadUI = ({ onUploadSuccess }) => {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [uploadState, setUploadState] = useState('idle'); // 'idle' | 'uploading' | 'error'
  const [serverError, setServerError] = useState(null);

  // -------------------------------------------------------------------------
  // File selection — TASK-FE-002
  // -------------------------------------------------------------------------
  function handleFileChange(e) {
    const file = e.target.files?.[0] ?? null;
    setServerError(null);

    if (!file) {
      setSelectedFile(null);
      setValidationError(null);
      setUploadState('idle');
      return;
    }

    const error = validateFile(file);
    setSelectedFile(file);
    setValidationError(error);
    setUploadState('idle');
  }

  // -------------------------------------------------------------------------
  // Submit — TASK-FE-003
  // -------------------------------------------------------------------------
  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedFile || validationError) return;

    // Immediate feedback before await (satisfies NFR-4 2-second threshold)
    setUploadState('uploading');
    setServerError(null);

    const formData = new FormData();
    formData.append(UPLOAD_FIELD_NAME, selectedFile);

    try {
      const response = await fetch('/contracts', {
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type manually — browser sets multipart boundary
      });

      if (response.ok) {
        const contract = await response.json();
        // Pass new record to parent (queue) before resetting
        onUploadSuccess?.(contract);
        // Reset form to idle
        setSelectedFile(null);
        setValidationError(null);
        setUploadState('idle');
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        const body = await response.json().catch(() => ({}));
        setServerError(body.error ?? 'Upload failed. Please try again.');
        setUploadState('error');
      }
    } catch {
      setServerError('Upload failed. Please try again.');
      setUploadState('error');
    }
  }

  const isUploading = uploadState === 'uploading';
  const canSubmit = !!selectedFile && !validationError && !isUploading;
  const errorMessage = validationError ?? serverError;

  return (
    <form className="cs--upload-ui" onSubmit={handleSubmit} noValidate>
      {/* File input — TASK-FE-001 */}
      <div className="cs--upload-ui__input-row">
        <input
          ref={fileInputRef}
          id="contract-file-input"
          type="file"
          accept=".pdf,.docx"
          aria-label="Select a PDF or DOCX contract file"
          aria-describedby={errorMessage ? 'upload-feedback' : undefined}
          className="cs--upload-ui__file-input"
          onChange={handleFileChange}
          disabled={isUploading}
        />
        <Button
          type="submit"
          size="md"
          disabled={!canSubmit}
          className="cs--upload-ui__submit-btn"
        >
          Upload contract
        </Button>
      </div>

      {/* Feedback area — TASK-FE-001 placeholder, populated by FE-002 / FE-003 */}
      <div
        id="upload-feedback"
        className="cs--upload-ui__feedback"
        aria-live="polite"
      >
        {isUploading && (
          <InlineLoading
            description="Uploading…"
            status="active"
            className="cs--upload-ui__loading"
          />
        )}
        {!isUploading && errorMessage && (
          <InlineNotification
            kind="error"
            title=""
            subtitle={errorMessage}
            lowContrast
            hideCloseButton
            className="cs--upload-ui__error"
          />
        )}
        {selectedFile && !errorMessage && !isUploading && (
          <p className="cs--upload-ui__filename">
            Ready to upload: <strong>{selectedFile.name}</strong>
          </p>
        )}
      </div>
    </form>
  );
};

export default UploadUI;
