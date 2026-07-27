# Testing Summary: File Upload Validation

**Feature:** Contract Risk Assessment Tool  
**Scope:** File upload validation only (FR-1, NFR-3)  
**Date:** 2025-07-15  
**Status:** Unit tests written and passing

---

## 1. Behavior Tested

Both test suites target the same validation rules from two different execution contexts:

| Layer | Module | Behavior |
|-------|--------|----------|
| **Server** | `backend/handlers/uploadValidation.js` | MIME-type check, file-size check, combined ordered check, individual helpers, and the `MAX_FILE_SIZE` constant |
| **Client** | `src/pages/contracts/UploadUI.jsx` — `validateFile` export | MIME-type check, file-size check, combined check with type-first precedence, error recovery when a valid file replaces an invalid one, and the `MAX_FILE_BYTES` constant |

In both layers the validation is **pure** (no side effects, no I/O) and is tested by passing a MIME type and a byte size directly to the validation function and asserting the return value.

---

## 2. Acceptance Criteria Covered

Three criteria from FR-1 and NFR-3 are exercised:

| Criterion | Description | Covered? |
|-----------|-------------|----------|
| **AC-1** | A PDF or DOCX file is accepted | ✅ |
| **AC-2** | An unsupported file type is rejected with an error message identifying the format | ✅ |
| **AC-3** | A file larger than 10 MB is rejected with an error message indicating the size was exceeded | ✅ |

No other acceptance criteria from the feature spec are covered by these tests.

---

## 3. Unit Test Scenarios Covered

### Server-side (9 scenarios — `backend/tests/uploadValidation.test.js`)

| ID | AC | Type | Description |
|----|----|------|-------------|
| UTS-S-001 | AC-1 | Positive | PDF 1 MB → passes |
| UTS-S-002 | AC-1 | Positive | DOCX 1 MB → passes |
| UTS-S-003 | AC-2 | Negative | `text/plain` 1 MB → 415, error names the type |
| UTS-S-004 | AC-2 | Negative | `application/msword` 1 MB → 415, error names the type |
| UTS-S-005 | AC-2 | Negative | `image/png` 1 MB → 415, error names the type |
| UTS-S-006 | AC-3 | Negative | PDF 10,485,761 bytes → 413, error mentions maximum |
| UTS-S-007 | AC-3 | Boundary | PDF exactly 10,485,760 bytes → passes |
| UTS-S-008 | AC-3 | Boundary | PDF 10,485,759 bytes → passes |
| UTS-S-009 | AC-2 + AC-3 | Negative | `text/plain` 15 MB → type error takes precedence (415, not 413) |

### Client-side (9 scenarios — `frontend/src/__tests__/uploadValidation.test.js`)

| ID | AC | Type | Description |
|----|----|------|-------------|
| UTS-C-001 | AC-1 | Positive | PDF 1 MB → returns `null` |
| UTS-C-002 | AC-1 | Positive | DOCX 1 MB → returns `null` |
| UTS-C-003 | AC-2 | Negative | `text/plain` 1 MB → error names the type and mentions PDF/DOCX |
| UTS-C-004 | AC-2 | Negative | `application/msword` 1 MB → error names the type |
| UTS-C-005 | AC-3 | Negative | PDF 10,485,761 bytes → error mentions maximum size |
| UTS-C-006 | AC-3 | Boundary | PDF exactly 10,485,760 bytes → returns `null` |
| UTS-C-007 | AC-3 | Boundary | PDF 10,485,759 bytes → returns `null` |
| UTS-C-008 | AC-2 + AC-3 | Negative | `text/plain` 15 MB → type error takes precedence, no size error |
| UTS-C-009 | AC-2 | Recovery | Invalid file followed by valid file → error clears on second call |

All 18 scenarios passed. The client-side test file contains 11 `test()` assertions (UTS-C-003 is split into two assertions) for a total of 19 server + 11 client = **30 passing assertions** across both suites.

---

## 4. Code Coverage

### Backend — `node --experimental-test-coverage`

```
# --------------------------------------------------------------------------
# file                      | line % | branch % | funcs % | uncovered lines
# --------------------------------------------------------------------------
# handlers/uploadValidation.js  | 100.00 |   100.00 |  100.00 |
# --------------------------------------------------------------------------
# all files                     | 100.00 |   100.00 |  100.00 |
# --------------------------------------------------------------------------
```

`uploadValidation.js` — the sole module under test — achieves **100% lines, branches, and functions**. Every code path in `validateMimeType`, `validateFileSize`, and `validateUpload` was exercised.

---

### Frontend — `vitest run --coverage` (v8 provider)

```
--------------|---------|----------|---------|---------|-------------------
File          | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
--------------|---------|----------|---------|---------|-------------------
UploadUI.jsx  |   17.3  |   11.76  |    20   |  18.36  | 55–126
--------------|---------|----------|---------|---------|-------------------
```

The low file-level percentages are **expected and intentional**. Vitest measures `UploadUI.jsx` as a whole, which includes the full `UploadUI` React component (lines 54–184: state hooks, event handlers, and JSX). Only the two exported pure functions — `validateFile` and `MAX_FILE_BYTES` — were in scope for this lab.

Within the targeted exports (`validateFile`, `MAX_FILE_BYTES` — lines 1–47), every statement, branch, and function is exercised. The untouched lines (55–126) are the component's internal state logic and are not covered because no component rendering tests were written.

---

## 5. What Is Intentionally Not Covered

The following areas are explicitly out of scope for this lab:

| Area | Reason |
|------|--------|
| React component rendering and interaction (`UploadUI` event handlers, state, JSX) | These are component integration tests (TASK-FE-006 manual verification); component unit tests with a renderer were not part of this lab |
| Actual file write to disk (`uploads/` directory) | This is an I/O side effect of the upload handler; the validation module was extracted precisely to keep it testable without the filesystem |
| SQLite insert and contract record creation (TASK-001, TASK-004) | Database integration is not covered by these unit tests |
| HTTP request/response plumbing (multipart parsing, Express routing) | TASK-003/TASK-005 scope; not unit-testable without a running server |
| Processing status transitions (FR-3) | Requires a running server and queue polling; out of unit-test scope |
| Risk report generation (FR-5, FR-6, FR-7) | Simulated report logic was not implemented in this task slice |
| Finding review actions and comments (FR-9 through FR-12) | Not implemented in this task slice |
| Persistence across sessions (FR-13, NFR-5) | Requires a browser environment or integration test; not covered here |
| Queue filtering and display (FR-2, FR-4) | Not implemented in this task slice |
| Integration or end-to-end tests | No integration or E2E tests were written or run |

---

## 6. Recommendations for Next Testing Steps

1. **Component rendering tests for `UploadUI`** — Use Vitest + React Testing Library to mount the component and assert that: the submit button is disabled before file selection, a validation error appears inline when an invalid file is selected, and the error clears when a valid file replaces it. This would cover the untouched lines 55–184 in `UploadUI.jsx` and close the gap reported by the coverage tool.

2. **Backend upload handler integration test** — Once TASK-004 (`uploadHandler.js`) and TASK-001 (SQLite schema) are complete, write an integration test that sends a real multipart `POST /contracts` request (e.g., using `supertest`) and asserts the correct HTTP status, response body, and SQLite row.

3. **Missing server-side negative case: `image/jpeg`** — `UTS-S-005` covers `image/png`; a parallel scenario for `image/jpeg` would round out the MIME-type rejection surface without requiring new scenarios in the spec.

4. **Status transition tests (FR-3, NFR-2)** — Once the polling loop (TASK-FE-005) and backend status update logic are in place, write a test that stubs time and asserts that status transitions from `Pending → Processing → Complete` are reflected within 3 seconds.

5. **Persistence tests (FR-13, NFR-5)** — Write integration tests that verify localStorage/IndexedDB round-trips for uploaded contracts, report decisions, and comments. These can run in jsdom without a real browser.

6. **End-to-end smoke test** — Once all slices are complete, one Playwright or Cypress test covering the happy path (upload → queue → report → mark finding → refresh → verify persistence) would give a single runnable regression guard for the full feature.
