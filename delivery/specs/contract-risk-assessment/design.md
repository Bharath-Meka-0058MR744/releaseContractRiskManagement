# Design: Contract Risk Assessment Tool

**Derived from:** `delivery/specs/contract-risk-assessment/feature-spec.md` · `delivery/specs/contract-risk-assessment/architecture.md`
**Status:** Draft
**Last updated:** 2025-07-15

---

## 1. High-Level Design (HLD)

### 1.1 Overview

The application is a single-user tool comprising a React frontend running in the browser and a Node.js backend running locally. The frontend has no durable state — it is a pure read/write surface over the backend. All persistence lives in SQLite and a local `uploads/` folder on the backend. There are no external services, no authentication layer, and no cloud infrastructure in scope for MVP.

The flow covered by this HLD:

```
Upload → Queue → Simulated Processing → Report Viewing → Finding Review
```

---

### 1.2 Main User Flow

The steps below describe what the user sees and does from first interaction to a fully reviewed report.

```
1. User selects a PDF or DOCX file using the Upload UI
       │
       ▼
2. Upload UI validates file (type: PDF/DOCX, size: ≤ 10 MB)
   ├─ Invalid → error message displayed; flow ends here
   └─ Valid   → upload submitted; visible feedback shown within 2 s (NFR-4)
       │
       ▼
3. Contract appears in the Queue with status: Pending
       │
       ▼
4. Queue reflects status transitions without page reload (≤ 3 s per transition, NFR-2)
   Pending → Processing → Complete (or Failed)
       │
       ▼
5. User filters the queue by status (e.g., "Complete") to locate the finished contract
       │
       ▼
6. User clicks "Open Report" on a Complete contract
       │
       ▼
7. Report Viewer displays:
   - Overall risk level (High / Medium / Low)
   - Plain-language summary
   - Findings list ranked by severity (highest first)
   - Each finding: severity label, explanation, simulated section reference
   - High-severity findings are visually distinct (FR-7)
       │
       ▼
8. User reviews each finding:
   ├─ Sets finding status: Accepted / Overridden / Reviewed (FR-9, FR-10)
   └─ Adds or edits a comment (FR-11, FR-12)
       │
       ▼
9. User closes the browser and returns later
       │
       ▼
10. All decisions and comments are still present (FR-13, NFR-5)
```

**Traceability:** Steps 1–3 → FR-1, NFR-3, NFR-4 · Step 4 → FR-2, FR-3, NFR-2 · Step 5 → FR-4, NFR-6 · Step 6 → FR-8 · Step 7 → FR-5, FR-6, FR-7 · Steps 8–10 → FR-9 through FR-13, NFR-5

---

### 1.3 Main System Flow

The sequence below describes how backend components respond to each user action.

#### Upload and Processing

```
Browser (Upload UI)
  │  multipart POST /contracts
  ▼
Upload Handler (Node.js)
  ├─ server-side validation (type, size)
  ├─ writes file → uploads/ (Local File Storage)
  ├─ inserts contract record → SQLite (status: Pending)
  └─ returns contract record to browser
  
Browser (Queue UI)
  │  renders new row: Pending
  │
  │  polls GET /contracts every ~2 s (AR-5)
  ▼
Data API (Node.js)
  └─ reads contract list from SQLite → returns to browser

Processing Engine (Node.js — background, decoupled from upload)
  ├─ detects Pending contracts in SQLite
  ├─ sets status → Processing  →  SQLite updated
  ├─ runs mock risk rule set   (no file content read, A-1)
  ├─ writes report record      →  SQLite
  ├─ writes findings records   →  SQLite
  └─ sets status → Complete (or Failed)  →  SQLite updated

Browser (Queue UI)
  │  next poll returns updated status
  └─ queue row updates: Complete (within ≤ 3 s, NFR-2)
```

#### Report Viewing and Finding Review

```
Browser (Queue UI)
  │  user clicks "Open Report"
  │  GET /contracts/:id/report
  ▼
Data API (Node.js)
  └─ reads report + findings from SQLite → returns to browser

Browser (Report Viewer UI)
  │  renders risk level, summary, ranked findings
  │
  │  user sets finding status
  │  PUT /findings/:id/decision
  ▼
Data API (Node.js)
  └─ upserts decision record in SQLite → returns updated record

Browser (Report Viewer UI)
  │  optimistically reflects change
  │
  │  user adds/edits comment
  │  PUT /findings/:id/comment
  ▼
Data API (Node.js)
  └─ upserts comment record in SQLite → returns updated record

Browser (Report Viewer UI)
  └─ reflects updated comment

--- session ends ---

Browser (Report Viewer UI, next session)
  │  GET /contracts/:id/report
  ▼
Data API (Node.js)
  └─ reads report + findings + decisions + comments from SQLite
     → all prior review state present (NFR-5, FR-13)
```

---

### 1.4 Component Interactions

The table below summarises which components communicate and how.

| Initiator | Target | Channel | Direction | Purpose |
|-----------|--------|---------|-----------|---------|
| Upload UI | Upload Handler | HTTP POST (multipart) | Browser → Server | Submit contract file |
| Queue UI | Data API | HTTP GET (polling, ~2 s) | Browser → Server | Fetch contract list and status |
| Report Viewer UI | Data API | HTTP GET | Browser → Server | Fetch report, findings, decisions, comments |
| Report Viewer UI | Data API | HTTP PUT | Browser → Server | Write finding decision or comment |
| Upload Handler | Local File Storage | Filesystem write | Server internal | Save uploaded file |
| Upload Handler | SQLite | SQL write | Server internal | Create contract record (status: Pending) |
| Processing Engine | SQLite | SQL read + write | Server internal | Poll for Pending, write report/findings, advance status |
| Data API | SQLite | SQL read + write | Server internal | Serve all read requests; persist decisions and comments |

**Key interaction constraints:**
- The Queue UI never writes status. It only reads from the Data API.
- The Processing Engine never calls the frontend. Status updates propagate only through the polling loop.
- The Data API contains no business logic. Risk rules live exclusively in the Processing Engine.
- The Report Viewer does not re-trigger processing. It is a read-and-annotate surface only.

---

### 1.5 Data Movement Across Components

The diagram below traces where each data entity originates, moves through, and comes to rest.

#### Contract File

```
User device  →  [multipart POST]  →  Upload Handler  →  uploads/ folder (write-once)
```
The file is not read back after storage. Only metadata (filename, size) is referenced thereafter.

#### Contract Record

```
Upload Handler  →  SQLite (insert, status: Pending)
Processing Engine  →  SQLite (update status: Processing → Complete / Failed)
Data API  →  SQLite (read)  →  Queue UI
```

#### Report and Findings

```
Processing Engine  →  SQLite (insert report + findings)
Data API  →  SQLite (read report + findings)  →  Report Viewer UI
```
Findings travel from SQLite to the browser once and are re-fetched on each new session open. They are never modified after creation.

#### Review Decisions and Comments

```
Report Viewer UI  →  [HTTP PUT]  →  Data API  →  SQLite (upsert decision / comment)
Data API  →  SQLite (read)  →  Report Viewer UI  (on next load)
```
Decisions and comments are the only data entities that travel in both directions between browser and server.

#### Status Transitions

```
Processing Engine  →  SQLite (write new status)
Queue UI  →  [HTTP GET poll]  →  Data API  →  SQLite (read status)  →  Queue UI renders updated row
```
Status never flows from the browser to the backend. The browser is a passive reader of status.

---

### 1.6 Traceability Summary

| Spec Requirement | Addressed by (HLD reference) |
|------------------|------------------------------|
| FR-1 — File upload and persistence | §1.2 step 2–3, §1.3 Upload Handler, §1.5 Contract File |
| FR-2 — Queue display | §1.2 step 3–4, §1.3 Queue UI polling, §1.4 Queue UI ↔ Data API |
| FR-3 — Live status transitions | §1.3 Processing Engine + polling loop, §1.4 Queue UI ↔ Data API |
| FR-4 — Queue filtering | §1.2 step 5 (client-side filter on polled data) |
| FR-5 & FR-6 — Risk report content | §1.3 Processing Engine (mock rules), §1.5 Report and Findings |
| FR-7 — High-risk visual distinction | §1.2 step 7 (Report Viewer UI render responsibility) |
| FR-8 — Open report from queue | §1.2 step 6, §1.3 Report Viewing flow |
| FR-9 & FR-10 — Finding status | §1.2 step 8, §1.3 Finding Review, §1.5 Review Decisions |
| FR-11 & FR-12 — Finding comments | §1.2 step 8, §1.3 Finding Review, §1.5 Review Decisions |
| FR-13 — Decision persistence | §1.2 step 9–10, §1.3 next-session fetch, §1.5 Review Decisions |
| NFR-1 — 10 s report generation | Processing Engine completes mock rule set before 10 s (§1.3) |
| NFR-2 — 3 s status update | ~2 s polling interval satisfies 3 s threshold (§1.3, AR-5) |
| NFR-3 — 10 MB file size limit | Enforced at Upload UI and Upload Handler (§1.3) |
| NFR-4 — Upload feedback within 2 s | Upload UI provides immediate client-side feedback on submission (§1.2 step 2) |
| NFR-5 — Session durability | All state in SQLite; re-fetched on load (§1.3 next-session fetch, §1.5) |
| NFR-6 — Filter responsiveness | Filter applied client-side over already-fetched contract list (§1.2 step 5) |

---

### 1.7 Open Items Affecting HLD

The following open items from the architecture document are unresolved and will affect design decisions downstream of this HLD.

| Item | Impact on HLD | Priority |
|------|---------------|----------|
| **AR-1** (OQ-1) — Mock risk rules not yet agreed | Processing Engine behaviour in §1.3 and finding data shape in §1.5 cannot be fully specified until rules are defined | 🔴 Blocking |
| **AR-2** (OQ-2) — Deliberate processing delay? | Affects whether the Pending → Processing → Complete transition in §1.2 step 4 is visibly observable | Nice-to-have |
| **AR-3** (OQ-3) — Maximum findings per report? | Affects Report Viewer rendering in §1.2 step 7 | Nice-to-have |
| **AR-4** (OQ-4) — Single vs multi-select queue filter? | Affects §1.2 step 5 and Queue UI filter interaction | Nice-to-have |
| **AR-5** — Polling interval (assumed 2 s) | Directly used in §1.3 and §1.4 to satisfy NFR-2 | Engineering to confirm |
| **AR-6** — Failed contract behaviour (no retry) | §1.3 system flow shows Failed as terminal; retry path not designed | Nice-to-have |

---

## 2. Low-Level Design (LLD)

**Derived from:** HLD §1, `feature-spec.md`, `architecture.md`
**Status:** Draft
**Last updated:** 2025-07-15

---

### 2.1 Data Model Overview

The data model contains five entity types. All five are stored in SQLite on the backend. The browser holds no durable copy of any entity.

#### Entities and their attributes

**Contract**
Represents one uploaded file from submission through terminal processing status.

| Attribute | Description | Source |
|-----------|-------------|--------|
| `id` | Stable unique identifier assigned on creation | Upload Handler |
| `filename` | Original filename as submitted by the user | Upload Handler |
| `upload_timestamp` | Date and time the upload was received | Upload Handler |
| `status` | Current processing status: `Pending`, `Processing`, `Complete`, `Failed` | Upload Handler (create), Processing Engine (update) |
| `file_path` | Resolved path to the stored file in `uploads/` | Upload Handler |

**Report**
One report per successfully processed contract. Created entirely by the Processing Engine; never modified thereafter.

| Attribute | Description | Source |
|-----------|-------------|--------|
| `id` | Stable unique identifier | Processing Engine |
| `contract_id` | Reference to the parent Contract | Processing Engine |
| `overall_risk_level` | Aggregated risk level: `High`, `Medium`, or `Low` | Processing Engine |
| `summary` | Short plain-language description of the overall risk posture | Processing Engine |

**Finding**
One record per risk identified in a report. Created by the Processing Engine; never modified thereafter. A report contains one or more findings.

| Attribute | Description | Source |
|-----------|-------------|--------|
| `id` | Stable unique identifier | Processing Engine |
| `report_id` | Reference to the parent Report | Processing Engine |
| `severity` | `High`, `Medium`, or `Low` | Processing Engine (mock rule) |
| `explanation` | Short human-readable description of the risk | Processing Engine (mock rule) |
| `section_reference` | Simulated contract section label (e.g., "Section 8 – Indemnification") | Processing Engine (mock rule) |
| `severity_rank` | Numeric sort order used to render findings highest-first | Processing Engine |

**Decision**
One decision record per finding, created or updated by the user during review. A finding may have zero or one decision.

| Attribute | Description | Source |
|-----------|-------------|--------|
| `id` | Stable unique identifier | Data API on first write |
| `finding_id` | Reference to the parent Finding | Data API |
| `status` | `Accepted`, `Overridden`, or `Reviewed` | User action via Data API |
| `updated_at` | Timestamp of the most recent status change | Data API |

**Comment**
One comment record per finding, created or updated by the user. A finding may have zero or one comment.

| Attribute | Description | Source |
|-----------|-------------|--------|
| `id` | Stable unique identifier | Data API on first write |
| `finding_id` | Reference to the parent Finding | Data API |
| `text` | Free-text comment body | User action via Data API |
| `updated_at` | Timestamp of the most recent edit | Data API |

#### Entity relationships

```
Contract  1 ──── 0..1  Report
Report    1 ──── 1..*  Finding
Finding   1 ──── 0..1  Decision
Finding   1 ──── 0..1  Comment
```

- A Contract has at most one Report (none if status is `Pending`, `Processing`, or `Failed`).
- A Report has at least one Finding (the Processing Engine always writes at least one finding per rule set execution; see §2.5).
- A Finding has at most one Decision and at most one Comment, both optional and user-created.

**Traceability:** Architecture §4.7 defines these five entity types. FR-1, FR-2 → Contract; FR-5, FR-6 → Report + Finding; FR-9 through FR-12 → Decision + Comment; FR-13, NFR-5 → all five entities must survive session close.

---

### 2.2 Status Model

Contract status is the only state machine in the system. It is owned exclusively by the Processing Engine (transitions) and the Upload Handler (initial assignment). The frontend never writes status.

#### States

| Status | Meaning |
|--------|---------|
| `Pending` | Contract uploaded and saved; processing not yet started |
| `Processing` | Processing Engine has taken ownership and is executing the mock rule set |
| `Complete` | Report and all findings written to SQLite; report is available to the user |
| `Failed` | Processing Engine encountered an unhandled error; no report was written |

#### Transitions

```
[Upload Handler]
  → Pending          (on successful file save + contract record insert)

[Processing Engine]
  Pending → Processing   (on detecting a Pending contract)
  Processing → Complete  (on successful report + findings write)
  Processing → Failed    (on unhandled error during processing)
```

**Terminal states:** `Complete` and `Failed` are terminal. No transitions out of either state are defined for MVP (AR-6).

**Illegal transitions:** No component other than the Processing Engine may write a status of `Processing`, `Complete`, or `Failed`. The Data API does not expose a status-write endpoint.

**Traceability:** Architecture §4.4, §4.5 establish Upload Handler and Processing Engine ownership. FR-3 requires `Pending → Processing → Complete` (or `Failed`) transitions. Architecture §6 (Error States) confirms `Failed` is terminal with no retry.

---

### 2.3 Validation Rules

Validation is applied at two enforcement points: the Upload UI (client-side, for fast user feedback) and the Upload Handler (server-side, authoritative). Both layers must agree on the same rules. If the client passes but the server rejects, the error response from the Upload Handler is displayed to the user.

#### File type

| Layer | Rule | Error response |
|-------|------|----------------|
| Upload UI | File extension and MIME type must be `.pdf` / `application/pdf` or `.docx` / `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | Display inline error: unsupported file type; do not submit |
| Upload Handler | Same MIME-type check applied server-side to the received file | Reject request; return error identifying the unsupported format |

Files with a valid extension but incorrect MIME type must be rejected by the Upload Handler even if the Upload UI accepted them.

#### File size

| Layer | Rule | Error response |
|-------|------|----------------|
| Upload UI | File size must be ≤ 10 MB (10,485,760 bytes) | Display inline error: file exceeds maximum size; do not submit |
| Upload Handler | Same size check applied to the received bytes | Reject request; return error indicating the file exceeds the maximum supported size |

#### Timing constraint

The Upload UI must present the first visible feedback (error or progress indication) within 2 seconds of the user initiating the upload action (NFR-4). Client-side validation alone satisfies this for invalid files; for valid files, the progress indicator must appear before the HTTP response arrives.

#### What is not validated

- File content is not inspected at any layer (A-1).
- Duplicate filenames are not rejected. Two uploads with the same filename are stored and tracked as separate contracts.
- No maximum queue depth or per-session upload count is enforced for MVP.

**Traceability:** FR-1 acceptance criteria define the expected error messages for unsupported type and oversized file. NFR-3 sets the 10 MB threshold. NFR-4 sets the 2-second feedback threshold. Architecture §4.1, §4.4 establish the dual-layer enforcement pattern.

---

### 2.4 Error Handling Rules

Error handling is defined at three boundaries: upload, processing, and review writes. In all cases, the user must receive actionable feedback and the system must reach a consistent, stable state.

#### Upload errors

| Error condition | User-facing behaviour | System state after error |
|-----------------|-----------------------|--------------------------|
| Invalid file type | Inline error in Upload UI; upload not submitted | No contract record created; no file written |
| File exceeds 10 MB | Inline error in Upload UI; upload not submitted | No contract record created; no file written |
| Upload Handler rejects after client-side pass | Error message returned to Upload UI and displayed | No contract record created; no file written |
| Network or server error during upload | Error message displayed; user can retry | No contract record created; no file written |

The Upload Handler must not create a partial contract record. If the file write to `uploads/` succeeds but the SQLite insert fails, the written file may be left in place (orphaned); this is acceptable for MVP because the file is inaccessible through the application and poses no data integrity risk.

#### Processing errors

| Error condition | System behaviour | Resulting status |
|-----------------|-----------------|-----------------|
| Any unhandled exception during mock rule execution | Processing Engine catches the error, writes `Failed` status to the contract record, and logs the error | `Failed` |
| SQLite write failure during report/findings insert | Processing Engine treats as unhandled error; status set to `Failed` | `Failed` |

A contract in `Failed` status is displayed in the queue with that status label. No report link is shown. No retry mechanism is provided for MVP (AR-6).

The Processing Engine must not leave a contract permanently in `Processing` status. If the engine process restarts while a contract is `Processing`, the contract remains `Processing` until the engine next runs. Recovery from interrupted processing is not specified for MVP; this is noted as a known gap.

#### Review write errors

| Error condition | User-facing behaviour | System state |
|-----------------|-----------------------|-------------|
| Decision write fails (network or server error) | Display error notification; do not persist the optimistic UI change | SQLite unchanged; previous decision state preserved |
| Comment write fails | Display error notification; user can retry | SQLite unchanged; previous comment state preserved |

The frontend performs optimistic UI updates on decision and comment writes. If the server returns an error, the optimistic update must be rolled back and the persisted state re-displayed.

**Traceability:** FR-1 acceptance criteria specify the required error messages. Architecture §6 (Error States) defines `Failed` as the terminal error state for processing. Architecture §4.3 establishes that the Report Viewer reflects backend state as source of truth.

---

### 2.5 Simulated Assessment Rules

The Processing Engine generates findings from a fixed, predefined rule set applied uniformly to every uploaded contract regardless of file content (A-1). This section specifies the structure and execution behaviour of those rules. The specific rule definitions (which clauses to simulate, what explanations and section references to use) are subject to OQ-1 / AR-1 and must be agreed before the Processing Engine can be built.

#### Rule structure

Each mock rule produces exactly one Finding record with the following outputs determined by the rule definition:

| Output field | Determined by |
|--------------|---------------|
| `severity` | Rule definition (`High`, `Medium`, or `Low`) |
| `explanation` | Rule definition (static text) |
| `section_reference` | Rule definition (simulated label, e.g., "Section 8 – Indemnification") |
| `severity_rank` | Derived from severity: `High` = 1, `Medium` = 2, `Low` = 3; ties broken by rule definition order |

#### Execution behaviour

- Every rule in the set is evaluated for every contract.
- All rules produce findings; there is no conditional suppression of a rule based on the contract (because content is not read).
- The Processing Engine writes all findings in a single atomic write operation: report record first, then all finding records. If any write fails, the entire operation is treated as a processing error (see §2.4).
- The overall risk level of the report is derived from the highest severity present across all findings: if any finding is `High`, the report is `High`; else if any is `Medium`, the report is `Medium`; else `Low`.

#### Candidate rules (pending OQ-1 resolution)

The following rule candidates are noted in the feature spec and architecture for reference. They are not confirmed.

| Candidate clause | Likely severity |
|-----------------|-----------------|
| Unlimited liability | High |
| Indemnification | High |
| Auto-renewal | Medium |
| IP ownership | Medium |
| Governing law | Low |

These candidates must be reviewed and confirmed by the Product Owner before development begins (OQ-1, AR-1 — blocking).

#### Processing time constraint

The complete rule set execution — from status set to `Processing` through report and findings written and status set to `Complete` — must complete within 10 seconds (NFR-1). Because the rule set is entirely in-memory with no file parsing, the constraint is expected to be met with significant margin. If a deliberate delay is introduced to simulate realistic async behaviour (OQ-2 / AR-2), it must keep total time within the 10-second budget.

**Traceability:** A-1 establishes simulated-only processing. FR-5, FR-6 define the required report and finding content. NFR-1 sets the 10-second constraint. Architecture §4.5 establishes the Processing Engine as the sole owner of rules and findings. OQ-1 / AR-1 block finalisation of the specific rule set.

---

### 2.6 Logging Rules

Logging is server-side only. The frontend does not log to any persistent store. Logs are written to the application's standard output (or a local log file), and are intended for development diagnostics and demo-time debugging.

#### What must be logged

| Event | Minimum fields | Level |
|-------|---------------|-------|
| Contract upload received | `contract_id`, `filename`, `file_size`, `timestamp` | INFO |
| Upload validation failure | `filename`, reason (`invalid_type` or `size_exceeded`), `timestamp` | WARN |
| Contract status transition | `contract_id`, `from_status`, `to_status`, `timestamp` | INFO |
| Processing Engine starts processing a contract | `contract_id`, `timestamp` | INFO |
| Processing Engine completes successfully | `contract_id`, `report_id`, `finding_count`, `overall_risk_level`, `duration_ms`, `timestamp` | INFO |
| Processing Engine error | `contract_id`, error message, stack trace or error type, `timestamp` | ERROR |
| Decision or comment write | `finding_id`, `action` (`decision_set`, `comment_upsert`), `timestamp` | INFO |
| Data API request error (4xx, 5xx) | `endpoint`, HTTP status, error description, `timestamp` | WARN / ERROR |

#### What must not be logged

- File content (A-1; content is not read, so this is naturally avoided).
- Comment text in any log line (comments are user-authored and may contain sensitive deal context).
- Any field that would constitute PII (A-6). Filenames are logged because they are user-supplied identifiers needed for debugging; no other user-identifying data is in scope.

#### Log level guidance

- `INFO`: normal operations; status transitions; successful writes.
- `WARN`: recoverable conditions; validation rejections; 4xx responses.
- `ERROR`: unhandled exceptions; processing failures; 5xx responses.

Structured log format (e.g., key-value pairs or JSON lines) is preferred so that fields can be filtered during debugging without parsing free-text strings. This is a preference, not a hard requirement for MVP.

**Traceability:** Architecture §4.4, §4.5 establish that the Upload Handler and Processing Engine are the primary server-side actors whose behaviour must be observable. A-6 establishes no PII handling. Comment text logging exclusion derives from the sensitivity of deal-review commentary, which is implicit in the Sales/Legal Desk persona (feature-spec.md §2).

---

### 2.7 Traceability to Spec and Architecture

The table below maps each LLD section to the feature-spec and architecture elements it implements or is constrained by.

| LLD Section | Feature Spec references | Architecture references |
|-------------|------------------------|------------------------|
| §2.1 Data Model | FR-1, FR-2, FR-5, FR-6, FR-9, FR-10, FR-11, FR-12, FR-13; NFR-5 | Arch §4.7 (SQLite entities); Arch §4.8 (file storage) |
| §2.2 Status Model | FR-2, FR-3 | Arch §4.4 (Upload Handler), §4.5 (Processing Engine), §4.2 boundary (Queue UI never writes status), §6 Error States |
| §2.3 Validation Rules | FR-1 (acceptance criteria: unsupported type, oversized file); NFR-3; NFR-4 | Arch §4.1 (Upload UI validation), §4.4 (Upload Handler authoritative validation), §6 File Validation |
| §2.4 Error Handling | FR-1 (error messages); FR-3 (Failed state visible in queue); FR-13 (decisions persisted even on write error) | Arch §4.4 (Upload Handler partial-write handling), §4.5 (Processing Engine error → Failed), §4.3 (Report Viewer source of truth), §6 Error States |
| §2.5 Simulated Assessment Rules | FR-5, FR-6 (report + finding content); NFR-1 (10 s constraint); A-1 (no real parsing) | Arch §4.5 (Processing Engine mock rules, OQ-1 blocking), §6 Simulated Processing; OQ-1 / AR-1 |
| §2.6 Logging Rules | Implicit from all FRs requiring observable system behaviour; A-6 (no PII) | Arch §4.4, §4.5 (Upload Handler and Processing Engine observability); A-6 |

#### Open items that affect LLD completion

The following items from the architecture document remain unresolved and prevent one or more LLD sections from being finalised.

| Item | Blocks | Priority |
|------|--------|----------|
| **AR-1** (OQ-1) — Mock risk rules not agreed | §2.5: rule set, severity assignments, section references, and candidate-clause table cannot be finalised | 🔴 Blocking |
| **AR-3** (OQ-3) — Maximum findings per report | §2.1: Finding relationship cardinality (`1..*`) assumes no cap; if a cap is introduced, it becomes a rule-set constraint in §2.5 | Nice-to-have |
| **AR-6** (OQ-6 carried) — Failed contract retry | §2.2: `Failed` is currently terminal; a retry path would require a new transition and Upload Handler interaction | Nice-to-have |
