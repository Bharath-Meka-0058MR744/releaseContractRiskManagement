# Build Tasks: Upload → Save → Queue → Return Status

**Feature:** Contract Risk Assessment Tool
**Slice (backend):** Upload contract → save locally → create SQLite queue record → return processing status
**Slice (frontend):** Contract upload page → file selection and validation feedback → submit to `POST /contracts` → show job ID and processing status in the queue
**Derived from:** `feature-spec.md` · `architecture.md` · `design.md` · `plan.md`
**Status:** Draft
**Last updated:** 2025-07-15

---

## Scope of This Task File

### Backend slice

This file covers the single backend slice that handles the full server-side upload path:

1. Receive and validate the multipart file upload
2. Write the file to local storage
3. Insert a `Pending` contract record into SQLite
4. Return the new contract record to the client

Backend tasks stop at the point where the Upload Handler writes `Pending` to SQLite and returns a response. The Processing Engine, Data API read endpoints, report generation, finding review, and deployment are not included.

### Frontend slice

This file also covers the single frontend slice that spans:

1. File selection using the Upload UI
2. Client-side validation feedback (type and size) before any network request
3. Multipart `POST /contracts` submission with visible progress feedback
4. Receiving the contract record response (job ID and `Pending` status)
5. Rendering the new contract row in the Contract Queue UI with live status polling

---

## Tasks

---

### TASK-001 — Create the `contracts` table in SQLite

**Source reference:** `design.md §2.1` — Contract entity attributes; `plan.md §5` — Contract entity row; `architecture.md §4.7`

**Implementation notes:**

Create the database initialisation script (or module) that runs on server start and ensures the `contracts` table exists. The table must be created with `CREATE TABLE IF NOT EXISTS` so re-runs are safe.

Required columns, derived from `design.md §2.1`:

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `TEXT` | `PRIMARY KEY` — use a stable unique identifier (e.g., UUID v4) |
| `filename` | `TEXT` | `NOT NULL` — original filename as submitted |
| `upload_timestamp` | `TEXT` | `NOT NULL` — ISO 8601 string at the moment of upload receipt |
| `status` | `TEXT` | `NOT NULL` — initial value is always `'Pending'` |
| `file_path` | `TEXT` | `NOT NULL` — resolved path to the stored file in `uploads/` |

No foreign keys are required for this task. The `reports`, `findings`, `decisions`, and `comments` tables are out of scope.

**Expected output:**  
A database initialisation module (e.g., `db/init.js`) that:
- Opens or creates the SQLite file on first run
- Creates the `contracts` table with the schema above if it does not already exist
- Exports a database connection for use by other modules

**Completion criteria:**
- Running the module twice in sequence produces no error and no duplicate table
- The table schema matches the column definitions above exactly (no extra columns, no missing columns)
- The module is importable by the Upload Handler

**Dependencies:** None

---

### TASK-002 — Create the `uploads/` directory and file-naming convention

**Source reference:** `architecture.md §4.8` — Local File Storage boundary; `plan.md §3` — Local File Storage row; `design.md §2.1` — `file_path` attribute

**Implementation notes:**

The `uploads/` folder must exist before any file write is attempted. Create it on server start (alongside database initialisation) using `fs.mkdirSync` with `{ recursive: true }` so the call is idempotent.

Define the internal naming convention for stored files. The original filename must not be used verbatim as the stored filename because:
- Duplicate filenames from different uploads must be stored separately (`design.md §2.3` — duplicate filenames are not rejected)
- Filenames from the browser may contain characters unsafe for the filesystem

Derive the stored filename from the contract's `id` plus the validated file extension (`.pdf` or `.docx`). Example: `<uuid>.pdf`. Store the full resolved path in `file_path` (e.g., `uploads/<uuid>.pdf`).

The file is written once and never read back for MVP (`architecture.md §4.8`).

**Expected output:**  
- A startup routine that creates `uploads/` if absent
- A utility function `storedFilename(id, extension)` (or equivalent) that derives the stored filename from the contract ID and file extension

**Completion criteria:**
- Server start creates `uploads/` when the folder does not exist
- Server start is idempotent when `uploads/` already exists
- Two uploads with the same original filename produce two distinct files in `uploads/`
- The utility function is used consistently inside the Upload Handler (TASK-004)

**Dependencies:** None (can be built in parallel with TASK-001)

---

### TASK-003 — Configure server-side file upload parsing (multipart)

**Source reference:** `plan.md §4` — `POST /contracts` (multipart); `architecture.md §4.4` — Upload Handler accepts multipart POST

**Implementation notes:**

Wire a multipart body parser to the Node.js server so the Upload Handler can receive the binary file stream. Use a library compatible with the chosen framework (e.g., `multer` for Express, or `busboy` for a raw Node.js server).

Configure the parser with the following limits, derived from `design.md §2.3`:
- Maximum file size: **10,485,760 bytes** (10 MB) — the parser should enforce this at the transport layer so oversized uploads are rejected before they are fully buffered
- Expected field name for the file: a single agreed field (e.g., `file`) — document this as a constant that the frontend must match

Do not write the file to disk inside the multipart parser at this stage. Receive the file buffer or stream in memory (or as a temp file) and pass control to the Upload Handler for validation and final write. This keeps validation logic in one place (`architecture.md §4.4`).

**Expected output:**  
- Multipart middleware registered on the route that will handle `POST /contracts`
- Maximum file-size limit enforced at the parser level
- The received file data (buffer, stream, or temp-file path) available to the Upload Handler middleware/function

**Completion criteria:**
- A `POST /contracts` request with a valid multipart body reaches the Upload Handler without error
- A request with a body larger than 10 MB is rejected at the parser level with a 4xx response before the Upload Handler logic runs
- Parser configuration (field name, size limit) is expressed as named constants, not magic literals

**Dependencies:** None (can be built in parallel with TASK-001 and TASK-002)

---

### TASK-004 — Implement Upload Handler: validation, file write, SQLite insert, response

**Source reference:** `architecture.md §4.4`; `plan.md §3` — Upload Handler row; `design.md §2.3` (validation rules), `design.md §2.4` (upload error handling), `design.md §2.2` (status model — initial `Pending` assignment)

**Implementation notes:**

This task implements the full body of the Upload Handler. It executes in sequence:

**Step 1 — Server-side MIME-type validation** (`design.md §2.3 — File type`):
- Accept only `application/pdf` and `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- Inspect the MIME type reported by the multipart parser
- If the type is not in the accepted list, return a 4xx response with an error message identifying the unsupported format — do not proceed to file write
- This check applies even if client-side validation already ran (`architecture.md §4.4`)

**Step 2 — Server-side size validation** (`design.md §2.3 — File size`):
- Reject files larger than 10,485,760 bytes
- If the multipart parser enforces this upstream (TASK-003), the handler may trust that rejection; however, it should also verify the received size explicitly as a defence-in-depth check
- If the size exceeds the limit, return a 4xx response indicating the file exceeds the maximum supported size

**Step 3 — Write file to `uploads/`** (`architecture.md §4.8`; `design.md §2.4 — Upload errors`):
- Derive the stored filename using the convention from TASK-002 (`<id>.pdf` or `<id>.docx`)
- Write the file buffer to `uploads/<id>.<ext>`
- If the write fails, return a 5xx response — do not attempt the SQLite insert

**Step 4 — Insert contract record into SQLite** (`design.md §2.1 — Contract entity`; `design.md §2.2 — Status model`):
- Generate a new `id` (UUID v4 or equivalent)
- Set `status` to `'Pending'`
- Set `upload_timestamp` to the current time as an ISO 8601 string
- Set `filename` to the original filename as received from the multipart request
- Set `file_path` to the resolved path written in Step 3
- If the insert fails after the file has been written, do not attempt to delete the orphaned file — this is an acceptable known gap for MVP (`design.md §2.4`; `plan.md §7`)
- Return a 5xx response if the insert fails

**Step 5 — Return contract record**:
- On success, return HTTP `201 Created`
- Response body: the full contract record (`id`, `filename`, `upload_timestamp`, `status`, `file_path`)
- No other processing is triggered from this handler (`architecture.md §4.4` — the Upload Handler does not trigger the Processing Engine)

**Expected output:**  
A single route handler function registered at `POST /contracts` that executes all five steps above and responds with the new contract record on success or an appropriate error response on failure.

**Completion criteria:**
- `POST /contracts` with a valid PDF ≤ 10 MB returns `201` with a contract record containing `id`, `filename`, `upload_timestamp`, `status: "Pending"`, and `file_path`
- The file exists on disk at the path returned in `file_path`
- A contract row exists in SQLite matching the returned record
- `POST /contracts` with an unsupported MIME type returns a 4xx with an error message identifying the unsupported format (matching the requirement in `feature-spec.md §6 — FR-1 acceptance criteria`)
- `POST /contracts` with a file over 10 MB returns a 4xx with a message indicating the file exceeds the maximum supported size (matching `feature-spec.md §6 — FR-1 acceptance criteria`)
- Two uploads with the same filename create two separate rows in SQLite and two separate files in `uploads/`
- A file-write failure returns a 5xx and leaves no contract record in SQLite
- An SQLite-insert failure returns a 5xx (file may be left as an orphan — this is acceptable)
- The handler does not call or trigger the Processing Engine

**Dependencies:** TASK-001, TASK-002, TASK-003

---

### TASK-005 — Verify end-to-end upload path with manual tests

**Source reference:** `feature-spec.md §6 — FR-1 acceptance criteria`; `design.md §2.3`, `§2.4`

**Implementation notes:**

Execute the following manual test cases against the running server to confirm the upload slice is complete before any dependent work begins. No test framework is required — use `curl` or a REST client (e.g., Postman, HTTPie).

| # | Test case | Expected result |
|---|-----------|----------------|
| T1 | `POST /contracts` with a valid PDF ≤ 10 MB | `201`; response body contains `id`, `filename`, `upload_timestamp`, `status: "Pending"`, `file_path`; file exists on disk; row exists in SQLite |
| T2 | `POST /contracts` with a valid DOCX ≤ 10 MB | Same as T1 |
| T3 | `POST /contracts` with a `.txt` file | 4xx; error message identifies unsupported format |
| T4 | `POST /contracts` with a PDF renamed to `.docx` (MIME type mismatch) | 4xx; server-side validation catches it regardless of extension |
| T5 | `POST /contracts` with a file over 10 MB | 4xx; error message states file exceeds maximum size |
| T6 | Two uploads of a file with the same name | Two separate rows in SQLite; two separate files in `uploads/`; each row has a distinct `id` |
| T7 | Server restart after a successful upload | Row still present in SQLite; file still present in `uploads/` |

Document the actual result for each test case. Any failure must be resolved before this task is marked complete.

**Expected output:**  
A brief test record (in a comment, a note, or a dedicated test file) showing the actual response for each test case above.

**Completion criteria:**
- All seven test cases pass with the expected result
- No test case produces an unhandled exception or a `500` response in a success path

**Dependencies:** TASK-001, TASK-002, TASK-003, TASK-004

---

## Task Summary

### Backend tasks

| Task ID | Title | Depends on |
|---------|-------|------------|
| TASK-001 | Create the `contracts` table in SQLite | — |
| TASK-002 | Create the `uploads/` directory and file-naming convention | — |
| TASK-003 | Configure server-side file upload parsing (multipart) | — |
| TASK-004 | Implement Upload Handler: validation, file write, SQLite insert, response | TASK-001, TASK-002, TASK-003 |
| TASK-005 | Verify end-to-end upload path with manual tests | TASK-001–004 |

TASK-001, TASK-002, and TASK-003 have no interdependencies and can be built in parallel. TASK-004 requires all three to be complete. TASK-005 is the exit gate for the backend slice.

### Frontend tasks

| Task ID | Title | Depends on |
|---------|-------|------------|
| TASK-FE-001 | Scaffold the Upload UI component with file input and field name constant | TASK-003 (field name constant) |
| TASK-FE-002 | Implement client-side file-type and file-size validation with inline error messages | TASK-FE-001 |
| TASK-FE-003 | Implement upload submission: multipart POST, progress feedback, and response handling | TASK-004, TASK-FE-002 |
| TASK-FE-004 | Scaffold the Contract Queue UI and render the initial contract row on upload success | TASK-FE-003 |
| TASK-FE-005 | Implement queue polling loop and live status rendering | TASK-FE-004 |
| TASK-FE-006 | Verify end-to-end frontend upload slice with manual browser tests | TASK-FE-001–005 |

TASK-FE-001 can begin once the field name constant from TASK-003 is published. TASK-FE-002 is independent of the backend and can be built in parallel with TASK-004. TASK-FE-003 requires the Upload Handler (TASK-004) to be running. TASK-FE-004 and TASK-FE-005 layer in queue behaviour progressively. TASK-FE-006 is the exit gate for the frontend slice.

---

## Frontend Tasks

---

### TASK-FE-001 — Scaffold the Upload UI component with file input and field name constant

**Source reference:** `architecture.md §4.1`; `plan.md §3` — Upload UI row; `design.md §1.2` step 1; `plan.md §4` — `POST /contracts` field name

**Implementation notes:**

Create the React component that owns the contract upload interaction. At this stage the component only needs to render the file input control and hold no validation or submission logic — those are added in TASK-FE-002 and TASK-FE-003.

Structure:

- A single `<input type="file">` element. Set `accept=".pdf,.docx"` as a browser-hint attribute (this is a UX hint only; the authoritative type check is implemented in TASK-FE-002 against the MIME type, not the extension).
- A submit control (button) labelled clearly (e.g., "Upload contract"). Disabled until a file is selected; enabled state is added in TASK-FE-002.
- A reserved area below the input for validation error messages and upload status feedback — empty at this stage.

Define a module-level constant for the multipart field name (e.g., `UPLOAD_FIELD_NAME = "file"`). This must match the field name configured in TASK-003. It is used by TASK-FE-003 when constructing the `FormData` object for the POST request. Coordinate with the backend task owner to confirm the agreed value before TASK-FE-003 is implemented.

The component does not need to be wired into any page route at this stage; it can be rendered in isolation for review.

**Expected output:**

- A React component file (e.g., `UploadUI.jsx` or `UploadUI.tsx`) containing:
  - The file input with `accept` hint
  - A disabled submit button
  - An empty feedback area placeholder
  - The `UPLOAD_FIELD_NAME` constant exported from the module

**Completion criteria:**

- The component renders without errors in the browser
- The file input accepts user file selection (native OS file picker opens on click)
- The `accept` attribute is set to `.pdf,.docx`
- The submit button is present and visually disabled before a file is selected
- `UPLOAD_FIELD_NAME` is exported and matches the value configured in TASK-003

**Dependencies:** TASK-003 (for the agreed field name constant — can be coordinated before TASK-003 is complete if the value is agreed upfront)

---

### TASK-FE-002 — Implement client-side file-type and file-size validation with inline error messages

**Source reference:** `architecture.md §4.1`; `design.md §2.3` — Validation Rules (file type, file size, timing constraint); `design.md §2.4` — Upload errors; `feature-spec.md §6 — FR-1 acceptance criteria`; `plan.md §6` — Dual-layer validation decision

**Implementation notes:**

Add client-side validation to the Upload UI component from TASK-FE-001. Validation runs when the user selects a file (on `change` event of the file input) so that errors are surfaced before the user clicks submit — satisfying the 2-second feedback requirement (NFR-4) without waiting for a network response.

**File-type check** (`design.md §2.3 — File type`):

- Read the MIME type of the selected file from `file.type`
- Accept only `application/pdf` and `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- If the MIME type is not in the accepted list, display an inline error in the feedback area: communicate that the format is not supported and that only PDF and DOCX are accepted
- Do not enable the submit button when the type is invalid

**File-size check** (`design.md §2.3 — File size`):

- Read the byte size from `file.size`
- The maximum accepted size is `10,485,760` bytes (10 MB). Express this as a named constant (e.g., `MAX_FILE_BYTES`)
- If the file exceeds the limit, display an inline error in the feedback area: communicate that the file exceeds the maximum supported size
- Do not enable the submit button when the size is exceeded

**Submit button state:**

- Enable the submit button only when a file is selected and both checks pass
- Clear any previously displayed error when a new valid file is selected

**Error display rules** (`design.md §2.4 — Upload errors`):

- Show one error at a time in the feedback area; if both type and size fail (theoretically possible), type takes precedence
- Errors are displayed inline within the component — no modal, no toast
- When no error is present and no file is selected, the feedback area is empty

**Timing note** (`design.md §2.3 — Timing constraint`): client-side validation fires synchronously on file selection; the 2-second feedback threshold (NFR-4) is satisfied for invalid files without any network activity.

**Expected output:**

The Upload UI component from TASK-FE-001 updated with:

- File validation logic triggered on the `change` event
- `MAX_FILE_BYTES` constant (`10,485,760`)
- Inline error message for unsupported file type
- Inline error message for file exceeding maximum size
- Submit button that enables only when validation passes

**Completion criteria:**

- Selecting a valid PDF ≤ 10 MB: no error shown; submit button becomes enabled
- Selecting a valid DOCX ≤ 10 MB: no error shown; submit button becomes enabled
- Selecting a `.txt` file: inline error identifies the unsupported format; submit button stays disabled
- Selecting a file > 10 MB: inline error states the file exceeds the maximum size; submit button stays disabled
- Selecting a second valid file after an invalid one: error clears; submit button enables
- No network request is made for invalid files
- Both constant values (`MAX_FILE_BYTES`) are named constants, not magic literals

**Dependencies:** TASK-FE-001

---

### TASK-FE-003 — Implement upload submission: multipart POST, progress feedback, and response handling

**Source reference:** `architecture.md §4.1`, `§4.4`; `plan.md §4` — `POST /contracts` interface; `design.md §1.2` steps 2–3; `design.md §1.3` — Upload and Processing system flow; `design.md §2.3 — Timing constraint` (NFR-4); `design.md §2.4 — Upload errors`

**Implementation notes:**

Wire the submit button in the Upload UI to send the selected file to the backend and handle the response.

**Building the request:**

- Construct a `FormData` object with the selected file appended under the field name from `UPLOAD_FIELD_NAME` (TASK-FE-001)
- Send a `POST` request to `/contracts` with the `FormData` body. Do not set a `Content-Type` header manually — allow the browser to set the `multipart/form-data` boundary automatically
- Do not add any other fields or metadata to the request; the Upload Handler is authoritative for all server-side data

**Progress feedback** (`design.md §2.3 — Timing constraint`; NFR-4):

- Immediately upon submit (before the response arrives), update the feedback area to indicate the upload is in progress (e.g., a loading indicator or status text such as "Uploading…")
- Disable the submit button and the file input while the request is in flight to prevent duplicate submissions
- The first visible feedback change must occur within 2 seconds of the user clicking submit. Because the feedback is applied synchronously before the `fetch` call resolves, this threshold is satisfied regardless of network latency

**Success path** (`design.md §1.3`; `plan.md §5` — Contract entity):

- On HTTP `201 Created`, parse the response body as JSON
- The response contains: `id`, `filename`, `upload_timestamp`, `status` (`"Pending"`), `file_path`
- Pass the new contract record to the parent component or shared state so the Contract Queue UI (TASK-FE-004) can render it immediately without waiting for the next poll
- Clear the file input and reset the feedback area to its empty state
- Re-enable the file input and submit button (in disabled state — no file selected)

**Error paths** (`design.md §2.4 — Upload errors`):

| Condition | Response | User-facing behaviour |
|-----------|----------|-----------------------|
| Server rejects with 4xx (type or size mismatch detected server-side) | Parse error message from response body | Display the server error message inline in the feedback area |
| Network or server 5xx error | Non-2xx or fetch rejection | Display a generic error message (e.g., "Upload failed. Please try again.") |

In all error cases: re-enable the file input and submit button so the user can retry. Do not clear the file selection on error.

**Expected output:**

The Upload UI component from TASK-FE-002 updated with:

- `FormData`-based `POST /contracts` request using `UPLOAD_FIELD_NAME`
- Immediate "Uploading…" feedback state on submit
- Success handling: contract record passed to queue, input reset
- Error handling: inline error message displayed for 4xx and network/5xx failures

**Completion criteria:**

- Clicking submit sends a `POST /contracts` multipart request with the file under the correct field name
- The feedback area shows an in-progress indicator before the response arrives
- On `201` response: the returned contract record (`id`, `status: "Pending"`) is available to the queue component; the file input is cleared; the submit button returns to disabled
- On 4xx: the server error message is shown inline; the file input and submit button are re-enabled
- On network error: a generic retry message is shown inline; the file input and submit button are re-enabled
- No duplicate requests are possible while a request is in flight
- `UPLOAD_FIELD_NAME` is used from the constant — not a hardcoded string literal in the fetch call

**Dependencies:** TASK-FE-001, TASK-FE-002, TASK-004

---

### TASK-FE-004 — Scaffold the Contract Queue UI and render the initial contract row on upload success

**Source reference:** `architecture.md §4.2`; `plan.md §3` — Contract Queue UI row; `design.md §1.2` step 3; `design.md §1.3` — Queue UI renders new row; `design.md §2.1` — Contract entity attributes; `feature-spec.md §6 — FR-2 acceptance criteria`

**Implementation notes:**

Create the React component that displays the contract queue. At this stage, it only needs to render the contract record returned immediately from the upload response (TASK-FE-003) — the polling loop that reflects subsequent status transitions is added in TASK-FE-005.

**Component structure:**

- A list or table where each row represents one contract
- Each row renders three fields from the contract record (`design.md §2.1`):
  - `filename` — the original filename as submitted
  - `upload_timestamp` — formatted as a human-readable date/time string (e.g., locale date and time)
  - `status` — the current processing status (`Pending`, `Processing`, `Complete`, or `Failed`)
- No row-level action controls (e.g., "Open Report" link) are needed at this stage; those belong to the Report Viewer slice

**Initial data source:**

- Accept the contract record passed from the Upload UI (TASK-FE-003) on upload success and add it to the queue immediately as a `Pending` row
- This ensures the user sees the new row without waiting for the first poll interval, satisfying the intent of NFR-4 (visible feedback within 2 seconds of upload initiation)

**Empty state:**

- When no contracts have been uploaded in the current session and no poll data has arrived yet, render a clear empty state (e.g., "No contracts uploaded yet.")

**Expected output:**

- A React component file (e.g., `ContractQueueUI.jsx` or `ContractQueueUI.tsx`) that:
  - Accepts a list of contract records as props or reads from shared state
  - Renders one row per contract with `filename`, `upload_timestamp`, and `status`
  - Renders an empty state when the list is empty

**Completion criteria:**

- After a successful upload, the new contract row appears in the queue immediately (before any poll fires) with the correct `filename`, a formatted `upload_timestamp`, and `status: "Pending"`
- The empty state renders correctly when the contract list is empty
- Each row displays all three required fields with no missing or undefined values
- The component does not make any network requests at this stage (polling is TASK-FE-005)

**Dependencies:** TASK-FE-003

---

### TASK-FE-005 — Implement queue polling loop and live status rendering

**Source reference:** `architecture.md §4.2`, `§6` — Live Status Updates; `plan.md §4` — `GET /contracts` polling; `plan.md §6` — Live updates decision (~2 s interval); `design.md §1.3` — Queue UI polling loop; `design.md §1.5 — Status Transitions`; `feature-spec.md §6 — FR-3 acceptance criteria`; `architecture.md` AR-5 (polling interval to be confirmed by Engineering)

**Implementation notes:**

Add the HTTP polling loop to the Contract Queue UI component from TASK-FE-004 so that status transitions written by the Processing Engine are reflected in the queue within the 3-second threshold (NFR-2) without a manual page reload.

**Polling loop:**

- On component mount, start a polling loop that calls `GET /contracts` at approximately 2-second intervals (AR-5 — confirm the exact interval with Engineering before finalising; `plan.md §6` notes this is assumed to satisfy NFR-2)
- Each successful `GET /contracts` response returns the full current list of contracts; replace the displayed list with the response data on every poll cycle
- The contract record added immediately on upload success (TASK-FE-004) should be superseded by the poll data as soon as the first response arrives — the two sources should converge without duplication (match on `id`)

**Polling lifecycle** (`architecture.md §6`):

- The polling loop must stop when the component unmounts (clear the interval in a cleanup function) to prevent memory leaks and stale state updates
- Per the plan (`plan.md §3` — Contract Queue UI boundary): polling stops when a contract reaches a terminal state (`Complete` or `Failed`). For this slice, implement the stop condition at the contract level: once all visible contracts are in a terminal state, the interval can be cleared. If the queue is empty or all contracts are terminal, no active poll is needed

**Status display:**

- Render the `status` field for each row as received from the API: `Pending`, `Processing`, `Complete`, or `Failed`
- No status-specific colours, icons, or visual treatments are required for this task (those belong to the Report Viewer slice or a future styling pass)
- The status label must update in-place on the existing row when a poll response returns a changed status — the row must not flicker or re-order

**Error handling for the poll:**

- If a `GET /contracts` request fails (network error or non-2xx), do not update the displayed list and do not stop the polling loop — silently retry on the next interval
- No error message is shown to the user for a failed poll; the queue simply retains the last known state

**Expected output:**

The Contract Queue UI component from TASK-FE-004 updated with:

- A `setInterval`-based (or `useEffect`-with-cleanup equivalent) polling loop calling `GET /contracts` every ~2 seconds
- List replacement on each successful poll, deduplicating against `id`
- Polling stopped on unmount and when all contracts are terminal
- Silent retry on poll failure

**Completion criteria:**

- After upload, the queue row updates from `Pending` → `Processing` → `Complete` (or `Failed`) without a manual page reload
- Each status transition appears in the UI within 3 seconds of the backend writing the new status (NFR-2)
- Navigating away from the queue (unmounting the component) stops the polling loop — verified by confirming no further `GET /contracts` requests fire after unmount
- A poll failure does not crash the component or stop future polls
- The polling interval is expressed as a named constant (e.g., `POLL_INTERVAL_MS = 2000`), not a magic number
- AR-5 is noted as an open item: the interval value must be confirmed by Engineering before this task is marked complete

**Dependencies:** TASK-FE-004, TASK-004

---

### TASK-FE-006 — Verify end-to-end frontend upload slice with manual browser tests

**Source reference:** `feature-spec.md §6` — FR-1, FR-2, FR-3 acceptance criteria; `design.md §2.3`, `§2.4`; `plan.md §2` — Technical Context

**Implementation notes:**

Execute the following manual browser test cases against the running full stack (frontend + backend) to confirm the frontend upload slice is complete. No automated test framework is required.

| # | Test case | Expected result |
|---|-----------|----------------|
| T1 | Select a valid PDF ≤ 10 MB and click submit | No validation error; "Uploading…" feedback appears; on response, the file row appears in the queue with correct `filename`, `upload_timestamp`, and `status: "Pending"` |
| T2 | Select a valid DOCX ≤ 10 MB and click submit | Same as T1 |
| T3 | Select a `.txt` file | Inline error identifies unsupported format; submit button stays disabled; no network request sent |
| T4 | Select a file > 10 MB | Inline error states file exceeds maximum size; submit button stays disabled; no network request sent |
| T5 | Select an invalid file then select a valid file | First error clears; submit button enables; upload succeeds |
| T6 | Upload a valid file; observe the queue over ~10 seconds | Queue row transitions from `Pending` → `Processing` → `Complete` without a page reload; each transition appears within 3 seconds |
| T7 | Upload a file; navigate away from the queue and back | No duplicate rows; polling restarts on re-mount; last known status is shown |
| T8 | Reload the browser after a successful upload | Page re-mounts; the first poll response restores the queue with the previously uploaded contract still present |
| T9 | Upload two files with the same filename | Two separate rows appear in the queue, each with a distinct `id` |
| T10 | Click submit while an upload is already in flight | No second request is sent; submit button and file input remain disabled until the first request resolves |

Document the actual result for each test case. Any failure must be resolved before this task is marked complete.

**Expected output:**

A brief test record (in a comment, a note, or a dedicated test file) showing the actual result for each test case above.

**Completion criteria:**

- All ten test cases pass with the expected result
- No test case produces an unhandled JavaScript error or a broken UI state
- The frontend slice is considered done when TASK-FE-006 passes cleanly on top of a passing TASK-005 (backend exit gate)

**Dependencies:** TASK-FE-001, TASK-FE-002, TASK-FE-003, TASK-FE-004, TASK-FE-005
