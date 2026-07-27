# Pull Request Draft

**Title:** feat: Contract Risk Assessment Tool — MVP lab implementation

**Source branch:** `feature/contract-risk-assessment`  
**Target branch:** `main`  
**Repository:** https://github.com/Bharath-Meka-0058MR744/releaseContractRiskManagement

---

## Summary

Implements the Contract Risk Assessment Tool MVP as defined in the feature specification. This branch delivers the initial lab starting state for the AI Academy Module 3 (PDLC in Practice) engineering track, including the full project scaffold, delivery documentation, backend and frontend foundations, and validated unit tests for file upload validation.

---

## What's included

### Delivery documentation
- **Epic** (`delivery/epics/contract-risk-assessment-epic.md`) — problem statement, user requirements, and acceptance criteria for the full feature
- **Feature spec** (`delivery/specs/contract-risk-assessment/feature-spec.md`) — 13 functional requirements (FR-1–FR-13) and 6 non-functional requirements (NFR-1–NFR-6) with Gherkin acceptance criteria
- **Architecture, design, plan, tasks, unit test scenarios, and testing summary** under `delivery/specs/contract-risk-assessment/`

### Backend (Node.js + SQLite)
- `backend/server.js` — Express server entry point
- `backend/handlers/uploadHandler.js` — multipart file upload handler
- `backend/handlers/uploadValidation.js` — pure validation module (MIME type, file size); **100% line/branch/function coverage**
- `backend/tests/` — 9 server-side unit test scenarios, all passing

### Frontend (React + Vite)
- `frontend/src/pages/contracts/UploadUI.jsx` — contract upload UI with inline validation (`validateFile` export)
- `frontend/src/__tests__/uploadValidation.test.js` — 9 client-side unit test scenarios, all passing

---

## Test coverage

| Layer | Module | Lines | Branches | Functions |
|-------|--------|-------|----------|-----------|
| Backend | `uploadValidation.js` | 100% | 100% | 100% |
| Frontend | `validateFile` / `MAX_FILE_BYTES` exports | 100% | 100% | 100% |

**30 assertions passing** across both suites (19 server + 11 client).

---

## Scope notes

This PR covers **FR-1 and NFR-3** (file upload and validation) in full. The following are intentionally deferred to subsequent slices:
- Risk report generation (FR-5 – FR-7)
- Finding review actions and comments (FR-9 – FR-12)
- Queue filtering and live status transitions (FR-3, FR-4)
- Session persistence (FR-13, NFR-5)

See `delivery/specs/contract-risk-assessment/testing-summary.md` for the full coverage report and recommended next testing steps.

---

## Reviewer checklist

- [ ] Review `uploadValidation.js` (backend) and `UploadUI.jsx` (frontend) for correctness of MIME-type and file-size validation logic
- [ ] Verify unit tests cover the boundary case (exactly 10 MB) on both layers
- [ ] Confirm delivery docs in `delivery/specs/contract-risk-assessment/` accurately reflect the implemented scope
- [ ] Note open blocking questions (OQ-1, OQ-6, OQ-7 in feature spec) that must be resolved before the next implementation slice
