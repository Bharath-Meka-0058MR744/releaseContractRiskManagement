# Implementation Plan: Contract Risk Assessment Tool

**Derived from:** `feature-spec.md` · `architecture.md` · `design.md`
**Status:** Draft
**Last updated:** 2025-07-15

---

## 1. Summary

The Contract Risk Assessment Tool is a single-user, locally deployed application. A user uploads a contract file (PDF or DOCX), the system runs a simulated risk rule set to produce a structured report with ranked findings, and the user records review decisions and comments against each finding. All data persists across sessions.

The MVP stack is: React frontend (browser), Node.js backend, SQLite, and a local `uploads/` folder. There are no external services, no authentication, and no cloud infrastructure. The backend is the single source of truth for all durable state; the frontend is a pure read/write surface.

The one unresolved blocker before any implementation begins is **AR-1 / OQ-1**: the mock risk rules must be agreed by the Product Owner before the Processing Engine or the finding schema can be built.

---

## 2. Technical Context

| Dimension | Decision |
|-----------|----------|
| Deployment target | Local or simple cloud environment for demo use (A-5) |
| Frontend runtime | Browser — React; no durable client-side state |
| Backend runtime | Node.js — single process |
| Database | SQLite — co-located with the Node.js process |
| File storage | Local `uploads/` folder within the application directory (A-3) |
| Live updates | HTTP polling from the frontend (~2 s interval) |
| Authentication | None — single user, single session (A-2, A-6) |
| Document intelligence | Fully simulated — no file content parsing (A-1) |
| External integrations | None in scope for MVP |

The polling interval of ~2 seconds is assumed to satisfy the 3-second status-reflection threshold (NFR-2). Engineering must confirm before finalising the Queue UI implementation (AR-5).

---

## 3. Components and Boundaries

Eight components make up the system. Each has a clearly defined responsibility and an explicit boundary that must not be crossed.

### Frontend (Browser / React)

| Component | Responsibility | Boundary |
|-----------|---------------|----------|
| **Upload UI** | File selection, client-side validation (type: PDF/DOCX, size: ≤ 10 MB), upload submission, visible feedback within 2 s (NFR-4) | Does not parse file content. Does not write to SQLite. Client-side validation is for UX speed only; the Upload Handler is authoritative. |
| **Contract Queue UI** | Displays all contracts (filename, timestamp, status). Reflects status transitions via polling. Provides status filter control. Links to reports for Complete contracts. | Never writes status. Filter operates on already-fetched data (client-side). Polling stops when a contract reaches a terminal state. |
| **Report Viewer UI** | Displays risk level, summary, severity-ranked findings with High visual distinction. Allows users to set/change finding status and add/edit comments. Optimistically reflects writes; rolls back on server error. | Does not re-trigger processing. Does not modify findings. Is a read-and-annotate surface only. |

### Backend (Node.js)

| Component | Responsibility | Boundary |
|-----------|---------------|----------|
| **Upload Handler** | Accepts multipart POST. Enforces server-side validation (type, size). Writes file to `uploads/`. Creates contract record in SQLite (status: `Pending`). Returns contract record. | Does not trigger processing directly. Does not create a partial contract record — if the SQLite insert fails after the file write, the orphaned file is acceptable for MVP. |
| **Processing Engine** | Polls SQLite for `Pending` contracts. Advances status to `Processing`, executes mock rule set, writes report + findings, advances status to `Complete` or `Failed`. | Owns all status transitions except the initial `Pending` assignment. Never calls the frontend. Does not read file content. Business logic lives here, not in the Data API. |
| **Data API** | Serves contract list, single report + findings, decision upsert, comment upsert. All reads from SQLite; all writes to SQLite. | Thin layer only — no business logic, no risk rules, no status-write endpoint. |
| **SQLite Database** | Durable store for all structured application state: contracts, reports, findings, decisions, comments. | Single source of truth. The browser holds no durable copy of any entity. |
| **Local File Storage** | Stores uploaded PDF/DOCX files in `uploads/`. Files are written once and never read back. | Write-once for MVP. No download or preview path is defined. |

---

## 4. Interfaces and Integrations

All communication in scope is between the browser and the Node.js backend over HTTP. There are no external service integrations.

### Browser → Backend (HTTP)

| Interaction | Method + Path | Purpose |
|-------------|--------------|---------|
| Upload contract | `POST /contracts` (multipart) | Submit file; receive new contract record |
| Poll contract list | `GET /contracts` (~2 s interval) | Detect status transitions; drive queue display |
| Open report | `GET /contracts/:id/report` | Fetch report, findings, decisions, and comments |
| Set finding status | `PUT /findings/:id/decision` | Create or update a Decision record |
| Add/edit comment | `PUT /findings/:id/comment` | Create or update a Comment record |

### Backend Internal (Server-side only)

| Interaction | Channel | Purpose |
|-------------|---------|---------|
| Upload Handler → `uploads/` | Filesystem write | Persist uploaded file |
| Upload Handler → SQLite | SQL insert | Create contract record (`Pending`) |
| Processing Engine → SQLite | SQL read + write | Poll for `Pending`, advance status, write report and findings |
| Data API → SQLite | SQL read + write | Serve all read requests; persist decisions and comments |

### Interaction constraints

- The Queue UI never writes status. Status flows only from the Processing Engine to SQLite to the browser via polling.
- The Report Viewer does not re-trigger processing. It only reads and annotates.
- The Data API exposes no status-write endpoint. The Processing Engine interacts with SQLite directly.

---

## 5. Data Model Summary

Five entity types, all stored in SQLite. The browser holds no durable copy.

```
Contract  1 ──── 0..1  Report
Report    1 ──── 1..*  Finding
Finding   1 ──── 0..1  Decision
Finding   1 ──── 0..1  Comment
```

| Entity | Created by | Modified by | Key attributes |
|--------|-----------|-------------|---------------|
| **Contract** | Upload Handler | Processing Engine (status only) | `id`, `filename`, `upload_timestamp`, `status`, `file_path` |
| **Report** | Processing Engine | Never modified | `id`, `contract_id`, `overall_risk_level`, `summary` |
| **Finding** | Processing Engine | Never modified | `id`, `report_id`, `severity`, `explanation`, `section_reference`, `severity_rank` |
| **Decision** | Data API (on first user write) | Data API (upsert) | `id`, `finding_id`, `status` (`Accepted` / `Overridden` / `Reviewed`), `updated_at` |
| **Comment** | Data API (on first user write) | Data API (upsert) | `id`, `finding_id`, `text`, `updated_at` |

**Status model** — Contract status is a strict state machine owned by the backend only:

```
[Upload Handler]  →  Pending
[Processing Engine]  Pending → Processing → Complete
                                          → Failed
```

`Complete` and `Failed` are terminal states. No retry path is defined for MVP (AR-6).

**Overall risk level** is derived at report creation: `High` if any finding is High; else `Medium` if any is Medium; else `Low`.

**Severity rank** for finding ordering: High = 1, Medium = 2, Low = 3. Ties broken by rule definition order.

---

## 6. Key Decisions and Rationale

All decisions are traceable to the feature spec, architecture, or design.

| Decision | Choice | Rationale | Spec / Arch link |
|----------|--------|-----------|-----------------|
| **Persistence layer** | SQLite (server-side) | Avoids browser storage size limits and clearing behaviour; single source of truth; satisfies NFR-5 without split-brain between browser and server; resolves OQ-6 | NFR-5, A-3, OQ-6; Arch §7 |
| **File storage** | Local `uploads/` folder | No cloud storage needed for MVP; file content is never read back; consistent with A-1 and A-3 | A-1, A-3; Arch §4.8 |
| **No durable client-side state** | All state in SQLite; browser fetches on load | Simplifies session re-entry (FR-13, NFR-5); eliminates split-brain risk | FR-13, NFR-5; Arch §2 |
| **Live status updates** | HTTP polling (~2 s, frontend-initiated) | Achieves NFR-2 3-second threshold without WebSocket or SSE infrastructure; simpler for MVP; resolves OQ-7 | NFR-2, FR-3, OQ-7; Arch §6 |
| **Processing decoupled from upload** | Processing Engine polls SQLite for `Pending`; not triggered by Upload Handler directly | Keeps upload response fast (NFR-4); decouples upload latency from processing latency; allows engine to restart independently | NFR-4, NFR-1; Arch §4.4, §4.5 |
| **Document intelligence simulated** | Mock rules only; no file parsing | Consistent with A-1 and out-of-scope list; simplifies backend to pure data logic | A-1, FR-5, FR-6; Arch §7 |
| **Dual-layer validation** | Client-side (Upload UI) + server-side (Upload Handler) | Fast user feedback (NFR-4) without sacrificing authoritative enforcement; direct API calls cannot bypass validation | FR-1, NFR-3, NFR-4; Arch §4.1, §4.4 |
| **No authentication** | Omitted | Single-user, local/demo scope; consistent with A-2, A-6 and out-of-scope list | A-2, A-6; Arch §7 |
| **Optimistic UI for review writes** | Frontend reflects decision/comment changes before server confirms; rolls back on error | Provides responsive feel for the primary review workflow (FR-9 through FR-12) while keeping SQLite as the source of truth | FR-9–FR-12; Arch §4.3 |
| **Failed status is terminal** | No retry mechanism in MVP | Keeps status model simple; sufficient for demo use; deferred per AR-6 | Arch §6, §7; Design §2.2 |

---

## 7. Risks and Assumptions

### Blocking item (must be resolved before any implementation starts)

| # | Item | Impact if unresolved |
|---|------|---------------------|
| **AR-1 / OQ-1** | Mock risk rules not agreed by Product Owner | The Processing Engine cannot be built. The Finding entity schema (`explanation`, `section_reference`, severity assignments) cannot be finalised. This blocks all of FR-5 and FR-6. **Owner: Product Owner. Priority: 🔴 Blocking.** |

### Open items (nice-to-have, should be resolved before finalising affected components)

| # | Item | Affected component | Default if unresolved |
|---|------|-------------------|-----------------------|
| **AR-2 / OQ-2** | Deliberate processing delay to simulate async behaviour? | Processing Engine, Queue UI | Near-instant processing; Pending → Complete transition may not be visibly observable |
| **AR-3 / OQ-3** | Maximum findings per report? | Processing Engine, Report Viewer UI, Finding entity | No cap; all mock rules always produce findings |
| **AR-4 / OQ-4** | Single-status or multi-select queue filter? | Contract Queue UI | Single-status filter |
| **AR-5** | Polling interval (assumed ~2 s) | Contract Queue UI | ~2 s; confirm with Engineering before Queue UI implementation |
| **AR-6** | `Failed` contract behaviour (no retry confirmed?) | Processing Engine, Contract Queue UI | Terminal with no retry; re-upload is the only path |

### Assumptions

| # | Assumption | Consequence if wrong |
|---|------------|----------------------|
| A-1 | No real document parsing; mock findings only | Processing Engine and finding schema would need a complete redesign |
| A-2 | Single user; no authentication or concurrency | Auth layer and session isolation would need to be added |
| A-3 | File storage is local; no cloud object storage | Upload Handler and file-path references would need to change |
| A-4 | PDF and DOCX only; other formats rejected | Validation rules and MIME-type handling would need extending |
| A-5 | Local or simple cloud deployment for demo | Infrastructure and deployment configuration would need formalising |
| A-6 | No PII handling, encryption, or compliance controls | Security controls, data classification, and compliance review would need to be scoped |

### Known gaps (acceptable for MVP)

- If the Processing Engine process restarts while a contract is in `Processing` status, that contract remains stuck in `Processing`. Recovery is not specified for MVP.
- If a file write to `uploads/` succeeds but the subsequent SQLite insert fails, an orphaned file is left in the folder. This is acceptable because the file is inaccessible through the application.
- A contract in `Failed` status has no path to recovery other than a fresh upload. No retry or re-process action is designed.
