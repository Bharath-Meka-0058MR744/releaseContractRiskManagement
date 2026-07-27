# Unit Test Scenarios: File Upload Validation

**Spec source:** `feature-spec.md §6 — FR-1` and `NFR-3`
**Task confirmation:** `tasks.md — TASK-004` (server-side validation), `TASK-FE-002` (client-side validation)
**Scope:** File-type and file-size validation logic only — no integration, persistence, queue, or UI tests.

---

## Acceptance criteria in scope

Three criteria from FR-1 / NFR-3 apply to file upload validation:

| Criterion | Text |
|-----------|------|
| **AC-1** | A PDF or DOCX file is accepted. |
| **AC-2** | A file of an unsupported type is rejected with an error message identifying the unsupported format. |
| **AC-3** | A file larger than 10 MB is rejected with an error message indicating the file exceeds the maximum supported size. |

---

## Server-side validation (TASK-004)

### UTS-S-001

- **Source AC:** AC-1
- **Type:** Positive
- **Input:** Multipart `POST /contracts` — MIME type `application/pdf`, size 1 MB
- **Expected result:** Validation passes; handler proceeds to file write

---

### UTS-S-002

- **Source AC:** AC-1
- **Type:** Positive
- **Input:** Multipart `POST /contracts` — MIME type `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, size 1 MB
- **Expected result:** Validation passes; handler proceeds to file write

---

### UTS-S-003

- **Source AC:** AC-2
- **Type:** Negative
- **Input:** Multipart `POST /contracts` — MIME type `text/plain`, size 1 MB
- **Expected result:** Handler returns a 4xx response; error message identifies the unsupported format; file write is not attempted

---

### UTS-S-004

- **Source AC:** AC-2
- **Type:** Negative
- **Input:** Multipart `POST /contracts` — MIME type `application/msword` (legacy `.doc`), size 1 MB
- **Expected result:** Handler returns a 4xx response; error message identifies the unsupported format; file write is not attempted

---

### UTS-S-005

- **Source AC:** AC-2
- **Type:** Negative
- **Input:** Multipart `POST /contracts` — MIME type `image/png`, size 1 MB
- **Expected result:** Handler returns a 4xx response; error message identifies the unsupported format; file write is not attempted

---

### UTS-S-006

- **Source AC:** AC-3
- **Type:** Negative
- **Input:** Multipart `POST /contracts` — MIME type `application/pdf`, size 10,485,761 bytes (1 byte over the 10 MB limit)
- **Expected result:** Handler returns a 4xx response; error message states the file exceeds the maximum supported size; file write is not attempted

---

### UTS-S-007

- **Source AC:** AC-3
- **Type:** Boundary
- **Input:** Multipart `POST /contracts` — MIME type `application/pdf`, size 10,485,760 bytes (exactly 10 MB)
- **Expected result:** Validation passes; handler proceeds to file write

---

### UTS-S-008

- **Source AC:** AC-3
- **Type:** Boundary
- **Input:** Multipart `POST /contracts` — MIME type `application/pdf`, size 10,485,759 bytes (1 byte under the 10 MB limit)
- **Expected result:** Validation passes; handler proceeds to file write

---

### UTS-S-009

- **Source AC:** AC-2 + AC-3
- **Type:** Negative
- **Input:** Multipart `POST /contracts` — MIME type `text/plain`, size 15 MB
- **Expected result:** Handler returns a 4xx response; error message identifies the unsupported format (type check runs first and takes precedence; size is not evaluated)

---

## Client-side validation (TASK-FE-002)

### UTS-C-001

- **Source AC:** AC-1
- **Type:** Positive
- **Input:** File selected via input — MIME type `application/pdf`, size 1 MB
- **Expected result:** No error message shown; submit button becomes enabled

---

### UTS-C-002

- **Source AC:** AC-1
- **Type:** Positive
- **Input:** File selected via input — MIME type `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, size 1 MB
- **Expected result:** No error message shown; submit button becomes enabled

---

### UTS-C-003

- **Source AC:** AC-2
- **Type:** Negative
- **Input:** File selected via input — MIME type `text/plain`, size 1 MB
- **Expected result:** Inline error message identifies the unsupported format and states only PDF and DOCX are accepted; submit button remains disabled

---

### UTS-C-004

- **Source AC:** AC-2
- **Type:** Negative
- **Input:** File selected via input — MIME type `application/msword` (legacy `.doc`), size 1 MB
- **Expected result:** Inline error message identifies the unsupported format; submit button remains disabled

---

### UTS-C-005

- **Source AC:** AC-3
- **Type:** Negative
- **Input:** File selected via input — MIME type `application/pdf`, size 10,485,761 bytes (1 byte over the 10 MB limit)
- **Expected result:** Inline error message states the file exceeds the maximum supported size; submit button remains disabled

---

### UTS-C-006

- **Source AC:** AC-3
- **Type:** Boundary
- **Input:** File selected via input — MIME type `application/pdf`, size 10,485,760 bytes (exactly 10 MB)
- **Expected result:** No error message shown; submit button becomes enabled

---

### UTS-C-007

- **Source AC:** AC-3
- **Type:** Boundary
- **Input:** File selected via input — MIME type `application/pdf`, size 10,485,759 bytes (1 byte under the 10 MB limit)
- **Expected result:** No error message shown; submit button becomes enabled

---

### UTS-C-008

- **Source AC:** AC-2 + AC-3
- **Type:** Negative
- **Input:** File selected via input — MIME type `text/plain`, size 15 MB
- **Expected result:** Inline error message identifies the unsupported format only (type check takes precedence per `tasks.md TASK-FE-002 — Error display rules`); submit button remains disabled

---

### UTS-C-009

- **Source AC:** AC-2
- **Type:** Negative → Positive (error recovery)
- **Input:** First selection: MIME type `text/plain` (triggers error). Second selection: MIME type `application/pdf`, size 1 MB.
- **Expected result:** After the second selection, the inline error is cleared; submit button becomes enabled; no network request was made for the first selection

---

## Scenario index

| ID | Layer | AC | Type |
|----|-------|----|------|
| UTS-S-001 | Server | AC-1 | Positive |
| UTS-S-002 | Server | AC-1 | Positive |
| UTS-S-003 | Server | AC-2 | Negative |
| UTS-S-004 | Server | AC-2 | Negative |
| UTS-S-005 | Server | AC-2 | Negative |
| UTS-S-006 | Server | AC-3 | Negative |
| UTS-S-007 | Server | AC-3 | Boundary |
| UTS-S-008 | Server | AC-3 | Boundary |
| UTS-S-009 | Server | AC-2 + AC-3 | Negative |
| UTS-C-001 | Client | AC-1 | Positive |
| UTS-C-002 | Client | AC-1 | Positive |
| UTS-C-003 | Client | AC-2 | Negative |
| UTS-C-004 | Client | AC-2 | Negative |
| UTS-C-005 | Client | AC-3 | Negative |
| UTS-C-006 | Client | AC-3 | Boundary |
| UTS-C-007 | Client | AC-3 | Boundary |
| UTS-C-008 | Client | AC-2 + AC-3 | Negative |
| UTS-C-009 | Client | AC-2 | Negative → Positive |
