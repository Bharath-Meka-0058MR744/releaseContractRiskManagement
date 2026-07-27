/**
 * Copyright IBM Corp. 2025, 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Unit tests — client-side upload validation (validateFile)
 *
 * Spec source:  delivery/specs/contract-risk-assessment/unit-test-scenarios.md
 * Module under test: src/pages/contracts/UploadUI.jsx — validateFile, MAX_FILE_BYTES
 *
 * Scenarios covered:
 *   UTS-C-001  PDF, 1 MB → valid (AC-1)
 *   UTS-C-002  DOCX, 1 MB → valid (AC-1)
 *   UTS-C-003  text/plain, 1 MB → type error (AC-2)
 *   UTS-C-004  application/msword, 1 MB → type error (AC-2)
 *   UTS-C-005  PDF, 10,485,761 bytes → size error (AC-3)
 *   UTS-C-006  PDF, 10,485,760 bytes (exactly 10 MB) → valid (AC-3 boundary)
 *   UTS-C-007  PDF, 10,485,759 bytes (1 byte under) → valid (AC-3 boundary)
 *   UTS-C-008  text/plain, 15 MB → type error takes precedence (AC-2 + AC-3)
 *   UTS-C-009  text/plain then valid PDF → error clears on second selection (AC-2 recovery)
 *
 * Run: npm test  (inside frontend/)
 */

import { describe, test, expect } from 'vitest';
import { validateFile, MAX_FILE_BYTES } from '../pages/contracts/UploadUI';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const PDF_TYPE = 'application/pdf';
const DOCX_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const ONE_MB = 1 * 1024 * 1024;
const EXACTLY_10_MB = 10 * 1024 * 1024; // 10,485,760
const ONE_OVER_10_MB = EXACTLY_10_MB + 1; // 10,485,761
const ONE_UNDER_10_MB = EXACTLY_10_MB - 1; // 10,485,759
const FIFTEEN_MB = 15 * 1024 * 1024;

/**
 * Build a minimal File-like object that satisfies the interface used by
 * validateFile (only .type and .size are read).
 */
function makeFile(type, size, name = 'test-file') {
  return { type, size, name };
}

// ---------------------------------------------------------------------------
// MAX_FILE_BYTES constant
// ---------------------------------------------------------------------------
describe('MAX_FILE_BYTES constant', () => {
  test('equals 10,485,760 bytes (10 MiB)', () => {
    expect(MAX_FILE_BYTES).toBe(10_485_760);
  });
});

// ---------------------------------------------------------------------------
// validateFile — positive cases
// ---------------------------------------------------------------------------
describe('validateFile — valid files', () => {
  // UTS-C-001 — PDF, 1 MB → null (no error)
  test('UTS-C-001: PDF 1 MB — returns null (no validation error)', () => {
    const result = validateFile(makeFile(PDF_TYPE, ONE_MB));
    expect(result).toBeNull();
  });

  // UTS-C-002 — DOCX, 1 MB → null
  test('UTS-C-002: DOCX 1 MB — returns null (no validation error)', () => {
    const result = validateFile(makeFile(DOCX_TYPE, ONE_MB));
    expect(result).toBeNull();
  });

  // UTS-C-006 — PDF, exactly 10 MB → null (boundary)
  test('UTS-C-006: PDF exactly 10,485,760 bytes — returns null (boundary)', () => {
    const result = validateFile(makeFile(PDF_TYPE, EXACTLY_10_MB));
    expect(result).toBeNull();
  });

  // UTS-C-007 — PDF, 1 byte under 10 MB → null (boundary)
  test('UTS-C-007: PDF 10,485,759 bytes — returns null (boundary)', () => {
    const result = validateFile(makeFile(PDF_TYPE, ONE_UNDER_10_MB));
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// validateFile — type rejection (AC-2)
// ---------------------------------------------------------------------------
describe('validateFile — unsupported file type', () => {
  // UTS-C-003 — text/plain → error identifies format, mentions PDF/DOCX
  test('UTS-C-003: text/plain 1 MB — returns error identifying unsupported format', () => {
    const result = validateFile(makeFile('text/plain', ONE_MB));
    expect(result).not.toBeNull();
    expect(result).toMatch(/text\/plain/);
  });

  test('UTS-C-003: text/plain error message states only PDF and DOCX are accepted', () => {
    const result = validateFile(makeFile('text/plain', ONE_MB));
    // Error must mention that PDF and DOCX are the accepted formats
    expect(result?.toLowerCase()).toMatch(/pdf/);
    expect(result?.toLowerCase()).toMatch(/docx/);
  });

  // UTS-C-004 — application/msword (legacy .doc) → error identifies format
  test('UTS-C-004: application/msword 1 MB — returns error identifying unsupported format', () => {
    const result = validateFile(makeFile('application/msword', ONE_MB));
    expect(result).not.toBeNull();
    expect(result).toMatch(/application\/msword/);
  });
});

// ---------------------------------------------------------------------------
// validateFile — size rejection (AC-3)
// ---------------------------------------------------------------------------
describe('validateFile — file too large', () => {
  // UTS-C-005 — PDF, 1 byte over 10 MB → error mentions maximum size
  test('UTS-C-005: PDF 10,485,761 bytes — returns error stating file exceeds maximum size', () => {
    const result = validateFile(makeFile(PDF_TYPE, ONE_OVER_10_MB));
    expect(result).not.toBeNull();
    expect(result?.toLowerCase()).toMatch(/maximum/);
  });
});

// ---------------------------------------------------------------------------
// validateFile — type check takes precedence over size check (AC-2 + AC-3)
// ---------------------------------------------------------------------------
describe('validateFile — type check precedes size check', () => {
  // UTS-C-008 — text/plain, 15 MB → type error, not size error
  test('UTS-C-008: text/plain 15 MB — type error returned, not size error', () => {
    const result = validateFile(makeFile('text/plain', FIFTEEN_MB));
    expect(result).not.toBeNull();
    // Must identify the unsupported format (type check), not the size
    expect(result).toMatch(/text\/plain/);
    // Must NOT be the size error message
    expect(result?.toLowerCase()).not.toMatch(/maximum/);
  });
});

// ---------------------------------------------------------------------------
// validateFile — error recovery (UTS-C-009)
// Simulates: invalid file selected, then a valid file replaces it.
// validateFile is pure — recovery is modeled by calling it twice and verifying
// the second call returns null regardless of the first result.
// ---------------------------------------------------------------------------
describe('validateFile — error recovery after invalid selection', () => {
  // UTS-C-009 — text/plain (error), then PDF 1 MB (cleared)
  test('UTS-C-009: after invalid text/plain selection, valid PDF clears the error', () => {
    // First selection — invalid
    const firstResult = validateFile(makeFile('text/plain', ONE_MB));
    expect(firstResult).not.toBeNull();

    // Second selection — valid; must return null irrespective of prior state
    const secondResult = validateFile(makeFile(PDF_TYPE, ONE_MB));
    expect(secondResult).toBeNull();
  });
});
