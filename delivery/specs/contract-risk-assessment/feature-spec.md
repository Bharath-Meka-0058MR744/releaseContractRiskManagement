# Feature Specification: Contract Risk Assessment Tool

**Epic source:** `delivery/epics/contract-risk-assessment-epic.md`
**Status:** Refined
**Last updated:** 2025-07-15

---

## 1. Goal and Expected Outcome

Provide sales and legal desk users with a fast, consistent first-pass risk assessment on customer contracts. A user uploads a contract file, the system generates a structured risk report with ranked findings, and the user records their review decisions against each finding. All uploads, reports, and decisions are durable across sessions.

**Success looks like:** A user can go from uploading a contract to having a reviewed, annotated risk report — with all decisions persisted — without leaving the application or refreshing the page.

---

## 2. Target Users and Scenarios

### Primary persona: Sales / Legal Desk User

| Scenario | Description |
|----------|-------------|
| **Initial submission** | User has a customer contract (PDF or DOCX) and needs a quick risk read before a deal progresses. They upload the file and wait for processing to complete. |
| **Queue monitoring** | User has submitted one or more contracts and wants to track which are still processing and which have reports ready. |
| **Risk review** | User opens a completed report, reads the overall risk level and summary, then works through each finding ranked by severity. |
| **Finding triage** | User marks each finding as accepted, overridden, or reviewed, updates decisions as their understanding evolves, and adds comments to document rationale. |
| **Returning session** | User closes the browser and returns later; all previously uploaded contracts, reports, and review decisions are still present. |

---

## 3. Scope and Out of Scope

### In scope

- Upload of PDF and DOCX contract files
- Contract queue with per-file status tracking and filtering
- Simulated risk report generation (mock rules, no real document parsing or AI)
- Risk report display: overall risk level, summary, ranked findings
- Per-finding review actions: accept, override, reviewed (editable after initial selection)
- Per-finding comments (create and update)
- Persistence of all uploads, reports, decisions, and comments across page refreshes and sessions

### Out of scope (MVP)

- Real PDF/DOCX content parsing
- AI or external API integration
- Authentication, user accounts, or RBAC
- Multiple concurrent users or shared queues
- Queue sorting (flat filtered list only)
- Bulk actions on findings
- Report export or printing
- Email or notification delivery
- PII handling, encryption, or compliance controls

---

## 4. Functional Requirements

Each requirement is labeled **FR-N** and is observable through the user interface alone.

| ID | Requirement |
|----|-------------|
| **FR-1** | The system accepts a user-selected PDF or DOCX file and saves it so it is retrievable after a page refresh. |
| **FR-2** | The contract queue displays every uploaded contract with its file name, upload timestamp, and current processing status. |
| **FR-3** | Processing status transitions from *Pending* to *Processing* to *Complete* (or *Failed*) without requiring a manual page reload. |
| **FR-4** | The contract queue can be filtered by processing status so that only contracts matching the selected status are shown. |
| **FR-5** | The system generates a risk report for each successfully processed contract. The report contains: an overall risk level (e.g., High / Medium / Low), a short plain-language summary, and a list of findings ranked by severity (highest first). |
| **FR-6** | Each finding in a report displays: a severity label, a short explanation, and a reference to a simulated contract section. |
| **FR-7** | High-risk findings are visually distinct from medium- and low-risk findings within the report. |
| **FR-8** | A user can open the risk report for any *Complete* contract directly from the queue. |
| **FR-9** | A user can mark any finding with one of three statuses: *Accepted*, *Overridden*, or *Reviewed*. |
| **FR-10** | A user can change a finding's status after it has already been set (status is not locked on first selection). |
| **FR-11** | A user can add a text comment to any finding. |
| **FR-12** | A user can update a previously saved comment on a finding. |
| **FR-13** | All review decisions (finding status and comments) persist across page refreshes and return sessions. |

---

## 5. Non-Functional Requirements

| ID | Requirement | Measurable Threshold |
|----|-------------|----------------------|
| **NFR-1** | Report generation latency | A risk report appears as *Complete* within **10 seconds** of upload for any file within the supported size range. |
| **NFR-2** | Status update without reload | Processing status transitions are reflected in the queue within **3 seconds** of the transition occurring, without the user refreshing the page. |
| **NFR-3** | Supported file size | Files up to **10 MB** are accepted without error. |
| **NFR-4** | Upload feedback | The UI provides visible feedback (e.g., progress indicator or status change) within **2 seconds** of the user initiating an upload. |
| **NFR-5** | Persistence durability | Uploaded files, reports, decisions, and comments survive a full browser close-and-reopen on the same device, using browser-native storage (localStorage or IndexedDB); verified by closing the tab, reopening the application URL, and confirming all data is present. |
| **NFR-6** | Filter responsiveness | Applying a queue filter produces updated results within **1 second** with up to 50 contracts in the queue. |

---

## 6. Acceptance Criteria

### FR-1 — File upload and persistence

```
Given a user selects a PDF or DOCX file and submits the upload form
When the upload completes
Then the file appears in the contract queue
And after the user refreshes the page, the file is still present in the queue
```

```
Given a user selects a file type other than PDF or DOCX
When they attempt to upload
Then the system rejects the file and displays an error message identifying the unsupported format
```

```
Given a user selects a file larger than 10 MB
When they attempt to upload
Then the system rejects the file and displays an error message indicating the file exceeds the maximum supported size
```

---

### FR-2 — Queue display

```
Given one or more contracts have been uploaded
When the user views the contract queue
Then each entry shows the file name, upload timestamp, and current processing status
```

---

### FR-3 — Live status transitions

```
Given a contract has been uploaded and is in Pending status
When the system begins and then completes processing
Then the queue reflects the status change from Pending → Processing → Complete
And this happens without the user manually refreshing the page
And each status transition is reflected within 3 seconds of occurring
```

---

### FR-4 — Queue filtering

```
Given the contract queue contains contracts in multiple statuses
When the user applies a filter for a specific status (e.g., "Complete")
Then only contracts with that status are displayed
And contracts with other statuses are hidden
```

```
Given a filter is active
When the user clears or changes the filter
Then the queue updates to reflect the new filter state
```

---

### FR-5 & FR-6 — Risk report content

```
Given a contract has reached Complete status
When the user opens the risk report
Then the report displays an overall risk level, a plain-language summary, and a list of findings
And each finding shows a severity label, a short explanation, and a simulated contract section reference
And findings are ordered from highest to lowest severity
```

---

### FR-7 — High-risk visual distinction

```
Given a report contains at least one High-severity finding
When the user views the report
Then High-severity findings are visually distinguishable from Medium and Low findings
  (e.g., via a different color, badge, or icon) without requiring additional user interaction
```

```
Given a report contains no High-severity findings
When the user views the report
Then no High-severity visual styling is applied to any finding
```

---

### FR-8 — Open report from queue

```
Given a contract has Complete status in the queue
When the user clicks to open its report
Then the risk report for that contract is displayed
```

---

### FR-9 & FR-10 — Finding status (settable and editable)

```
Given the user is viewing a risk report
When the user marks a finding as Accepted, Overridden, or Reviewed
Then the finding displays the selected status
```

```
Given a finding already has a status set (e.g., Accepted)
When the user selects a different status (e.g., Overridden)
Then the finding displays the new status
And the previous status is no longer shown as active
```

---

### FR-11 & FR-12 — Finding comments (create and update)

```
Given the user is viewing a finding
When the user enters a comment and saves it
Then the comment is displayed on that finding
```

```
Given a finding already has a saved comment
When the user edits the comment text and saves
Then the finding displays the updated comment text
```

---

### FR-13 — Decision persistence across sessions

```
Given the user has set statuses and added comments to findings in a report
When the user closes the browser and reopens the application
Then all previously saved statuses and comments are still present on the correct findings
```

---

## 7. Assumptions and Open Questions

### Assumptions

| # | Assumption |
|---|------------|
| A-1 | Document intelligence is simulated; no real PDF/DOCX content is parsed. Mock risk findings are generated from predefined rules regardless of file content. |
| A-2 | The application is single-user; no authentication, session isolation, or concurrent-user handling is required. |
| A-3 | File storage is local to the application server/folder. No cloud object storage is required. |
| A-4 | Supported file formats are PDF and DOCX only. Other formats (e.g., .txt, .doc) are out of scope. |
| A-5 | The deployment target is local or a simple cloud environment sufficient for demo use. |
| A-6 | No PII handling, encryption, or compliance controls are required for MVP. |

### Open Questions

| # | Question | Owner | Priority |
|---|----------|-------|----------|
| OQ-1 | What specific mock risk rules should be predefined for the demo? (Candidates: indemnification clause, unlimited liability, auto-renewal, IP ownership, governing law.) **Must be resolved before any development begins on FR-5 / FR-6 — the finding schema cannot be designed without this.** | *[Product Owner]* | 🔴 Blocking |
| OQ-2 | Is a deliberate processing delay (e.g., 2–3 second animation) desirable to simulate realistic async behavior, or should processing be near-instant? | *[Product Owner]* | Nice-to-have |
| OQ-3 | What is the maximum number of findings a single report should display? Is there a cap, or are all mock findings always shown? | *[Product Owner]* | Nice-to-have |
| OQ-4 | Should the queue filter support multi-select (e.g., Pending + Processing simultaneously), or single-status selection only? | *[Product Owner]* | Nice-to-have |
| OQ-5 | Is there a maximum file size beyond which the system should reject the upload? (NFR-3 proposes 10 MB as a default.) | *[Product Owner / Engineering]* | Nice-to-have |
| OQ-6 | What storage mechanism is used for review decisions and comments — browser localStorage, IndexedDB, or server-side (e.g., SQLite)? This affects NFR-5 verification and the architecture approach. | *[Engineering]* | 🔴 Blocking |
| OQ-7 | How does the queue reflect live status updates — polling interval or push (WebSocket / SSE)? This affects feasibility of the NFR-2 3-second threshold and must be decided before backend design. | *[Engineering]* | 🔴 Blocking |
