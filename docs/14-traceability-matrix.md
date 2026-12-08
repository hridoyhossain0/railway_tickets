# 14 — Requirements Traceability Matrix and Cross-Phase Audit

**Status:** Complete
**Scope:** Documentation only. No application code, no dates, no capacity assumptions.
**Audited:** Phase A (`docs/01`–`docs/07`) and Phase B (`docs/08`–`docs/13`), plus `docs/openapi.yaml` and `docs/PROJECT-CONTEXT.md`.
**Baseline:** 48 functional requirements, 16 non-functional requirements, 32 use cases, 302 acceptance criteria, 36 epics, 148 story points, 8 sprint slots, 12 milestones, 9 releases.

---

## 0. Purpose, Method, and Conventions

### 0.1 Purpose

This document answers five questions for every approved requirement:

1. Which use case(s) express it?
2. Which acceptance criteria prove it?
3. Which epic/task owns it?
4. Which sprint slot and milestone close it?
5. How is it verified?

It then records what does **not** trace cleanly: requirements without tasks, tasks without requirements, missing criteria, uncovered security/edge cases, dependency conflicts, and duplicate or out-of-scope work. Nothing in this document adds scope.

### 0.2 Phase definitions used

| Phase | Documents | Role |
|---|---|---|
| Phase A | `docs/01`–`docs/05`, `docs/07` | Requirements, architecture, data model, database design, API, UI |
| Phase B | `docs/08`–`docs/13` | Use cases, acceptance criteria, backlog, dependencies, sprints, milestones |
| Contract | `docs/openapi.yaml`, `docs/PROJECT-CONTEXT.md` | Route/payload truth and service ownership |

> `docs/06` does not exist in the repository and is not referenced by any document. Phase A therefore contains six files. This is a numbering gap, not a missing deliverable that is cited elsewhere.

### 0.3 Method

- Requirement IDs were extracted from `docs/01` tables (48 FR, 16 NFR).
- Acceptance criteria were extracted from `docs/09` by ID prefix (`AC-<GROUP>-<n>.<m>` → `FR-<GROUP>-<n>`); all 302 definitions were checked for numbering gaps, duplicates, and tag coverage.
- Use-case links were taken from the `docs/08` §6 traceability table and range-expanded.
- Epic links were taken from each `docs/10` epic's **Related FR** field and range-expanded. Verification/process epics (STY-32…STY-35) are reported separately so they do not mask a missing feature epic.
- Sprint slots come from `docs/12` §2; milestones from `docs/13` §3.
- Endpoint references in planning documents were diffed against the 42 paths in `docs/openapi.yaml`.

### 0.4 Status and marker legend

| Marker | Meaning |
|---|---|
| ✅ | Traced and allocated to an approved epic, sprint slot, and milestone |
| ⚠️ | Traced with a caveat (partial allocation, implied link, or weak criterion) |
| ⛔ | No approved owner: requirement or task does not trace |
| `*` | Conditional on approval of a provisional gap-filler (G-1…G-5); excluded from 148 SP |
| `open` | No approved epic; blocks or weakens a demonstrable MVP |
| `<sup>g1…g5</sup>` | Maps to gap register G-1…G-5 (§5.1) |
| `<sup>m1</sup>` | Backlog metadata defect (§5.3) |
| `<sup>n9</sup>` | Acceptance-criteria allocation defect (see `docs/13` N-9) |
| `<sup>r4</sup>` | Implicit coverage recorded in `docs/12` R-4 |

### 0.5 Verification-method vocabulary

| Method | Evidence expected |
|---|---|
| API | HTTP-level automated tests for success, validation, and error paths |
| Integration | Cross-service or worker/IPN integration tests |
| Concurrency | Named scenario from the `docs/09` §9 matrix (C-1…C-18) |
| DB | Schema, index, uniqueness, and transaction-atomicity assertions |
| Contract | OpenAPI lint/diff and gateway-to-service contract tests |
| Security | Negative authorization, secret-handling, redaction, and rate-limit tests |
| UI | Browser-level test of the approved UI specification |
| Demo | Scripted milestone demonstration (API-level unless UI tickets exist) |

### 0.6 What this document does not do

- It does not assert team size, velocity, start date, or calendar duration.
- Sprint numbers are **ordered slots**, not calendar commitments.
- It does not silently change an approved requirement. Safe planning-text fixes are listed in §6; requirement-level changes are raised as decisions in §7.

---

## 1. Summary Dashboard

| Measure | Covered | Total | Verdict |
|---|---:|---:|---|
| Functional requirements with a use case | 48 | 48 | ✅ |
| Functional requirements with ≥1 acceptance criterion | 48 | 48 | ✅ |
| Acceptance-criteria definitions | 302 | 302 | ✅ no numbering holes, no duplicate IDs |
| Functional requirements with an explicit approved epic link | 40 | 48 | ⚠️ 8 missing (2 true gaps, 6 acknowledged implicit in `docs/12` R-4) |
| Functional requirements with a complete epic/sprint/milestone trace | 44 | 48 | ⚠️ 4 partial or conditional |
| Non-functional requirements with a dedicated AC | 5 | 16 | ⛔ NFR-6, 7, 8, 12, 13 only |
| Non-functional requirements partially covered by cross-cutting AC | 8 | 16 | ⚠️ NFR-3, 4, 5, 9, 10, 11, 15, 16 |
| Non-functional requirements with no AC at all | 3 | 16 | ⛔ NFR-1, 2, 14 |
| Epics mapping to an FR/NFR/AC | 34 | 36 | ⚠️ 2 process/infra epics trace to no requirement |
| Epics mapping to a sprint slot | 36 | 36 | ✅ |
| Epics mapping to exactly one milestone | 36 | 36 | ✅ |
| Approved story points allocated to milestones | 148 | 148 | ✅ |
| Use cases covered by the approved backlog | 27 | 32 | ⛔ 5 provisional (UC-P-04, UC-O-07…O-10) |
| Essential unowned requirements | 2 | — | ⛔ G-1 publish, G-2 operator cancel |
| P1 blockers | 2 | — | ⛔ F-1, F-2 |

### 1.1 Headline verdict

- The **backlog arithmetic is sound**: 36 epics, 148 SP, and 12 milestones reconcile exactly; no epic or point is double-counted across milestones.
- The **requirement arithmetic is mostly sound**: every FR and UC has criteria, and criteria have no numbering gaps.
- The **approved backlog is not sufficient for an end-to-end MVP without approval**: publish (G-1) and operator cancel (G-2) are essential, are absent from the 36 epics, and have no story points. Without them, no trip can become published or searchable, so Sprint 4/5 demos and R-4 onward cannot pass.
- **NFR verification is thin**: 11 of 16 NFRs lack their own acceptance criteria; three (architecture, strict TypeScript, dependency policy) have none at all.
- **The plan certifies API/service readiness, not a user-facing product**: no frontend epic exists, so "working end-to-end MVP" at R-6 means API-level. This needs an explicit decision, not an assumption.

---

## 2. Functional Requirement Traceability Matrix

All 48 requirements from `docs/01` §4. `AC-XXX-a–b (n)` means criteria `a` through `b`, with `n` definitions verified. Sprint `S#` is the ordered slot from `docs/12`; milestone IDs are defined in `docs/13`.

| FR | Capability | Use case(s) | Acceptance criteria | Epic / task | Sprint | Milestone | Verification |
|---|---|---|---|---|---|---|---|
| FR-AUTH-1 | Registration with unique email | UC-P-01, UC-P-02, UC-O-01 | AC-AUTH-1.1–5 (5) | STY-01 | S1 | MS-02 | API, Concurrency; C-17 |
| FR-AUTH-2 | Credential storage and hashing | UC-P-01, UC-P-02, UC-O-01 | AC-AUTH-2.1–3 (3) | STY-01 | S1 | MS-02 | DB, Security, API |
| FR-AUTH-3 | Sign-in and session cookie | UC-P-01, UC-P-02, UC-O-01 | AC-AUTH-3.1–5 (5) | STY-03 | S1 | MS-02 | API, UI |
| FR-AUTH-4 | Default passenger role | UC-P-01, UC-P-02, UC-O-01 | AC-AUTH-4.1–2 (2) | STY-01 | S1 | MS-02 | API |
| FR-AUTH-5 | Own profile view/update | UC-P-04 | AC-AUTH-5.1–6 (6) | G-5 (proposed)<sup>g5</sup> | S1* | MS-02* | API **open** |
| FR-AUTH-6 | Gateway auth + service authorization | UC-P-02, UC-P-03, all protected use cases | AC-AUTH-6.1–5 (5) | STY-04 | S1 | MS-02 | API, Security |
| FR-AUTH-7 | Operator self-registration (pending) | UC-O-01, UC-A-04 | AC-AUTH-7.1–5 (5) | STY-02, STY-25 | S1/S2 | MS-02/MS-03 | API, Integration |
| FR-AUTH-8 | Rejected/suspended operator denied | UC-P-02, UC-O-02, UC-A-05 | AC-AUTH-8.1–5 (5) | STY-26 | S2 | MS-03 | API |
| FR-AUTH-9 | 24 h session + revocation | UC-P-02, UC-A-02, UC-A-03, UC-A-05 | AC-AUTH-9.1–5 (5) | STY-23, STY-24 | S2 | MS-03 | API, Security; C-16 |
| FR-CAT-1 | Admin-managed stations | UC-A-06 | AC-CAT-1.1–8 (8) | STY-06, STY-27 | S3 | MS-04 | API, Integration |
| FR-CAT-2 | Operator-owned trains | UC-O-03, UC-A-07 | AC-CAT-2.1–7 (7) | STY-07 | S3 | MS-04 | API, Integration |
| FR-CAT-3 | Schedules for own trains | UC-O-04, UC-O-05, UC-O-06, UC-A-07 | AC-CAT-3.1–7 (7) | STY-09; STY-08 (routes, unnumbered)<sup>m1</sup> | S4 | MS-05 | API |
| FR-CAT-4 | Coaches, seats, classes, fares | UC-O-05 | AC-CAT-4.1–5 (5) | STY-09 | S4 | MS-05 | API, DB |
| FR-CAT-5 | Coach-scoped seat uniqueness | UC-O-05, UC-O-07 | AC-CAT-5.1–5 (5) | STY-09 | S4 | MS-05 | DB, API, Integration; C-4 |
| FR-CAT-6 | Update/deactivate own trains+schedules | UC-O-03, UC-O-04, UC-O-06, UC-A-07 | AC-CAT-6.1–7 (7) | STY-08, STY-10; STY-07 (trains)<sup>m1</sup> | S3/S4 | MS-04/MS-05 | API, Integration |
| FR-CAT-7 | Publish needs seats + valid fare | UC-O-07, SF-03 | AC-CAT-7.1–6 (6) | G-1 (proposed)<sup>g1</sup> | S4* | MS-05* | API, Integration; C-10 **open** |
| FR-CAT-8 | Admin deactivation authority | UC-O-08, UC-A-07 | AC-CAT-8.1–7 (7) | STY-28; G-2 (operator half)<sup>g2</sup> | S7; S4* | MS-09; MS-05* | API, Integration; C-11 |
| FR-SRCH-1 | Search origin/destination/date | UC-P-05, UC-P-06 | AC-SRCH-1.1–7 (7) | STY-11 | S4 | MS-05 | API |
| FR-SRCH-2 | Result fields | UC-P-05, UC-P-06 | AC-SRCH-2.1–7 (7) | STY-11, STY-12 | S4 | MS-05 | API |
| FR-SRCH-3 | Active + seat-available only | UC-P-05, UC-P-06 | AC-SRCH-3.1–7 (7) | STY-11 | S4 | MS-05 | API |
| FR-SRCH-4 | Search validation errors | UC-P-05, UC-P-06 | AC-SRCH-4.1–6 (6) | STY-11 | S4 | MS-05 | API, UI |
| FR-BOOK-1 | Select schedule, coach, seats | UC-P-06, UC-P-07 | AC-BOOK-1.1–7 (7) | STY-13 | S5 | MS-06 | API; C-5 |
| FR-BOOK-2 | Atomic seat hold (no oversell) | UC-P-07, SF-01 | AC-BOOK-2.1–8 (8) | STY-13 | S5 | MS-06 | Integration, Concurrency, DB; C-1…C-4 |
| FR-BOOK-3 | Manifest per seat | UC-P-07, UC-O-10, UC-P-11 | AC-BOOK-3.1–7 (7) | STY-17 (view); STY-13 (create)<sup>n9</sup> | S6; S5 | MS-08; MS-06 | API, Security |
| FR-BOOK-4 | Total fare, currency, PNR | UC-P-07 | AC-BOOK-4.1–5 (5) | STY-13 (implied)<sup>r4</sup> | S5 | MS-06 | API, Integration |
| FR-BOOK-5 | Server-computed total | UC-P-07 | AC-BOOK-5.1–5 (5) | STY-13 (implied)<sup>r4</sup> | S5 | MS-06 | API, Integration |
| FR-BOOK-6 | pending_payment + 10-min hold | UC-P-07 | AC-BOOK-6.1–6 (6) | STY-13 | S5 | MS-06 | API; C-14 |
| FR-BOOK-7 | Worker releases expired holds | SF-01, UC-P-08 | AC-BOOK-7.1–9 (9) | STY-15 | S5 | MS-06 | Integration, Concurrency, API; C-7, C-15 |
| FR-BOOK-8 | Own bookings and details only | UC-P-10, UC-P-11, UC-O-09, UC-O-10, UC-A-08 | AC-BOOK-8.1–9 (9) | STY-16, STY-17; G-3 (operator)<sup>g3</sup> | S6/S7 | MS-08; MS-09 | API, Security **open** |
| FR-BOOK-9 | Idempotent booking creation | UC-P-07 | AC-BOOK-9.1–7 (7) | STY-14 | S5 | MS-06 | API, Concurrency, DB; C-6 |
| FR-BOOK-10 | Four passenger statuses | UC-P-06, UC-P-10, UC-P-11 | AC-BOOK-10.1–6 (6) | STY-21 | S6 | MS-08 | API, Contract, Security, UI |
| FR-BOOK-11 | One booking DB, atomic state | UC-P-07, UC-P-08, SF-01, SF-02, SF-03 | AC-BOOK-11.1–8 (8) | STY-13/15/18/19 (implied)<sup>r4</sup> | S5 | MS-06/MS-07 | DB, Integration |
| FR-PAY-1 | SSLCommerz hosted checkout (BDT) | UC-P-08 | AC-PAY-1.1–4 (4) | STY-18 | S5 | MS-07 | API, Security, UI |
| FR-PAY-2 | Server tranId + amount | UC-P-08 | AC-PAY-2.1–5 (5) | STY-18 | S5 | MS-07 | API, DB |
| FR-PAY-3 | Redirect to provider | UC-P-08 | AC-PAY-3.1–4 (4) | STY-18 | S5 | MS-07 | API, UI |
| FR-PAY-4 | Callbacks update booking | UC-P-08, UC-P-09, SF-02 | AC-PAY-4.1–6 (6) | STY-19 | S5 | MS-07 | API |
| FR-PAY-5 | Server-side IPN verification | UC-P-08, UC-P-09, SF-02 | AC-PAY-5.1–6 (6) | STY-19 | S5 | MS-07 | API, Security |
| FR-PAY-6 | Idempotent IPN | UC-P-08, UC-P-09, SF-02 | AC-PAY-6.1–5 (5) | STY-19 (implied)<sup>r4</sup> | S5 | MS-07 | API, Concurrency, DB; C-8 |
| FR-PAY-7 | Success → booked + confirmed | UC-P-08, UC-P-09, SF-02 | AC-PAY-7.1–8 (8) | STY-19 | S5 | MS-07 | Integration, DB, API, Concurrency |
| FR-PAY-8 | Failure/cancel/timeout → release | UC-P-08, UC-P-09, SF-02 | AC-PAY-8.1–7 (7) | STY-20, STY-30 | S6/S7 | MS-08/MS-09 | Integration, API; C-7, C-9 |
| FR-PAY-9 | Retry within hold | UC-P-08 | AC-PAY-9.1–7 (7) | STY-20 | S6 | MS-08 | API; C-18 |
| FR-PAY-10 | No card data stored | UC-P-08, SF-02 | AC-PAY-10.1–4 (4) | STY-18 (implied)<sup>r4</sup> | S5 | MS-07 | Security, API |
| FR-PAY-11 | Sandbox/production credentials | UC-P-08, SF-02 | AC-PAY-11.1–5 (5) | STY-18/19/36 (implied)<sup>r4</sup> | S1/S5/S8 | MS-02/MS-07/MS-11 | Security, Integration |
| FR-ADM-1 | List users and change roles | UC-A-01, UC-A-02, UC-A-03 | AC-ADM-1.1–10 (10) | STY-22, STY-23, STY-24 | S2 | MS-03 | API, Integration; C-13 |
| FR-ADM-2 | Approve/reject/suspend operators | UC-A-04, UC-A-05 | AC-ADM-2.1–11 (11) | STY-25, STY-26 | S2 | MS-03 | API, Concurrency, Integration; C-12 |
| FR-ADM-3 | All bookings and payment states | UC-A-08, UC-A-09 | AC-ADM-3.1–8 (8) | STY-29, STY-30 | S7 | MS-09 | API, Security |
| FR-ADM-4 | Append-only audit log | UC-A-06, UC-A-07, UC-A-10 | AC-ADM-4.1–9 (9) | STY-28, STY-31 | S7 | MS-09 | Integration, DB, API, Security |
| FR-ADM-5 | Backend validation + authorization | All admin use cases | AC-ADM-5.1–6 (6) | STY-05 | S2 | MS-03 | API, Integration |

### 2.1 Matrix notes

- **No FR has zero criteria.** The smallest set is FR-AUTH-4 (2 criteria); the largest is FR-ADM-2 (11).
- **8 FRs lack an explicit epic link** in `docs/10`: FR-AUTH-5, FR-CAT-7, FR-BOOK-4, FR-BOOK-5, FR-BOOK-11, FR-PAY-6, FR-PAY-10, FR-PAY-11. Six are acknowledged as implicit in `docs/12` R-4; two (FR-AUTH-5, FR-CAT-7) are true scope gaps.
- **FR-CAT-8 is only half-owned.** The admin half is STY-28; the operator-cancel half is G-2; the account-suspension half is STY-26/MS-03 (`docs/13` N-3).
- **FR-BOOK-8 is only partly owned.** Passenger self-service is STY-16/17; operator own-trip views are G-3/G-4; the admin view closes in MS-09 (AC-BOOK-8.4).
- **Conditional rows** (`S4*`, `MS-05*`, `S1*`) are not in the approved 148 SP. They become real allocations only if G-1/G-2/G-5 are approved and estimated.
- **FR-PAY-11 spans three milestones** because sandbox/production credential behaviour is split by `docs/13` N-6.

---

## 3. Non-Functional Requirement Traceability Matrix

All 16 NFRs from `docs/01` §6. No NFR is allocated its own epic in the approved backlog; coverage is through cross-cutting criteria and verification/infrastructure epics. "Status" distinguishes a dedicated criterion from an indirect one.

| NFR | Area | Acceptance-criteria coverage | Owning epic/task | Sprint | Milestone | Verification | Status |
|---|---|---|---|---|---|---|---|
| NFR-1 | Express services architecture | AC-X-7 (database isolation only); AC-BOOK-11.5/11.6 | MS-01 foundation; STY-32/33 | pre-S1; S8 | MS-01, MS-10 | Review + startup assertions | ⚠️ partial: no AC for route→controller→service→MongoDB driver layering |
| NFR-2 | Strict TypeScript | **none** | STY-35 (CI) | S1–S8 | MS-11 | `tsc --noEmit`, lint gate | ⛔ no criterion |
| NFR-3 | Zod input validation | AC-X-1; per-FR validation ACs | STY-04; every service | S1–S8 | MS-02…MS-09 | API tests | ✅ indirect (AC-X-1) |
| NFR-4 | Gateway + service authorization | AC-X-2, AC-X-3, AC-X-8; AC-AUTH-6.x; AC-ADM-5.2 | STY-04 + every protected epic | S1–S7 | MS-02…MS-09 | Security + API | ✅ |
| NFR-5 | Atomic booking transactions | AC-BOOK-2.x, 7.x, 11.x; C-1…C-18 | STY-13, STY-15, STY-19 | S5 | MS-06, MS-07 | Concurrency + DB | ✅ |
| NFR-6 | Performance (p95) | AC-NFR-6.1, AC-NFR-6.2 | STY-32 (load tests), STY-35 | S8 | MS-10, MS-11 | Integration/load | ✅ dedicated |
| NFR-7 | Availability and bounded failure | AC-NFR-7.1; AC-X-13 (health) | STY-15 (worker), STY-35 | S5, S8 | MS-06, MS-11 | Integration + ops review | ⚠️ 99.5% SLO has no measurement criterion |
| NFR-8 | Security baseline | AC-NFR-8.1; AC-X-5, X-6, X-12, X-15 | STY-36, STY-18, STY-19 | S1, S5 | MS-02, MS-07, MS-11 | Security | ✅ |
| NFR-9 | Error envelope, no leakage | AC-X-4, AC-X-14 | Shared middleware (no epic); STY-32 | S1–S8 | MS-02…MS-10 | API + contract | ✅ indirect |
| NFR-10 | Observability | AC-X-13 (health/ready); AC-X-4 (`requestId`); AC-X-10 (audit failure log); AC-X-12 (payment log redaction) | STY-31, STY-35; **no logging epic** | S7, S8 | MS-09, MS-11 | Review + integration | ⚠️ no cross-service log-correlation criterion |
| NFR-11 | Maintainability / service-kit | AC-X-7; AC-X-11 (partial) | STY-32, STY-33, STY-35 | S8 | MS-10, MS-11 | Review + CI | ⚠️ no criterion for service-kit boundary or layering |
| NFR-12 | Automated critical tests | AC-NFR-12.1 | STY-32 | S8 | MS-10 | Test suite | ✅ dedicated |
| NFR-13 | Spec-first OpenAPI | AC-NFR-13.1, AC-X-11 | STY-33 | S8 | MS-10 | Contract/lint | ✅ dedicated |
| NFR-14 | Approved dependencies only | **none** | STY-35 (review gate) | S8 | MS-11 | Dependency review + lockfile | ⛔ no criterion |
| NFR-15 | Service isolation | AC-X-6, AC-X-7; AC-BOOK-11.5 | STY-04, STY-18, STY-19 | S1, S5 | MS-02, MS-07 | Security + integration | ⚠️ no AC for versioned internal REST, timeouts, or no-broker |
| NFR-16 | Contract compatibility | AC-X-11, AC-NFR-13.1 | STY-33, STY-35 | S8 | MS-10, MS-11 | Contract tests | ⚠️ external only; internal versioning/back-compat untested |

### 3.1 NFR summary

- **Dedicated AC (5):** NFR-6, 7 (partial), 8, 12, 13.
- **Indirect AC (8):** NFR-3, 4, 5, 9, 10 (partial), 11 (partial), 15 (partial), 16 (partial).
- **No AC (3):** NFR-1 (layering), NFR-2 (strict TypeScript), NFR-14 (dependency policy).
- **No dedicated owner epic:** NFR-1, 2, 9, 10, 11, 14, 15, 16. These are assumed to be delivered "in every service" or by STY-32/33/35, but no epic states the deliverable, so no sprint acceptance criterion can fail for them.

### 3.2 Verification-method distribution of the 302 functional criteria

| Primary tag | Count | Share |
|---|---:|---:|
| API | 213 | 70.5% |
| Integration | 41 | 13.6% |
| Security | 19 | 6.3% |
| DB | 11 | 3.6% |
| Concurrency | 10 | 3.3% |
| UI | 7 | 2.3% |
| Contract | 1 | 0.3% |

Plus 21 cross-cutting criteria (`AC-X-1…15`, `AC-NFR-6.1…13.1`). **Only 7 criteria are UI-tagged**, which matches the absence of frontend epics (§5.4).

---

## 4. Coverage Checks

### 4.1 Use cases

| Check | Result |
|---|---|
| Use cases defined | 32 (12 passenger, 10 operator, 10 admin) |
| Every FR has a UC | 48/48 ✅ |
| UCs covered by an approved epic | 27/32 ⚠️ |
| Provisional UCs (no approved epic) | UC-P-04 (G-5), UC-O-07 (G-1), UC-O-08 (G-2), UC-O-09 (G-3), UC-O-10 (G-4) |
| Supporting flows | SF-01 hold expiry, SF-02 IPN, SF-03 publish/close — all mapped |

### 4.2 Acceptance criteria

| Check | Result |
|---|---|
| Definitions | 302, all unique, no numbering holes |
| FRs with ≥1 criterion | 48/48 ✅ |
| Cross-cutting criteria | 15 `AC-X` + 6 `AC-NFR` |
| Criteria allocated to a milestone | All except AC-AUTH-5.1–5.6 (G-5), and AC-CAT-7.x / AC-CAT-8.2/8.5/8.7 (G-1/G-2 conditional) |
| Criteria allocated to a sprint acceptance list | All except the same conditional sets; AC-PAY-11.2/11.4 close in MS-11 only |
| Misallocated criteria | AC-BOOK-3.1–3.4/3.6 were create-time but assigned to MS-08 (fixed as N-9) |
| Partially allocated criteria | AC-CAT-6.1–6.3/6.5/6.7 span trains/routes (S3/MS-04) and draft trips (S4/MS-05); only the train/route facets can close before trips exist (fixed, F-27). AC-BOOK-8.3/8.5 span passenger, operator, and admin views across S6/S7 and G-3/G-4 (fixed, F-28). |

### 4.3 Epics and tasks

| Check | Result |
|---|---|
| Approved epics | 36 (STY-01…STY-36) |
| Epics linked to an FR | 32/36 |
| Verification/infrastructure epics tracing to NFRs | 2/36 (STY-32 → NFR-12; STY-33 → NFR-13) |
| Epics with no approved requirement | 2/36 (STY-34 documentation; STY-35 CI/CD) |
| Duplicate capability | STY-06 and STY-27 (documented as R-2; implement once) |
| Unnumbered capability | STY-08 route CRUD (no FR; OI-8) |
| Story-point total | 148 SP |

### 4.4 Sprint and milestone partition

| Check | Result |
|---|---|
| Epics in exactly one sprint | 36/36 ✅ |
| Epics in exactly one milestone | 36/36 ✅ |
| SP in exactly one milestone | 148/148 ✅ |
| Sprint totals | 16 / 25 / 18 / 16 / 23 / 14 / 18 / 18 |
| Milestone totals | 0 / 0 / 16 / 25 / 18 / 16 / 13 / 10 / 14 / 18 / 13 / 5 |
| Conditional work inside milestone text but outside SP | G-1, G-2 (MS-05); G-3, G-4 (MS-08); G-5 (MS-02) |
| Prerequisite outside SP | MS-01 foundation (FND-1…FND-9), conditional Sprint 0 |

### 4.5 Impact of unresolved gaps

| If rejected | Effect |
|---|---|
| G-1 (publish) | No trip can become `published`; search returns nothing; MS-05 cannot pass; booking/payment demos (MS-06…MS-08) have no bookable trip; R-4…R-6 not demonstrable |
| G-2 (operator cancel) | Trip lifecycle incomplete; C-11 (cancel vs booking) has no endpoint; admin-only cancel remains in STY-28 |
| G-3/G-4 | Operators cannot see demand or service passengers; AC-BOOK-8.3 and operator manifest/ticket views remain unowned |
| G-5 | AC-AUTH-5.1–5.6 remain unowned; users cannot view/update their own profile |

---

## 5. Findings

Severity: **P1** blocks a demonstrable MVP; **P2** weakens verification or schedule integrity; **P3** hygiene/consistency.

| ID | Severity | Finding | Evidence | Action |
|---|---|---|---|---|
| F-1 | P1 | Publish is not in the approved backlog | FR-CAT-7, UC-O-07, AC-CAT-7.1–7.6; no STY epic | Approve G-1 (D-1) |
| F-2 | P1 | Operator cancel is not in the approved backlog | FR-CAT-8 operator half, UC-O-08; only admin cancel in STY-28 | Approve G-2 (D-1) |
| F-3 | P2 | Own-profile view/update has no epic | FR-AUTH-5, UC-P-04, AC-AUTH-5.1–5.6 | Approve/defer G-5 (D-3) |
| F-4 | P2 | Operator booking/manifest views have no epic | FR-BOOK-8 operator half, UC-O-09/O-10 | Approve/defer G-3/G-4 (D-2) |
| F-5 | P3 | STY-34 and STY-35 trace to no FR/NFR | `docs/10` Related FR empty / "All (coverage)" | Confirm as overhead or add NFR criteria (D-10) |
| F-6 | P2 | Route CRUD has no numbered requirement and is absent from the capability table | STY-08; `docs/01` §5; OI-8 | Add route FR/capability (D-4) |
| F-7 | P3 | STY-06 and STY-27 duplicate the station catalog | `docs/10`; `docs/12` R-2 | Keep one build; treat 3 SP as verification |
| F-8 | P3 | Six FRs are absent from epic text | FR-BOOK-4/5/11, FR-PAY-6/10/11; R-4 now records all six as implicit | Add explicit links on next backlog revision |
| F-9 | P3 | FR-BOOK-8 is triple-linked; STY-15 link is wrong | STY-15 "Hold expiry" lists FR-BOOK-8 | Remove STY-15 link |
| F-10 | P3 | FR-CAT-3/6 links conflate route CRUD and trip creation; FR-CAT-6 omits trains | STY-08 lists FR-CAT-3/6; STY-09 lists FR-CAT-3 | Correct metadata (no scope change) |
| F-11 | P2 | AC-BOOK-3 create-time criteria were allocated to the later milestone | `docs/13` MS-08 lists AC-BOOK-3.1–3.7 | Split: 3.1–3.4/3.6 → MS-06 (fixed, N-9) |
| F-12 | P2 | 11 of 16 NFRs lack dedicated criteria; 3 have none | §3 above | Add NFR ACs (D-6) |
| F-13 | P2 | UI verification is 7/302 criteria and there is no frontend epic; R-6 MVP is API-level | §3.2; `docs/12` A-4; `docs/13` §6 | Decide UI scope (D-7) |
| F-14 | P2 | Six security/business edge cases have no criterion or concurrency scenario | E-1…E-6 below | Add criteria/tests (D-9) |
| F-15 | P3 | `docs/11` dependency table contradicts `docs/10` for STY-04, STY-06, STY-22 | E-04/E-06/E-22 "None" | Fixed in `docs/11` |
| F-16 | P3 | `docs/12` Sprint 3 cites AC-CAT-3.x for route CRUD | AC-CAT-3.x is trip creation | Fixed in `docs/12` |
| F-17 | P3 | `docs/12` Sprint 1 asserts registration `201`/duplicate `409` against AC `200`/`422` | AC-AUTH-1.1/1.2 | Fixed in `docs/12` |
| F-18 | P2 | Planning documents cite endpoints that do not exist in `docs/openapi.yaml` | `/payments/checkout`, `/draft-trips`, `/auth/register`, `PUT …/deactivate`, bare `/admin/...` | Fixed in `docs/12`/`docs/13` |
| F-19 | P2 | MS-01 foundation carries 0 SP; if scaffolding is absent, all slots shift | `docs/12` A-3; `docs/13` MS-01 | Decide Sprint 0 and re-baseline (D-8) |
| F-20 | P2 | Milestone text includes unestimated gap work while SP totals exclude it | MS-05 "+G-1, G-2"; MS-08 "+G-3, G-4" | Estimate gaps before scheduling (D-12) |
| F-21 | P2 | Open-question register is internally inconsistent and partly stale | `docs/09` §12 (OI-1…14) vs §13 ("OI-1…11"/"OI-1…13"); OI-3/OI-14 decisions not reflected in `docs/04`; OI-8 open | Reconcile register (D-11) |
| F-22 | P3 | Failure-IPN transaction algorithm is not documented although criteria define behaviour | FR-PAY-8; `docs/03` §5.3; OI-12 | Document algorithm or confirm ACs are authoritative (D-11) |
| F-26 | P3 | `docs/11` phase headers use week ranges and group administration after payment, while `docs/12` schedules administration in Sprint 2 and payments in Sprint 5 | `docs/11` §5 Phase 1–6 headers vs `docs/12` §2 | Weeks labelled illustrative; phases read as dependency layers, not a schedule (S-17) |
| F-27 | P3 | AC-CAT-6.1–6.3/6.5/6.7 cover trains, routes, and draft trips, but Sprint 3/MS-04 claimed all facets before any trip exists | AC-CAT-6.1–6.7; `docs/12` Sprint 3; `docs/13` MS-04 | Facets split; trip facets re-verified in Sprint 4/MS-05 (S-19) |
| F-28 | P3 | Sprint 6 claimed AC-BOOK-8.1–8.9, but 8.3/8.5 need G-3/G-4 and 8.4 is the admin view | AC-BOOK-8.3–8.5; `docs/12` Sprint 6 vs `docs/13` MS-08 | Sprint 6 narrowed to the passenger-owned set; operator/admin parts split (S-20) |

### 5.1 Requirements without an approved task (G-1…G-5)

| Gap | Requirement / UC | ACs affected | Provisional slot | Severity | Consequence if unapproved |
|---|---|---|---|---|---|
| G-1 | FR-CAT-7 / UC-O-07 — publish a trip | AC-CAT-7.1–7.6 | S4 / MS-05 | P1 essential | No published trip, no search result, no bookable inventory |
| G-2 | FR-CAT-8 (operator half) / UC-O-08 — cancel a published trip | AC-CAT-8.2, 8.5, 8.7 | S4 / MS-05 | P1 essential | No operator trip lifecycle; C-11 unprovable |
| G-3 | FR-BOOK-8 (operator half) / UC-O-09 — view bookings on own trips | AC-BOOK-8.3 | S6 / MS-08 | P2 should | Operators cannot see demand |
| G-4 | FR-BOOK-3/8 / UC-O-10 — manifest and tickets on own trips | AC-BOOK-3.5/3.7, AC-BOOK-8.3 | S6 / MS-08 | P2 should | Operators cannot service passengers |
| G-5 | FR-AUTH-5 / UC-P-04 — own profile view/update | AC-AUTH-5.1–5.6 | S1 / MS-02 | P2 should | Profile criteria permanently unowned |

### 5.2 Tasks without an approved requirement

| Task | Why it does not trace | Assessment |
|---|---|---|
| STY-34 — documentation | No FR/NFR names documentation maintenance | Legitimate overhead; declare as process cost, not product scope |
| STY-35 — CI/CD pipeline | "All (coverage)" is not a requirement; NFR-2/NFR-10/NFR-12 imply CI but do not specify it | Keep, but tie to NFR-2 and NFR-12 acceptance criteria |
| STY-08 — route CRUD | No numbered FR; route management is absent from `docs/01` §5 | Real requirement omission (OI-8), not scope creep by the operator |
| STY-27 — admin station catalog | Duplicate of STY-06 | Verification-only story; do not build twice |

### 5.3 Backlog traceability defects (metadata only)

| ID | Defect | Correct trace |
|---|---|---|
| F-8 | FR-BOOK-4, FR-BOOK-5, FR-BOOK-11, FR-PAY-6, FR-PAY-10, FR-PAY-11 absent from all "Related FR" fields | STY-13 (BOOK-4/5/11), STY-19 (PAY-6), STY-18 (PAY-10), STY-18/19/36 (PAY-11) |
| F-9 | FR-BOOK-8 listed under STY-15 (hold expiry) as well as STY-16/17 | Remove from STY-15 |
| F-10 | FR-CAT-3 and FR-CAT-6 listed under STY-08 (routes); FR-CAT-6 omits STY-07 (trains) | FR-CAT-3 → STY-09; FR-CAT-6 → STY-07/STY-10; routes need their own FR |

These do not change scope, points, or sprint order. They should be corrected the next time `docs/10` is revised, with approval, because `docs/10` is the approved backlog.

### 5.4 Missing or weak acceptance criteria

| Area | Gap | Recommended criterion |
|---|---|---|
| NFR-1 | No criterion for route→controller→service→MongoDB driver separation or business logic outside controllers | Static architecture test or review checklist per service |
| NFR-2 | No criterion for strict TypeScript / no unjustified `any` | CI fails on `tsc` error or new `any` without suppression record |
| NFR-7 | 99.5% monthly availability is unmeasurable in the MVP | Define monitoring window, error-budget calculation, and excluded maintenance |
| NFR-10 | No cross-service request-ID propagation or structured-log schema criterion | Assert one trace ID across gateway → service → audit for a booking flow |
| NFR-14 | No dependency-approval criterion | PR checklist + lockfile diff review; deny unapproved ORM/auth packages |
| NFR-15 | No criterion for versioned internal REST, timeouts, retries, or absence of a broker | Contract test for `/internal/v1/*`; timeout/retry assertion |
| NFR-16 | No internal back-compatibility test | Versioned internal contract test with previous minor version |
| Routes | No numbered FR and therefore no route CRUD ACs | Add route FR + criteria, or accept UC-O-04 + boundary matrix permanently |
| UI | Only 7 UI criteria; no UI epic | Add UI ACs and frontend tasks if a user-facing MVP is required |

### 5.5 Uncovered security and edge cases

| ID | Scenario | Current coverage | Risk | Needed |
|---|---|---|---|---|
| E-1 | Booking directly against a `draft`, `cancelled`, `completed`, or already-departed trip | AC-BOOK-1.1 only asserts the positive "published future trip" case; AC-CAT-8.7 covers only the cancel race | Closed inventory can be booked by a crafted request | Explicit 409 criterion + negative API test |
| E-2 | Two payment sessions for one booking are both paid | AC-PAY-6.5 prevents a second ticket; AC-PAY-9.6 allows multiple `tranId`s; no second-capture outcome | Double charge with no defined refund/review state | Define second-success handling (`needsReview`, alert, refund path) + test |
| E-3 | Republish after cancellation | AC-CAT-7.5 covers already-published; `docs/12` says 409 for published/cancelled, but no criterion states whether `cancelled` is terminal | Ambiguous trip lifecycle; inconsistent implementation | Add lifecycle transition matrix + AC |
| E-4 | Admin deactivates a train/route while an operator publishes a trip using it | AC-CAT-8.3 covers static "already referenced"; no concurrency scenario | TOCTOU: trip published against a deactivated resource | Add concurrency case (deactivate vs publish) |
| E-5 | Departure time passes during a 10-minute hold | No criterion prevents hold/confirm near departure | Confirmed booking on a departed trip | Reject booking when `departureAt - now < hold window`, with AC |
| E-6 | PNR collision on insert | AC-BOOK-4.2 asserts uniqueness but no retry/exhaustion rule | Unbounded retry or failed booking under collision | Bounded retry + error criterion |

### 5.6 Dependency and planning conflicts

| ID | Conflict | Resolution |
|---|---|---|
| F-15 | `docs/11`: STY-04, STY-06, STY-22 have no dependencies; `docs/10`: STY-03, STY-04, STY-04 | Fixed `docs/11` to match `docs/10`; no schedule change (all are earlier slots) |
| F-16 | `docs/12` Sprint 3 assigns AC-CAT-3.x to route CRUD; AC-CAT-3.x is trip creation | Fixed `docs/12`; route validation now cites UC-O-04 + boundary matrix (N-1) |
| F-17 | `docs/12` Sprint 1 says registration `201` and duplicate `409`; AC-AUTH-1.1/1.2 say `200`/`422` | Fixed `docs/12` to match the criteria |
| F-18 | `/api/v1/payments/checkout`, `/api/v1/draft-trips`, `/api/v1/auth/register`, `PUT …/deactivate`, bare `/admin/...` do not exist | Fixed to `POST /bookings/{id}/payments`, `POST/GET /trips` + `PATCH/DELETE /trips/{id}`, `/api/auth/*`, `PATCH … {isActive:false}`, `/api/v1/admin/...` |
| F-19 | MS-01 foundation is 0 SP and conditional; no foundation epic exists | Decision D-8: confirm scaffolding pre-exists or add Sprint 0 and re-baseline |
| F-20 | G-1/G-2 appear in MS-05 content and G-3/G-4 in MS-08 content, but their points are excluded | Decision D-12: estimate before they enter a sprint |

### 5.7 Decision-register conflicts

| ID | Conflict | Detail |
|---|---|---|
| F-21a | OI-1…OI-14 vs "OI-1…OI-11" | `docs/09` §12 lists 14; §13 claims 11 resolved, then its checkbox says OI-1–OI-13 |
| F-21b | OI-3 (route stops) and OI-14 (station code) | `docs/09`/`docs/05` use 2–20 and `^[A-Z0-9]{2,8}$`; `docs/04` still says 2–30 and `^[A-Z]{2,8}$` |
| F-21c | OI-8 (routes) | Still genuinely open: no FR and no capability-table row |
| F-21d | OI-9/OI-10/OI-12/OI-13 | Behaviour is embodied in AC-ADM-4.3, AC-CAT-8.x, AC-PAY-8.x, AC-PAY-7.x, but the register still says "needed decision" |
| F-22 | OI-12 failure-IPN algorithm | `docs/03`/`docs/04` document success and expiry algorithms but not failure; AC-PAY-8.1/8.4 define expected behaviour |

### 5.8 Scope creep, duplicates, and resolved ambiguities

| ID | Item | Assessment |
|---|---|---|
| F-7 | STY-06 / STY-27 | Duplicate station catalog; implement once, treat STY-27 as acceptance (3 SP verification-only) |
| F-13 | Frontend | No approved epics; milestone demos are API-level; UI work is separately tracked (`docs/12` A-4) |
| F-23 | `email_notifications` collection | Data exists (AC-BOOK-11.1) but email delivery is explicitly out of scope (`docs/13` §6.3); no retention criterion for stored contact data |
| F-24 | "Ticket and email" | Reconciled as ticket issuance + viewing in scope, email out of scope; no action |
| F-25 | "Automatic seat allocation" | Reconciled as atomic claim + automatic expiry, not an allocation algorithm; no action |

---

## 6. Safe Fixes Applied

These edits correct planning text, cross-references, and endpoint names. They do **not** change an approved requirement, AC, epic, estimate, sprint slot, or milestone allocation.

| ID | File | Change | Reason |
|---|---|---|---|
| S-1 | `docs/11-dependency-map.md` | STY-04 dependency `None` → `STY-03` | Match `docs/10` |
| S-2 | `docs/11-dependency-map.md` | STY-06 dependency `None` → `STY-04` | Match `docs/10` |
| S-3 | `docs/11-dependency-map.md` | STY-22 dependency `None` → `STY-04` | Match `docs/10` and `docs/12` |
| S-4 | `docs/11-dependency-map.md` | STY-04 "can run after STY-01" → "after STY-03" | Match the stricter order |
| S-5 | `docs/12-sprint-plan.md` | Sprint 1 auth paths → `/api/auth/sign-up/email`, `/api/auth/sign-in/email`, `/api/auth/sign-out`; registration `201`→`200`, duplicate `409`→`422` | Match OpenAPI and AC-AUTH-1.1/1.2 |
| S-6 | `docs/12-sprint-plan.md` | Sprint 3 station/train/route endpoints → actual OpenAPI paths and `PATCH {isActive:false}`; route AC reference replaced with UC-O-04 + boundary | Remove non-existent routes and AC-CAT-3.x misuse |
| S-7 | `docs/12-sprint-plan.md` | Sprint 4 `/api/v1/draft-trips` → `POST/GET /api/v1/trips` and `PATCH/DELETE /api/v1/trips/{tripId}` | Match OpenAPI |
| S-8 | `docs/12-sprint-plan.md` | Sprint 5 `/api/v1/payments/checkout` → `POST /api/v1/bookings/{bookingId}/payments`; add AC-BOOK-3/4/5/11 | Match OpenAPI and MS-06 |
| S-9 | `docs/12-sprint-plan.md` | Sprint 6 AC-BOOK-3.1–3.7 → AC-BOOK-3.5, 3.7 | Create-time criteria close in Sprint 5 |
| S-10 | `docs/12-sprint-plan.md` | R-4 expanded to FR-BOOK-11 and FR-PAY-6 | Reflect actual implicit coverage |
| S-11 | `docs/13-milestones-and-release-plan.md` | MS-02/MS-05/MS-07 endpoint names aligned to OpenAPI | Remove non-existent routes |
| S-12 | `docs/13-milestones-and-release-plan.md` | MS-06 gains AC-BOOK-3.1–3.4/3.6; MS-08 narrows to AC-BOOK-3.5/3.7; N-9 added | Fix milestone allocation |
| S-13 | `docs/13-milestones-and-release-plan.md` | §7.3 coverage claim marked conditional on G-1/G-2 | Avoid claiming unallocated criteria are covered |
| S-14 | `docs/12-sprint-plan.md`, `docs/13-milestones-and-release-plan.md` | Admin endpoints normalised to `/api/v1/admin/...`; `{id}` → `{userId}`/`{operatorId}`; `GET /admin/operators/pending` → `GET /api/v1/admin/operators?status=pending`; combined `approve\|reject` and `suspend\|reactivate` written out as separate paths | Paths and path parameters now match the 42 paths in `docs/openapi.yaml` |
| S-15 | `docs/14-traceability-matrix.md` | New document | This audit |
| S-16 | `docs/11-dependency-map.md` | Restored the four-column layout for epic rows 23–28 and 33–36 | Malformed rows rendered as three columns |
| S-17 | `docs/11-dependency-map.md` | Phase headers' week ranges labelled illustrative and pointed at `docs/12` §14 | Weeks are not commitments and must not be read as the sprint order |
| S-18 | `docs/12-sprint-plan.md` | Sprint 5 acceptance list gains AC-PAY-6.1–6.5, 10.1–10.4, 11.1/11.3/11.5; production-only 11.2/11.4 explicitly deferred | Idempotent IPN, no-card-data, and sandbox-credential criteria were missing from the sprint gate |
| S-19 | `docs/12-sprint-plan.md`, `docs/13-milestones-and-release-plan.md` | AC-CAT-6.1–6.3/6.5/6.7 split into train/route facets (S3/MS-04) and draft-trip facets (S4/MS-05); N-10 added | The criteria cover entities that do not exist until Sprint 4 |
| S-20 | `docs/12-sprint-plan.md` | Sprint 6 acceptance narrowed to AC-BOOK-8.1, 8.2, 8.6–8.9; 8.3/8.5 operator parts marked conditional; 8.4/admin part deferred to Sprint 7 | Match `docs/13` MS-08 and the G-3/G-4 dependency |

**Not changed without approval:** `docs/01` (requirements), `docs/04` (bounds), `docs/10` (approved backlog), and any AC text in `docs/09`.

---

## 7. Decisions Required (Product-Owner Approval Log)

No decision below is assumed. Each records what is blocked until it is made.

| ID | Decision | Responsible role | Blocks | Default if unanswered |
|---|---|---|---|---|
| D-1 | Approve or reject **G-1 (publish)** and **G-2 (operator cancel)**, and estimate them | Product owner | MS-05, R-4…R-6 demos, payment E2E | Sprint 4 delivers drafts/search only; MVP not demonstrable |
| D-2 | Approve or defer **G-3/G-4** (operator booking/manifest views) | Product owner | MS-08 completeness; AC-BOOK-8.3 | Operator visibility is post-MVP |
| D-3 | Approve or defer **G-5** (own profile) | Product owner | AC-AUTH-5.1–5.6 ownership | Criteria remain unowned; record as out of MVP |
| D-4 | Add route management to `docs/01` §5 and assign a numbered FR (OI-8) | Requirements owner | STY-08 traceability, MS-04 proof | Route CRUD stays proven only by UC-O-04 + boundary matrix |
| D-5 | Align `docs/04` with `docs/05` for station code `^[A-Z0-9]{2,8}$` and route stops 2–20 | Design owner | OI-3, OI-14 closure | Source documents continue to contradict the API |
| D-6 | Add NFR ACs for NFR-1, 2, 7, 10, 14, 15, 16 | QA lead | NFR coverage claim | 11/16 NFRs remain unverifiable |
| D-7 | Decide frontend scope for a user-facing MVP | Product owner | R-6 "working end-to-end MVP" meaning | MVP is API/service-ready only |
| D-8 | Confirm scaffolding pre-exists or add Sprint 0 and re-baseline MS-01 | Tech lead | All sprint slots if foundation is absent | 0-SP foundation assumption persists |
| D-9 | Add criteria/tests for E-1…E-6 | Product owner + QA | Security/edge-case coverage | Six edge cases remain untested |
| D-10 | Confirm STY-34/STY-35 stay in 148 SP as overhead | Product owner | Baseline arithmetic | 2 process epics remain outside requirement trace |
| D-11 | Reconcile OI register (OI-3, 8, 9, 10, 12, 13, 14) and confirm decisions | Decision owner | Requirements sign-off | Register stays contradictory |
| D-12 | Estimate G-1…G-5 before they enter sprint capacity | Tech lead | Sprint 4/6 capacity | Milestone text contains unbudgeted work |

**Approval:** `docs/01`–`docs/14` are not baselined for build until D-1 and D-11 are answered, because they determine whether the MVP scope is achievable and whether the requirements register is internally consistent.

---

## 8. Traceability Definition of Done

- [x] 48/48 functional requirements map to a use case.
- [x] 48/48 functional requirements have at least one acceptance criterion.
- [x] 302/302 acceptance criteria are unique and numbered without gaps.
- [x] 36/36 epics and 148/148 story points map to exactly one sprint slot and one milestone.
- [x] 27/32 use cases map to an approved epic; 5 are explicitly provisional.
- [ ] 16/16 non-functional requirements have a testable criterion (currently 5 dedicated, 8 partial, 3 none).
- [ ] 48/48 functional requirements map to an approved epic (currently 40 explicit, 8 implicit or unowned).
- [ ] G-1…G-5 are approved or rejected and, if approved, estimated (currently pending).
- [ ] D-1…D-12 are recorded with an owner and date (currently pending).

### 8.1 Maintenance rules

1. Any new or changed FR/NFR must add or update a UC, AC, epic, sprint slot, milestone, and verification method in the same change.
2. Any approved gap adds story points and re-baselines the 148 SP total; it must not be silently inserted into a milestone.
3. Any acceptance-criterion reallocation must update the `docs/13` N-notes and this matrix.
4. Any new endpoint, renamed route, or changed status code must be reflected in `docs/openapi.yaml` first, then in planning documents.
5. No document may assert a date, velocity, team size, or deadline until an agreed start date and measured capacity exist.
6. Re-run this audit at MS-00 (baseline), MS-06 (MVP RC), and MS-10 (release candidate).

### 8.2 How to re-run the audit

The checks in this document were derived mechanically from IDs and tables:

- FR list: `docs/01` §4–§6 tables.
- AC definitions: `^- \*\*AC-…` in `docs/09`.
- FR→UC: `docs/08` §6.
- FR→epic: the **Related FR** field of every `docs/10` epic.
- Sprint: `docs/12` §2; milestone: `docs/13` §3.
- Endpoint truth: the 42 paths in `docs/openapi.yaml`.

Comparing those six sources reproduces every count and every defect in §5.

---

**End of document.**

