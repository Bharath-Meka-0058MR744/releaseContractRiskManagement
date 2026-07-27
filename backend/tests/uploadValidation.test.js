'use strict';

/**
 * Unit tests — server-side upload validation
 *
 * Spec source:  delivery/specs/contract-risk-assessment/unit-test-scenarios.md
 * Module under test: backend/handlers/uploadValidation.js
 *
 * Scenarios covered:
 *   UTS-S-001  PDF, 1 MB → passes (AC-1)
 *   UTS-S-002  DOCX, 1 MB → passes (AC-1)
 *   UTS-S-003  text/plain, 1 MB → rejected, type error (AC-2)
 *   UTS-S-004  application/msword, 1 MB → rejected, type error (AC-2)
 *   UTS-S-005  image/png, 1 MB → rejected, type error (AC-2)
 *   UTS-S-006  PDF, 10,485,761 bytes → rejected, size error (AC-3)
 *   UTS-S-007  PDF, 10,485,760 bytes (exactly 10 MB) → passes (AC-3 boundary)
 *   UTS-S-008  PDF, 10,485,759 bytes (1 byte under) → passes (AC-3 boundary)
 *   UTS-S-009  text/plain, 15 MB → rejected, type error takes precedence (AC-2 + AC-3)
 *
 * Run: node --test backend/tests/uploadValidation.test.js
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  validateMimeType,
  validateFileSize,
  validateUpload,
  MAX_FILE_SIZE,
} = require('../handlers/uploadValidation');

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const PDF = 'application/pdf';
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const ONE_MB = 1 * 1024 * 1024;
const EXACTLY_10_MB = 10 * 1024 * 1024; // 10,485,760 bytes
const ONE_OVER_10_MB = EXACTLY_10_MB + 1; // 10,485,761 bytes
const ONE_UNDER_10_MB = EXACTLY_10_MB - 1; // 10,485,759 bytes
const FIFTEEN_MB = 15 * 1024 * 1024;

// ---------------------------------------------------------------------------
// MAX_FILE_SIZE constant
// ---------------------------------------------------------------------------
describe('MAX_FILE_SIZE constant', () => {
  it('equals 10,485,760 bytes (10 MiB)', () => {
    assert.equal(MAX_FILE_SIZE, 10_485_760);
  });
});

// ---------------------------------------------------------------------------
// validateMimeType
// ---------------------------------------------------------------------------
describe('validateMimeType', () => {
  it('accepts application/pdf', () => {
    const result = validateMimeType(PDF);
    assert.equal(result.ok, true);
  });

  it('accepts application/vnd.openxmlformats-officedocument.wordprocessingml.document', () => {
    const result = validateMimeType(DOCX);
    assert.equal(result.ok, true);
  });

  it('rejects text/plain with status 415 and error naming the type', () => {
    const result = validateMimeType('text/plain');
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(
      result.error.includes('text/plain'),
      `error should identify the unsupported format; got: "${result.error}"`
    );
  });

  it('rejects application/msword (legacy .doc) with status 415', () => {
    const result = validateMimeType('application/msword');
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('application/msword'));
  });

  it('rejects image/png with status 415', () => {
    const result = validateMimeType('image/png');
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('image/png'));
  });
});

// ---------------------------------------------------------------------------
// validateFileSize
// ---------------------------------------------------------------------------
describe('validateFileSize', () => {
  it('accepts a 1 MB file', () => {
    assert.equal(validateFileSize(ONE_MB).ok, true);
  });

  it('accepts exactly 10 MB (boundary — UTS-S-007)', () => {
    assert.equal(validateFileSize(EXACTLY_10_MB).ok, true);
  });

  it('accepts 1 byte under 10 MB (boundary — UTS-S-008)', () => {
    assert.equal(validateFileSize(ONE_UNDER_10_MB).ok, true);
  });

  it('rejects 1 byte over 10 MB (UTS-S-006) with status 413', () => {
    const result = validateFileSize(ONE_OVER_10_MB);
    assert.equal(result.ok, false);
    assert.equal(result.status, 413);
    assert.ok(
      result.error.toLowerCase().includes('maximum'),
      `error should mention maximum size; got: "${result.error}"`
    );
  });
});

// ---------------------------------------------------------------------------
// validateUpload — combined, ordered validation
// ---------------------------------------------------------------------------
describe('validateUpload', () => {
  // UTS-S-001 — PDF, 1 MB → passes
  it('UTS-S-001: PDF 1 MB — validation passes', () => {
    const result = validateUpload(PDF, ONE_MB);
    assert.equal(result.ok, true);
  });

  // UTS-S-002 — DOCX, 1 MB → passes
  it('UTS-S-002: DOCX 1 MB — validation passes', () => {
    const result = validateUpload(DOCX, ONE_MB);
    assert.equal(result.ok, true);
  });

  // UTS-S-003 — text/plain, 1 MB → rejected, type error
  it('UTS-S-003: text/plain 1 MB — rejected with type error (415)', () => {
    const result = validateUpload('text/plain', ONE_MB);
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('text/plain'));
  });

  // UTS-S-004 — application/msword, 1 MB → rejected, type error
  it('UTS-S-004: application/msword 1 MB — rejected with type error (415)', () => {
    const result = validateUpload('application/msword', ONE_MB);
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('application/msword'));
  });

  // UTS-S-005 — image/png, 1 MB → rejected, type error
  it('UTS-S-005: image/png 1 MB — rejected with type error (415)', () => {
    const result = validateUpload('image/png', ONE_MB);
    assert.equal(result.ok, false);
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('image/png'));
  });

  // UTS-S-006 — PDF, 1 byte over 10 MB → rejected, size error
  it('UTS-S-006: PDF 10,485,761 bytes — rejected with size error (413)', () => {
    const result = validateUpload(PDF, ONE_OVER_10_MB);
    assert.equal(result.ok, false);
    assert.equal(result.status, 413);
    assert.ok(
      result.error.toLowerCase().includes('maximum'),
      `error should mention maximum size; got: "${result.error}"`
    );
  });

  // UTS-S-007 — PDF, exactly 10 MB → passes (boundary)
  it('UTS-S-007: PDF exactly 10,485,760 bytes — validation passes (boundary)', () => {
    const result = validateUpload(PDF, EXACTLY_10_MB);
    assert.equal(result.ok, true);
  });

  // UTS-S-008 — PDF, 1 byte under 10 MB → passes (boundary)
  it('UTS-S-008: PDF 10,485,759 bytes — validation passes (boundary)', () => {
    const result = validateUpload(PDF, ONE_UNDER_10_MB);
    assert.equal(result.ok, true);
  });

  // UTS-S-009 — text/plain, 15 MB → type error takes precedence, not size error
  it('UTS-S-009: text/plain 15 MB — type error takes precedence over size error', () => {
    const result = validateUpload('text/plain', FIFTEEN_MB);
    assert.equal(result.ok, false);
    // Must be a type rejection (415), not a size rejection (413)
    assert.equal(result.status, 415);
    assert.ok(result.error.includes('text/plain'));
  });
});
