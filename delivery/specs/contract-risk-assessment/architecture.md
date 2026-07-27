# Architecture: Contract Risk Assessment Tool

**Derived from:** `delivery/specs/contract-risk-assessment/feature-spec.md`
**Status:** Draft
**Last updated:** 2025-07-15

---

## 1. Purpose

This document describes the MVP architecture for the Contract Risk Assessment Tool. Its goal is to establish component boundaries, data flow, and key decisions sufficient to begin implementation — without over-specifying design that belongs in code.

The system lets a single user upload contract files, receive a simulated risk report, and record review decisions against each finding. All data persists across sessions.

---

## 2. System Context

The application is a single-user, locally deployed tool. There are no external integrations, no authentication layer, and no shared infrastructure in scope for MVP.

```
┌──────────────────────────────────────────────────────────────┐
│                        Browser                               │
│                                                              │
│   React Frontend  ──────────────────────────────────────     │
│     (UI, state, localStorage)                                │
│                         │  HTTP (REST)                       │
└─────────────────────────┼────────────────────────────────────┘
                          │
┌─────────────────────────┼────────────────────────────────────┐
│                  Node.js Backend                             │
│                                                              │
│   Upload Handler  │  Processing Engine  │  Report Store      │
│                         │                    │               │
│              ┌──────────┴────────────────────┘               │
│              │                                               │
│         SQLite DB              Local File Storage            │
│   (contracts, reports,       (uploaded contract files)       │
│    findings, decisions)                                      │
└──────────────────────────────────────────────────────────────┘
```

**Boundary decisions:**
- The frontend holds no durable state. All persistence — files, reports, decisions, comments — lives on the backend (SQLite + local folder). This satisfies NFR-5 without relying on browser localStorage or IndexedDB, and directly resolves OQ-6.
- There is one actor: a single browser session interacting with a single backend process. No concurrency or session isolation is needed (A-2).

---

## 3. Major Components

| Component | Runtime | Responsibility |
|-----------|---------|----------------|
| **Upload UI** | Browser / React | File selection, type/size validation, upload submission, upload feedback |
| **Contract Queue UI** | Browser / React | Queue display, status polling, filter controls |
| **Report Viewer UI** | Browser / React | Risk report display, finding list, review action controls, comment editing |
| **Upload Handler** | Node.js | Receives multipart upload, validates file, saves file to local folder, creates contract record in SQLite |
| **Processing Engine** | Node.js | Advances contract status, runs mock risk rule evaluation, writes report and findings to SQLite |
| **Data API** | Node.js | Serves contract list, individual reports, findings; accepts decision and comment writes |
| **SQLite Database** | Node.js process | Durable store for contracts, reports, findings, review decisions, and comments |
| **Local File Storage** | Filesystem | Stores uploaded PDF/DOCX files under a designated application folder |

---

## 4. Component Responsibilities and Boundaries

### 4.1 Upload UI

- Enforces client-side validation: PDF/DOCX type only (FR-1), max 10 MB (NFR-3).
- Provides visible upload feedback within 2 seconds of user action (NFR-4).
- Sends the file as a multipart POST to the Upload Handler.
- Does not parse file content; content inspection is not in scope (A-1).

**Boundary:** The Upload UI is responsible for user-facing validation feedback only. Authoritative validation (format, size) is also enforced by the Upload Handler so that direct API calls cannot bypass it.

### 4.2 Contract Queue UI

- Fetches and displays the contract list on load and on a polling interval.
- Renders file name, upload timestamp, and current status per row (FR-2).
- Reflects status transitions (Pending → Processing → Complete / Failed) within 3 seconds of the transition, without requiring a page reload (FR-3, NFR-2). See Section 6 for the polling decision.
- Provides a status filter control that filters results client-side or re-queries the API (FR-4, NFR-6).
- Provides a link to open the Report Viewer for any Complete contract (FR-8).

**Boundary:** The Queue UI does not own status transitions. It reads status from the Data API; it never writes status directly.

### 4.3 Report Viewer UI

- Displays overall risk level, summary, and severity-ranked finding list (FR-5, FR-6).
- Applies distinct visual treatment to High-severity findings (FR-7).
- Renders current decision status and comment for each finding.
- Sends status and comment updates to the Data API on user action (FR-9 through FR-12).
- Optimistically reflects user-initiated changes in the UI; source of truth remains the backend.

**Boundary:** The Report Viewer does not re-run or modify the risk report. It is a read-and-annotate surface only.

### 4.4 Upload Handler

- Accepts multipart file POST.
- Validates file type (PDF/DOCX) and size (≤ 10 MB) on the server side.
- Saves the file to the local file storage folder with a stable internal name.
- Creates a contract record in SQLite with status `Pending` and the upload timestamp.
- Immediately returns the new contract record to the client.

**Boundary:** The Upload Handler writes to the filesystem and SQLite. It does not trigger processing directly — it sets status to `Pending` and the Processing Engine picks it up independently.

### 4.5 Processing Engine

- Polls or is triggered internally for contracts in `Pending` status.
- Advances status to `Processing`, then runs the mock risk rule set.
- Mock rules generate findings based on predefined templates, not on actual file content (A-1). The specific rules are subject to OQ-1 (blocking).
- Writes the completed report (overall risk level, summary) and all findings to SQLite.
- Advances status to `Complete`, or to `Failed` on an unhandled error.
- Total processing time from upload to `Complete` must be within 10 seconds (NFR-1).

**Boundary:** The Processing Engine owns status transitions and report generation. It does not interact with the frontend. It reads the uploaded file only to obtain metadata (filename, size) if needed — it does not parse content.

### 4.6 Data API

- Exposes endpoints for: contract list, single contract, single report with findings, decision upsert, comment upsert.
- All reads are served from SQLite.
- Decision and comment writes update SQLite and return the updated record.
- No authentication middleware is applied (A-2, A-6).

**Boundary:** The Data API is a thin read/write layer over SQLite. It does not contain business logic or risk rules.

### 4.7 SQLite Database

Stores all durable application state:

- Contract records (id, filename, upload timestamp, status)
- Report records (overall risk level, summary, linked to contract)
- Finding records (severity, explanation, simulated section reference, linked to report)
- Decision records (finding status: Accepted / Overridden / Reviewed, linked to finding)
- Comment records (text, linked to finding)

**Boundary:** SQLite is the single source of truth for all persisted data. The filesystem holds uploaded files; SQLite holds all structured data. There is no client-side durable state.

### 4.8 Local File Storage

- A designated folder within the application directory (e.g., `uploads/`).
- Files are written by the Upload Handler and are not modified thereafter.
- Files are not served back to the frontend in MVP (no download or preview).

**Boundary:** File storage is write-once for MVP. Reading the stored file back is not required because document content is not parsed (A-1).

---

## 5. Data Flow

### 5.1 Upload and Processing

```
User selects file
      │
      ▼
Upload UI validates (type, size)
      │  multipart POST /contracts
      ▼
Upload Handler
  ├─ validates (server-side)
  ├─ writes file to uploads/
  ├─ inserts contract record (status: Pending)
  └─ returns contract record
      │
      ▼
Queue UI shows contract (status: Pending)
      │
      ▼
Processing Engine (background, internal)
  ├─ sets status → Processing
  ├─ runs mock rule set
  ├─ writes report + findings to SQLite
  └─ sets status → Complete (or Failed)
      │
      ▼
Queue UI polls Data API → reflects updated status
```

### 5.2 Report Review

```
User clicks "Open Report" on a Complete contract
      │  GET /contracts/:id/report
      ▼
Data API reads report + findings from SQLite
      │
      ▼
Report Viewer renders risk level, summary, findings
      │
User sets finding status or adds comment
      │  PUT /findings/:id/decision  or  PUT /findings/:id/comment
      ▼
Data API upserts record in SQLite
      │
      ▼
Report Viewer reflects updated state
      │
User closes browser, returns later
      │  GET /contracts/:id/report (on next open)
      ▼
All decisions and comments retrieved from SQLite → displayed
```

---

## 6. Cross-Cutting Requirements

### Persistence (NFR-5)

All durable state lives in SQLite on the backend. Closing and reopening the browser does not affect data — the application re-fetches from the server on load. This approach was chosen over browser localStorage/IndexedDB to keep persistence logic in a single place and to avoid size limits and browser-specific clearing behavior. This resolves OQ-6.

### Live Status Updates (NFR-2, FR-3)

The frontend uses short-interval HTTP polling (suggested: every 2 seconds) against the contract list endpoint to detect status transitions. This keeps the implementation simple and achieves the 3-second reflection threshold (NFR-2) without requiring WebSocket or SSE infrastructure. Polling is active only while the queue view is open and stops when a contract reaches a terminal state (`Complete` or `Failed`). This resolves OQ-7 for MVP.

### File Validation (FR-1, NFR-3)

Validation is applied at two layers: client-side in the Upload UI (fast feedback, NFR-4) and server-side in the Upload Handler (authoritative). Only PDF and DOCX are accepted. Files larger than 10 MB are rejected at both layers.

### Simulated Processing (A-1, FR-5)

The Processing Engine does not parse file content. Mock findings are generated from a fixed rule set applied to every upload equally. The specific rules must be agreed before development of the Processing Engine begins (OQ-1, blocking).

### Error States

A contract that fails processing reaches `Failed` status. The queue displays this status. No retry mechanism is defined for MVP.

---

## 7. Key Architecture Decisions

| Decision | Choice | Rationale | Spec link |
|----------|--------|-----------|-----------|
| **Persistence layer** | SQLite (server-side) | Single-device MVP; no external DB; satisfies NFR-5 without browser storage limits; resolves OQ-6 | NFR-5, A-3, OQ-6 |
| **File storage** | Local `uploads/` folder | No cloud storage needed for MVP; file content is never read back (A-1) | A-3, A-1 |
| **Live updates** | HTTP polling (frontend) | Achieves NFR-2 3-second threshold; no WebSocket/SSE complexity for MVP; resolves OQ-7 | NFR-2, FR-3, OQ-7 |
| **Document intelligence** | Fully simulated | No real parsing; mock rules only; simplifies backend to pure data logic; consistent with A-1 and scope | A-1, FR-5, FR-6 |
| **No authentication** | Omitted | Single-user, local/demo deployment; consistent with A-2, A-6, and out-of-scope list | A-2, A-6 |
| **Client holds no durable state** | All state in SQLite | Simplifies session re-entry (FR-13/NFR-5); avoids split-brain between browser and server | FR-13, NFR-5 |
| **Processing triggered internally** | Engine polls SQLite for Pending | Keeps upload response fast; decouples upload from processing latency | NFR-4, NFR-1 |

---

## 8. Assumptions and Items for Human Review

### Carried forward from feature-spec.md

| # | Assumption |
|---|------------|
| A-1 | Mock findings are generated from predefined rules regardless of file content. No real document parsing. |
| A-2 | Single-user only. No authentication, session isolation, or concurrent-user handling. |
| A-3 | File storage is local to the application. No cloud object storage. |
| A-4 | PDF and DOCX only. Other formats are rejected. |
| A-5 | Deployment target is local or a simple cloud environment for demo use. |
| A-6 | No PII handling, encryption, or compliance controls for MVP. |

### Architecture-level items requiring human decision

| # | Item | Impact if unresolved | Priority |
|---|------|----------------------|----------|
| **AR-1** | OQ-1 (from spec): Which mock risk rules are predefined? (Candidates: indemnification, unlimited liability, auto-renewal, IP ownership, governing law.) | Processing Engine and finding schema cannot be designed until this is agreed. | 🔴 Blocking |
| **AR-2** | OQ-2 (from spec): Should the Processing Engine introduce a deliberate delay (e.g., 2–3 seconds) to simulate realistic async behavior? | Affects UX of the queue and whether the Pending → Processing → Complete transition is visible to users in practice. | Nice-to-have |
| **AR-3** | OQ-3 (from spec): Is there a maximum number of findings per report? | Affects finding schema and Report Viewer layout. | Nice-to-have |
| **AR-4** | OQ-4 (from spec): Single-status filter or multi-select filter on the queue? | Affects filter UI and Data API query design. | Nice-to-have |
| **AR-5** | Polling interval: 2-second polling is assumed here to satisfy NFR-2. If the product owner or engineering confirms a different interval, update this document. | Affects frontend polling logic and backend read load. | Engineering to confirm |
| **AR-6** | `Failed` contract behavior: Architecture defines that failed contracts show `Failed` status with no retry. Confirm this is acceptable for demo use. | Affects whether a retry or re-upload path needs to be designed. | Nice-to-have |
