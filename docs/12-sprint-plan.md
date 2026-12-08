# 12 — Sprint Plan (MVP)

**Status:** Complete

## 0. Purpose and Scope

This document sequences the **36 approved backlog epics (E-01…E-36)** from `docs/10-product-backlog.md` into logical development sprints, respecting the dependencies and critical path in `docs/11-dependency-map.md` and the acceptance criteria in `docs/09-acceptance-criteria.md`.

- **Inputs:** `docs/08-use-cases.md`, `docs/09-acceptance-criteria.md`, `docs/10-product-backlog.md`, `docs/11-dependency-map.md`.
- **This document is planning only.** It contains no application code and changes no approved requirement, endpoint, or decision.
- **Priority rule:** deliver a working end-to-end MVP as early as the dependencies allow, then harden, add oversight, and automate delivery.
- **Testing rule:** every sprint carries its own unit, integration/endpoint, and gateway-to-service contract tests. End-to-end concurrency coverage (C-1…C-18) is consolidated in Sprint 8 but is not deferred entirely — each sprint tests the concurrency cases its epics introduce.

---

## 1. Planning Basis and Assumptions

### 1.1 What is known

| Item | Value |
|---|---|
| Approved epics | 36 (E-01…E-36 / STY-01…STY-36) |
| Total approved effort | 148 story points (sum of backlog `Effort` values) |
| Dependency graph | Acyclic; critical path in `docs/11` §4 |
| Sprint sequence | 8 sprints (this document) |
| Calendar duration | **Unknown** |
| Team size / velocity / availability | **Unknown** |
| Deadlines | **Unknown** |

### 1.2 Assumptions (adjustable)

| ID | Assumption | Impact if false |
|---|---|---|
| A-1 | No team size, velocity, availability, or deadline is assumed. This plan defines **order and relative size only**. | Calendar dates must be set once velocity is known. |
| A-2 | Story points are the backlog's **relative** units, not man-days. Sprint sizes range 14–25 SP. | If a team's velocity is below a sprint's size, split the sprint; if above, merge adjacent sprints. |
| A-3 | Pre-sprint engineering scaffolding exists (monorepo, six service skeletons, Express + TypeScript setup, MongoDB driver per service, local MongoDB, base CI). If it does not, add it as **Sprint 0** before Sprint 1. | Sprint 1 gains a bootstrap task. |
| A-4 | The approved backlog is API/service-centred. Frontend/UI implementation is **not enumerated** in the 36 epics and is tracked separately; sprint acceptance here is API-level. | UI tickets must be scheduled alongside their API epics. |
| A-5 | Test infrastructure is available from Sprint 1: isolated test database per service, SSLCommerz/IPN mocks, controllable time for hold expiry, and a gateway contract-test harness. | Sprints carry a test-infrastructure task. |
| A-6 | The 11 resolved open questions in `docs/09` §12 are the behavioural baseline (e.g., browser redirects never change booking state; only server-to-server IPN does). | Behavioural acceptance changes. |
| A-7 | SSLCommerz **sandbox** credentials and a reachable IPN callback URL are available by Sprint 5. | Payment epics in Sprint 5 slip. |
| A-8 | Gap-fillers G-1…G-5 (§12) are **provisional** and require product-owner approval before being treated as committed scope. | The strict-backlog plan cannot demonstrate a published, searchable trip (§12.2). |

### 1.3 Definition of Done applied to every sprint

A sprint is done only when all of the following hold for every selected epic:

- The epic meets its backlog `Definition of Done`.
- Business logic is separate from controllers; inputs are validated with Zod; authorization is enforced in the owning service.
- **Unit tests** cover each business rule and boundary added in the sprint.
- **Integration/endpoint tests** exercise every new or changed route against a real (test) database.
- **Contract tests** cover every new/changed gateway↔service call against the OpenAPI contract.
- Audit entries are written for all mutations.
- No cross-service database access, no cross-database relations, no transaction spanning services.
- `docs/openapi.yaml` (and `docs/08`–`docs/10` where behaviour is clarified) is updated in the same change.
- CI is green: lint, type-check, unit, integration, contract, OpenAPI lint.
- No secret is hardcoded or logged.
- A scripted demo of the sprint's user-visible flow passes.

---

## 2. Sprint Sequence at a Glance

| Sprint | Goal | Epics | Approved SP | Cumulative SP | Milestone |
|---|---|---|---|---|---|
| 1 | Identity, registration, sessions, RBAC, secrets | STY-01, 02, 03, 04, 36 | 16 | 16 | Trusted identity for every later call |
| 2 | Admin account foundation and operator onboarding | STY-05, 22, 23, 24, 25, 26 | 25 | 41 | A real operator can be approved and can sign in |
| 3 | Catalog: stations, trains, routes | STY-06, 27, 07, 08 | 18 | 59 | An approved operator owns bookable inventory definitions |
| 4 | Trips, publish, public search | STY-09, 10, 11, 12 (+G-1, G-2) | 16 | 75 | A trip can be published and found publicly |
| 5 | Booking, seat hold, payment core | STY-13, 14, 15, 18, 19 | 23 | 98 | A passenger can hold seats, pay, and be confirmed by IPN |
| 6 | Passenger booking views, status, retry | STY-16, 17, 20, 21 (+G-3, G-4) | 14 | 112 | Full passenger MVP, end to end |
| 7 | Admin oversight and audit views | STY-28, 29, 30, 31 | 18 | 130 | Operators and bookings are observable |
| 8 | Hardening, full test matrix, docs, CI/CD | STY-32, 33, 34, 35 | 18 | 148 | Release-ready |

**Coverage check:** 36/36 epics scheduled; 148/148 approved story points allocated. See §12.

---

## 3. Sprint 1 — Identity, Registration, Sessions, and RBAC

### Sprint goal
Establish the authentication and authorization backbone: passenger registration, operator self-registration with `pending` status, sign-in with a strict 24-hour session, sign-out, role/ownership enforcement, and environment-driven secrets. Every later sprint depends on this.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-01 | Passenger registration | 3 | None |
| STY-02 | Operator self-registration (`pending`) | 5 | STY-01 |
| STY-03 | Sign in, session, sign out | 3 | STY-01 |
| STY-04 | Role-based access control | 3 | STY-03 (stricter reading; see R-1) |
| STY-36 | Secrets and environment configuration | 2 | None |

### Planned deliverables
- `POST /api/auth/sign-up/email` — passenger account, role `passenger`, `operatorStatus none`, hashed password, audit entry, `200`.
- `POST /api/v1/auth/register-operator` — operator account with `operatorStatus pending`, no session issued, no partial account on failure, audit entry.
- `POST /api/auth/sign-in/email` — HttpOnly, Secure, SameSite=Lax session cookie, `Max-Age=86400`, no sliding refresh.
- `POST /api/auth/sign-out` — clears the cookie (UC-P-03).
- Shared RBAC middleware/guard per AC-X-3: gateway authenticates and forwards identity; the owning service authorizes and returns `403` on role/ownership failure.
- Environment loader with fail-fast startup validation for DB URLs, service tokens, JWT secret, SSLCommerz keys; secret-scanning check in CI.
- **Test obligations:** registration/sign-in/session-expiry tests; 401 vs 403 matrix; cookie flags; RBAC allow/deny for every protected skeleton route; startup-fails-without-secret test; contract tests for auth routes.
- **Provisional gap-filler:** G-5 profile read/update (`FR-AUTH-5`, UC-P-04), only if approved.

### Dependencies and risks
- **Internal order:** STY-01 → {STY-02, STY-03} → STY-04. STY-36 is independent and can start first.
- **Unblocks:** STY-05/22/27 (Sprint 2), STY-13 (Sprint 5), STY-16 (Sprint 6).
- **Risks:** Better Auth schema drift and MongoDB migration conflicts; session revocation timing (must take effect ≤10 s); cookie flag mistakes; secrets leaking into logs.
- **Mitigations:** migration lock; OpenAPI type lint; server-side session revocation hook; cookie-flag assertion test; secret scanning + redaction test.

### Estimated workload
**16 approved SP** (3 + 5 + 3 + 3 + 2); cumulative 16. G-5 is unestimated pending approval and excluded.

### Sprint acceptance criteria
- [ ] AC-AUTH-1.1–1.5 pass: passenger registration `200`, validation errors field-level, password hashed, duplicate email `422`, audit entry.
- [ ] AC-AUTH-7.1–7.5 pass: operator registration creates `pending` account, no session, no partial record on failure.
- [ ] AC-AUTH-3.1–3.5 pass: cookie flags correct, protected route `200` with session, `401` after 24 h, sign-out clears cookie.
- [ ] AC-AUTH-6.1–6.5 pass: every protected route enforces role and ownership; cross-owner access `403`; no bypass.
- [ ] AC-NFR-8.1 passes: startup fails fast when a required secret is missing; no credential in repo or logs.
- [ ] Unit, integration, contract tests and CI are green; scripted demo: register → sign in → call protected route → sign out.

---

## 4. Sprint 2 — Admin Account Foundation and Operator Onboarding

### Sprint goal
Give admins the controls needed for a real operator to enter the system: list/search users, change roles, activate/deactivate accounts, prevent self-deactivation, approve/reject operator applications, and suspend/reactivate approved operators. This removes any need to seed operators for later sprints.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-05 | Admin cannot deactivate own account | 2 | STY-04 |
| STY-22 | Admin lists and searches users | 5 | STY-04, STY-36 |
| STY-23 | Admin changes a user's role | 5 | STY-22 |
| STY-24 | Admin activates/deactivates a user account | 3 | STY-23 |
| STY-25 | Admin reviews operator applications | 5 | STY-23 |
| STY-26 | Admin suspends/reactivates an operator | 5 | STY-25 |

### Planned deliverables
- `GET /api/v1/admin/users` — `q`, `role`, `isActive` filters, pagination, `403` for non-admin.
- `PATCH /api/v1/admin/users/{userId}/role` — role change; self-demotion of the last active admin blocked with `409 INVALID_STATE_TRANSITION`; role→operator sets `operatorStatus approved`; sessions revoked; audit entry.
- `PATCH /api/v1/admin/users/{userId}/status` — activate/deactivate; deactivation revokes all sessions; reactivation allows sign-in; `404` unknown user.
- `GET /api/v1/admin/operators?status=pending` + `POST /api/v1/admin/operators/{operatorId}/approve` and `.../reject` — conditional `pending → approved|rejected`, reason recorded, audit entry.
- `POST /api/v1/admin/operators/{operatorId}/suspend` and `.../reactivate` — `approved ↔ suspended`, sessions revoked on suspension, `409` on invalid transitions.
- Admin self-deactivation guard (STY-05) wired into status/role mutations.
- **Test obligations:** last-admin demotion race (C-13), double-approval race (C-12), suspension vs pending `409`, revocation-vs-request (C-16), role/ownership matrix, audit assertions, contract tests.
- **Parallelisation:** STY-22 first; then STY-23; STY-24/25 in parallel; STY-26 after STY-25.

### Dependencies and risks
- **Depends on:** Sprint 1 (STY-04, STY-36); operator accounts from STY-02.
- **Unblocks:** STY-27 (Sprint 3), and real operator onboarding for Sprints 3–5.
- **Risks:** last active admin removed; sessions surviving deactivation/suspension; invalid operator state transitions; concurrent approvals.
- **Mitigations:** admin-count check inside the same transaction; server-side session deletion; conditional updates on current status; `409` on races; audit every transition.

### Estimated workload
**25 approved SP** (2 + 5 + 5 + 3 + 5 + 5); cumulative 41.

### Sprint acceptance criteria
- [ ] AC-ADM-1.1–1.10 pass: user list filters, pagination, admin-only access, role change, session revocation.
- [ ] AC-ADM-2.1–2.11 pass: approve/reject/suspend/reactivate, invalid transitions `409`, approved operator can sign in, rejected/suspended operator blocked from operator actions.
- [ ] AC-ADM-5.6 passes: an admin cannot deactivate or demote their own last-active-admin account (`409`), and the attempt is audited.
- [ ] Concurrency tests C-12, C-13, C-16 pass.
- [ ] Unit, integration, contract tests and CI are green; scripted demo: operator registers → admin approves → operator signs in.

---

## 5. Sprint 3 — Catalog: Stations, Trains, and Routes

### Sprint goal
Let an approved operator build the inventory definitions the rest of the product needs: admin-managed stations, operator-owned trains, and operator-owned routes with validated bounds and strict ownership.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-06 | Station catalog (admin) | 5 | STY-04 |
| STY-27 | Admin manages the station catalog | 3 | STY-04 |
| STY-07 | Operator-owned trains | 5 | STY-06, STY-04 |
| STY-08 | Operator-owned routes | 5 | STY-06, STY-04 |

> **R-2:** STY-06 and STY-27 are the same station-catalog capability (the backlog marks STY-27 as a duplicate). Implement once; STY-27's acceptance is the admin-facing verification of the STY-06 endpoints. Do not build two station implementations.

### Planned deliverables
- Station CRUD: `POST/GET /api/v1/stations`, `PATCH /api/v1/stations/{stationId}` (including `{ "isActive": false }` to deactivate); code `^[A-Z0-9]{2,8}$`, unique, inactive stations hidden from public reads, `409` on duplicate, `409 RESOURCE_IN_USE` when referenced.
- Train CRUD scoped to owner: `POST/GET /api/v1/trains`, `PATCH /api/v1/trains/{trainId}` (including `{ "isActive": false }` to deactivate); code unique per operator; `totalSeats` 1–65; `403` cross-owner; not deletable while referenced by a non-cancelled trip.
- Route CRUD scoped to owner: `POST/GET /api/v1/routes`, `PATCH /api/v1/routes/{routeId}` (including `{ "isActive": false }` to deactivate); 2–20 ordered stops, non-decreasing offsets, unique stations; code unique per operator; `403` cross-owner; inactive if referenced by a published trip.
- **Test obligations:** station-code boundary (`2`, `8`, `1`, `9` chars, lowercase), duplicate `409`, resource-in-use `409`; train seat bounds `1/65/0/66`; route stop bounds `2/20/1/21`; ownership matrix; audit assertions; contract tests.

### Dependencies and risks
- **Depends on:** Sprint 1 (RBAC) and Sprint 2 (approved operator exists).
- **Internal order:** STY-06 first; STY-07 and STY-08 in parallel afterwards.
- **Unblocks:** STY-09 (Sprint 4), STY-11 (Sprint 4), STY-28 (Sprint 7).
- **Risks:** code collisions; seat-count and stop-count bounds drifting from the OpenAPI contract; deleting inventory still in use.
- **Mitigations:** unique indexes; shared Zod bound constants matching `docs/05` §9; `409 RESOURCE_IN_USE` checks; boundary tests in CI.

### Estimated workload
**18 approved SP** (5 + 3 + 5 + 5); cumulative 59. STY-27 adds verification effort, not a second implementation.

### Sprint acceptance criteria
- [ ] AC-CAT-1.1–1.8 pass for station create/update/deactivate, code format, uniqueness, inactive filtering, and audit.
- [ ] AC-CAT-2.1–2.7 pass for owner-scoped train CRUD, seat bound 1–65, cross-owner `403`, in-use `409`, audit.
- [ ] AC-CAT-6.1, 6.2, 6.3, 6.5, 6.7 pass for the train and route facets (owner updates, cross-owner `403`, admin oversight, ownership immutability, audit); their draft-trip facets are re-verified in Sprint 4. AC-CAT-6.4 (published immutability) and 6.6 (in-use) need trips and close in MS-05. Route validation is proven by UC-O-04 and the boundary matrix (2–20 stops) because routes have no numbered FR and no AC-CAT-3.x criteria — see `docs/13` N-1.
- [ ] Boundary and ownership tests pass; contract tests and CI green; scripted demo: admin creates stations, operator creates a train and route.

---

## 6. Sprint 4 — Trips, Publish, and Public Search

### Sprint goal
Turn catalog definitions into bookable, discoverable trips: draft creation and editing, publish to booking-side inventory, public search, and public trip detail. This is the first point where the passenger-facing product becomes visible.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-09 | Draft trip creation | 5 | STY-07, STY-08 |
| STY-10 | Draft trip editing/deletion | 3 | STY-09 |
| STY-11 | Public trip search | 5 | STY-06, STY-08 |
| STY-12 | Trip detail and seat availability | 3 | STY-11 |
| **G-1** | **Publish a trip** (provisional, not in approved backlog) | — | STY-09 |
| **G-2** | **Operator cancel a published trip** (provisional, not in approved backlog) | — | STY-09, G-1 |

### Planned deliverables
- `POST /api/v1/trips` — own active train + route, future departure and later arrival, 1–10 coaches with unique codes, classes, integer fares, seats summing 1–65; snapshot names; `status=draft`; not searchable.
- `PATCH/DELETE /api/v1/trips/{tripId}` — editable only while `draft`; coach replacement blocked with `409` if bookings exist; published trips immutable; audit entries.
- `POST /api/v1/trips/{id}/publish` (G-1) — ownership/admin check, re-validate seats+positive fare+future departure, idempotent inventory upsert in `booking-service` (`publish:<tripId>:<version>`), then `status=published`; `400` invalid, `503` if inventory unavailable, `409` if already published/cancelled.
- `POST /api/v1/trips/{id}/cancel` (G-2) — `409 TRIP_HAS_BOOKINGS` when confirmed bookings exist; releases open inventory; audit.
- `GET /api/v1/trips?origin=&destination=&date=` — public, Asia/Dhaka day window, published + future + available seats only, paginated, `availableSeatCount`, integer `minFare`, no internal fields, `400` on bad params.
- `GET /api/v1/trips/{id}` — public detail: train, route, times, seat/class summaries, `minFare`; no passenger/payment data.
- **Test obligations:** coach-sum validation, publish idempotency/ambiguous retry, publish-vs-booking race (C-10/C-11 with G-2), search date-window boundaries, pagination, no-draft leakage, public-field whitelist, contract tests.

### Dependencies and risks
- **Depends on:** Sprint 3 (STY-07, STY-08, STY-06) and Sprint 2 (approved operator).
- **Internal order:** STY-09 → STY-10; STY-11 → STY-12; G-1 after STY-09; G-2 after G-1.
- **Unblocks:** STY-13 (Sprint 5), STY-29 (Sprint 7).
- **Risks:** publish/inventory partial failure across services; search leaking drafts or internal fields; date-window/timezone errors; coach seats not summing.
- **Mitigations:** idempotency key + compensating retry; conditional status transition; timezone-fixed tests; strict response whitelist; sum and bound validation.

### Estimated workload
**16 approved SP** (5 + 3 + 5 + 3); cumulative 75. G-1/G-2 are unestimated and excluded pending approval (§12.2); without them a publish/search demo is not possible.

### Sprint acceptance criteria
- [ ] AC-CAT-3.1–3.7, 4.1–4.5, 5.1–5.5 pass for draft creation and coach/seat/fare validation.
- [ ] AC-CAT-6.1–6.7 pass for draft edit/delete, immutability of published trips, and booking-exists `409`.
- [ ] AC-SRCH-1.1–1.7, 2.1–2.7, 3.1–3.7, 4.1–4.6 pass for search and detail, including date window, availability, and `400` handling.
- [ ] If G-1 approved: AC-CAT-7.1–7.6 pass (publish, invalid `400`, inventory `503`, idempotent retry, `403/409`, appears in search).
- [ ] If G-2 approved: AC-CAT-8.1–8.7 pass for operator cancel, `TRIP_HAS_BOOKINGS`, and the cancel-vs-booking race.
- [ ] Contract tests and CI green; scripted demo: operator publishes a trip and a public caller finds it.

---

## 7. Sprint 5 — Booking, Seat Hold, and Payment Core

### Sprint goal
Deliver the economic core: atomic seat holds, idempotent booking creation, automatic expiry, SSLCommerz checkout, and trusted server-to-server IPN confirmation. After this sprint a passenger can complete a real booking and payment cycle.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-13 | Create booking and hold seats | 5 | STY-11, STY-04 |
| STY-14 | Idempotent booking creation | 3 | STY-13 |
| STY-15 | Hold expiry and release | 5 | STY-13 |
| STY-18 | SSLCommerz hosted checkout initiation | 5 | STY-13 |
| STY-19 | Verified IPN processes payment | 5 | STY-13, STY-18 |

### Planned deliverables
- `POST /api/v1/bookings` — 1–6 seats, atomic `AVAILABLE → HELD`, `pending_payment`, `holdExpiresAt = createdAt + 10 min`, server-computed total, unique PNR, one manifest row per seat; `400` on 0/7+ seats or invalid seat.
- Idempotency — `Idempotency-Key` scoped per user; replay returns the original booking `200` with `Idempotent-Replayed: true`; missing/invalid key `400`.
- Expiry worker — every 60 s, `JobLock` lease, batch 100, conditional `pending_payment && holdExpiresAt <= now → expired`, seats back to `AVAILABLE`, no oversell.
- `POST /api/v1/bookings/{bookingId}/payments` — HTTPS hosted URL, server-generated `tranId`, amount equal to booking total, no card data.
- IPN endpoint — signature verification, `confirmed` transition, `HELD → BOOKED`, one ticket per passenger, inventory booked count, duplicate IPN safe, `200` to provider.
- **Test obligations:** oversell C-1/C-2/C-14, expiry worker race C-15, duplicate IPN C-8, late IPN C-9, checkout amount tampering, idempotency replay, ticket-per-passenger, contract tests.

### Dependencies and risks
- **Depends on:** Sprint 4 (published, searchable trip), Sprint 1 (passenger auth).
- **Internal order:** STY-13 first; STY-14, STY-15, STY-18 in parallel; STY-19 after STY-18.
- **Unblocks:** STY-20/21/29/30/31 (Sprints 6–7).
- **Risks:** double-hold/oversell; worker double-processing; duplicate or forged IPN; amount manipulation; partial cross-service failure at publish/booking boundary.
- **Mitigations:** conditional atomic updates, unique seat constraints, `JobLock` lease, signature verification + status guard, server-side amount, idempotency keys.

### Estimated workload
**23 approved SP** (5 + 3 + 5 + 5 + 5); cumulative 98.

### Sprint acceptance criteria
- [ ] AC-BOOK-1.1–1.7, 2.1–2.8, 6.1–6.6 pass: hold created, 1–6 seats, 10-minute expiry, PNR, no double-hold.
- [ ] AC-BOOK-3.1–3.4, 3.6 pass: manifest required per seat, NID optional, length/phone bounds, create-time validation.
- [ ] AC-BOOK-4.1–4.5 and 5.1–5.5 pass: server-generated unique PNR, BDT total, client amount ignored.
- [ ] AC-BOOK-11.1, 11.2, 11.4–11.8 pass; AC-BOOK-11.3 (payment confirmation) closes with the IPN work in this sprint.
- [ ] AC-BOOK-9.1–9.7 pass: idempotent replay, per-user key, invalid key `400`.
- [ ] AC-BOOK-7.1–7.9 pass: worker releases expired holds, batch/lease behaviour, no oversell.
- [ ] AC-PAY-1.1–1.4, 2.1–2.5, 3.1–3.4 pass: hosted checkout URL, server amount/tranId, no card data.
- [ ] AC-PAY-4.1–4.6, 5.1–5.6, 7.1–7.8 pass: verified IPN confirms, seats booked, tickets issued, duplicate safe.
- [ ] AC-PAY-6.1–6.5, 10.1–10.4, 11.1, 11.3, 11.5 pass: IPN idempotency, no card data stored, sandbox credentials only (production-only 11.2/11.4 defer to MS-11).
- [ ] Concurrency tests C-1, C-2, C-8, C-9, C-14, C-15 pass; contract tests and CI green; scripted demo: search → book → checkout → simulated verified IPN → confirmed.

---

## 8. Sprint 6 — Passenger Booking Views, Status, and Payment Retry

### Sprint goal
Complete the passenger-facing MVP: view own bookings and detail/manifest/tickets with role-based NID masking, expose the four approved statuses, and handle verified failure plus retry-while-held. This closes the loop for a real passenger.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-16 | Passenger views own bookings | 3 | STY-03 |
| STY-17 | Passenger views booking detail, manifest, tickets | 3 | STY-16 |
| STY-20 | Payment failure and retry | 5 | STY-19 |
| STY-21 | Payment status visible to passenger | 3 | STY-19 |
| **G-3** | **Operator views bookings on own trips** (provisional) | — | STY-19 |
| **G-4** | **Operator views manifest/tickets on own trips** (provisional) | — | G-3 |

### Planned deliverables
- `GET /api/v1/bookings` — authenticated caller sees only their own bookings; paginated; `401` without session; status filter.
- `GET /api/v1/bookings/{id}` — manifest (name + phone per seat), tickets with status/seat, NID masked for non-owner/non-admin, full NID for owner/admin with authority; `403` otherwise.
- Verified failure IPN → `failed` + seats released; browser cancel leaves `pending_payment` until expiry (no state change from redirect).
- Retry while `pending_payment` and hold valid; new `tranId` per retry; `confirmed`/`expired` terminal (`409`).
- Status enum exactly `pending_payment | confirmed | expired | failed`, snake_case in API, no internal seat state exposed.
- **Test obligations:** own-booking scoping, NID masking matrix, browser-cancel vs IPN, retry concurrency C-18, terminal-state rejection, status filter, contract tests.
- **Parallelisation:** STY-16 → STY-17; STY-20 and STY-21 can run in parallel after STY-19.

### Dependencies and risks
- **Depends on:** Sprint 5 (STY-19) and Sprint 1 (STY-03).
- **Unblocks:** Sprint 7 admin booking views (shared booking data), Sprint 8 tests.
- **Risks:** cross-passenger data leak; NID over-exposure; confusing browser-cancel with failure; retry resurrecting a terminal booking.
- **Mitigations:** owner-scoped queries, role-based field projection, explicit IPN-only state transitions, terminal-state guard, concurrency tests.

### Estimated workload
**14 approved SP** (3 + 3 + 5 + 3); cumulative 112. G-3/G-4 are unestimated and excluded pending approval; if deferred, operator booking visibility is post-MVP.

### Sprint acceptance criteria
- [ ] AC-BOOK-8.1, 8.2, 8.6–8.9 pass: own-bookings list scoped to caller, pagination, `401` without session, manifest/ticket detail, NID masking per role, `403` for unauthorized callers. AC-BOOK-8.3 and the owning-operator part of 8.5 are conditional on G-3/G-4; AC-BOOK-8.4 and the admin part of 8.5 close in Sprint 7.
- [ ] AC-BOOK-3.5 and 3.7 pass: manifest/ticket detail exposes only the owner's fields.
- [ ] AC-PAY-8.1–8.7 pass: verified failure `failed` + release; browser cancel leaves `pending_payment`; no oversell.
- [ ] AC-PAY-9.1–9.7 pass: retry while held works with a new `tranId`; confirmed/expired cannot retry.
- [ ] AC-BOOK-10.1–10.6 pass: four statuses only, snake_case, approved labels, status filter.
- [ ] Concurrency test C-18 passes; contract tests and CI green; scripted demo A: full passenger journey. Demo B (if G-3/G-4 approved): operator sees the booking on their trip.
- [ ] **End-to-end MVP sign-off:** register → sign in → (operator) catalog → publish → search → book → pay → IPN confirm → view own booking/status.

---

## 9. Sprint 7 — Admin Oversight and Audit Views

### Sprint goal
Give admins the oversight they need over operator resources, bookings, payments, and the audit trail, without adding manual confirm/refund powers.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-28 | Admin oversees operator resources | 5 | STY-27, STY-07, STY-08 |
| STY-29 | Admin views all bookings | 5 | STY-13 |
| STY-30 | Admin views payments and reconciliation flags | 5 | STY-29 |
| STY-31 | Admin views audit log | 3 | STY-29 |

### Planned deliverables
- Admin resource oversight: list/filter all operators' trains, routes, trips; update/soft-deactivate; edit draft, publish, cancel, delete draft; all mutations audited with admin as actor; `403` non-admin.
- `GET /api/v1/admin/bookings` — filters (`status`, `pnr`, `userId`, `tripId`, date), pagination, user email + trip summary; detail with manifest/tickets (admin view); no manual confirm/refund endpoint.
- `GET /api/v1/admin/payments` — filters (`status`, `needsReview`, `bookingId`, date), pagination; late successes, failed/cancelled visible; no manual confirm/refund.
- `GET /api/v1/admin/audit-logs` — filters (`entityType`, `entityId`, `actorId`, `action`, date), pagination, redacted before/after; append-only; no edit/delete.
- **Test obligations:** admin-only matrix, filter/pagination, audit redaction, append-only, oversight mutation audit, contract tests.

### Dependencies and risks
- **Depends on:** Sprint 3 (STY-07/08/27), Sprint 5 (STY-13), Sprint 2 (admin identity).
- **Internal order:** STY-28 and STY-29 can run in parallel; STY-30 and STY-31 after STY-29.
- **Unblocks:** Sprint 8 (tests cover these endpoints).
- **Risks:** audit leakage of secrets/PII; admin bypass of normal lifecycle rules; accidental manual payment mutation.
- **Mitigations:** redaction projection, append-only storage, no mutating payment routes, audit tests, role-matrix tests.

### Estimated workload
**18 approved SP** (5 + 5 + 5 + 3); cumulative 130.

### Sprint acceptance criteria
- [ ] AC-CAT-8.1–8.7 pass for admin resource oversight and cancellation authority.
- [ ] AC-ADM-3.1–3.8 pass for admin booking and payment lists, filters, pagination, and `403`.
- [ ] AC-ADM-4.1–4.9 pass for audit-log filtering, redaction, append-only behaviour, and `403`.
- [ ] No manual confirm/refund endpoint exists.
- [ ] Contract tests and CI green; scripted demo: admin finds a booking by PNR, inspects its payment, and views the matching audit entries.

---

## 10. Sprint 8 — Hardening, Full Test Matrix, Documentation, and CI/CD

### Sprint goal
Prove the system under the approved concurrency matrix, synchronise the OpenAPI contract, finalise documentation, and make every service deployable through CI/CD with health checks.

### Selected epics and task IDs
| Epic | Title | SP | Dependencies |
|---|---|---:|---|
| STY-32 | Unit and integration tests for critical paths | 8 | STY-13…STY-31 |
| STY-33 | OpenAPI specification kept in sync | 3 | STY-13…STY-31 |
| STY-34 | Documentation kept current | 2 | STY-32, STY-33 |
| STY-35 | CI/CD pipeline for deployment | 5 | STY-32, STY-33 |

### Planned deliverables
- Consolidated automated suite for **C-1…C-18**: concurrent bookings, confirmation-vs-expiry, duplicate IPN, late IPN, concurrent publish, cancel-vs-booking, double approval, last-admin demotion, two pending bookings, two workers, revocation-vs-request, concurrent registration, concurrent payment retries.
- Gateway↔service **contract tests** for every endpoint against `docs/openapi.yaml`.
- OpenAPI lint (`npm run lint:openapi`), schema/bound alignment, zero unaccepted mismatches.
- Documentation reconciliation: `docs/08`, `docs/09`, `docs/10` consistent; every FR has an AC; open questions recorded.
- CI/CD: lint → type-check → unit → integration → contract → OpenAPI lint on every PR; per-service deploy; `/health` (200) and `/ready` (503 when DB unavailable); staged rollout and rollback.
- **Test obligations:** full matrix green on main; deterministic time control for expiry; queued/leased workers in tests; coverage report published.

### Dependencies and risks
- **Depends on:** all functional sprints (STY-13…STY-31).
- **Internal order:** STY-32 and STY-33 in parallel; STY-34 and STY-35 after both.
- **Risks:** flaky race tests; contract drift; deploy failing on missing secrets/health checks.
- **Mitigations:** test clocks, `JobLock` in tests, deterministic fixtures; contract lint as a required check; startup validation + readiness probes; rollback script.

### Estimated workload
**18 approved SP** (8 + 3 + 2 + 5); cumulative 148.

### Sprint acceptance criteria
- [ ] AC-NFR-12.1 and AC-NFR-13.1 pass; all C-1…C-18 tests pass repeatably in CI.
- [ ] OpenAPI lint passes with no unaccepted mismatch; every implemented endpoint documented and vice versa.
- [ ] `docs/08`–`docs/10` are current and internally consistent; no FR without an AC.
- [ ] Pipeline runs on every PR; main is green; each service deploys; `/health` returns 200 and `/ready` returns 503 when the DB is unreachable.
- [ ] No secrets in code, images, or logs; secret scanning enabled.
- [ ] Release checklist and rollback procedure demonstrated.

---

## 11. Cross-Sprint Testing Strategy

| Layer | When | Owner / epic |
|---|---|---|
| Unit tests for business rules and boundaries | Every sprint, same change | Each selected epic |
| Endpoint/integration tests against test DB | Every sprint | Each selected epic |
| Gateway↔service contract tests | Every sprint, for changed routes | STY-32 harness, used incrementally |
| Concurrency cases introduced by the sprint | Same sprint | STY-32 harness, used incrementally |
| Full C-1…C-18 matrix regression | Sprint 8 | STY-32 |
| OpenAPI lint | Every PR | STY-33 |
| Health/readiness and deployment smoke | Sprint 8 | STY-35 |

Testing is **not** a final-sprint phase: the harness is built early (A-5) and each sprint adds the cases its epics create. Sprint 8 consolidates and hardens; it does not discover the tests for the first time.

---

## 12. Coverage Reconciliation

### 12.1 Approved backlog coverage

| Sprint | Epics | SP |
|---|---|---:|
| 1 | STY-01, 02, 03, 04, 36 | 16 |
| 2 | STY-05, 22, 23, 24, 25, 26 | 25 |
| 3 | STY-06, 27, 07, 08 | 18 |
| 4 | STY-09, 10, 11, 12 | 16 |
| 5 | STY-13, 14, 15, 18, 19 | 23 |
| 6 | STY-16, 17, 20, 21 | 14 |
| 7 | STY-28, 29, 30, 31 | 18 |
| 8 | STY-32, 33, 34, 35 | 18 |
| **Total** | **36 epics** | **148** |

### 12.2 Gap register (provisional, requires approval)

The approved backlog does not contain an epic for the following use cases/requirements. They are listed here rather than silently added. Items marked **essential** block a demonstrable end-to-end MVP.

| ID | Gap | Requirement / UC | Why it matters | Provisional placement | Status |
|---|---|---|---|---|---|
| G-1 | Publish a trip | FR-CAT-7, UC-O-07 | Without publish, no trip is searchable or bookable; `AC-CAT-7.1–7.6` are otherwise unowned | Sprint 4 (with STY-09/10) | **Essential — approval required** |
| G-2 | Operator cancels a published trip | FR-CAT-8, UC-O-08 | Trip lifecycle and the cancel-vs-booking race (C-11); admin-only cancel exists in STY-28 | Sprint 4 | **Essential — approval required** |
| G-3 | Operator views bookings on own trips | FR-BOOK-8, UC-O-09 | Operator cannot see demand on their trips | Sprint 6 | Should — approval required |
| G-4 | Operator views manifest/tickets on own trips | FR-BOOK-3, FR-BOOK-8, UC-O-10 | Operator cannot service passengers | Sprint 6 (after G-3) | Should — approval required |
| G-5 | Passenger views/updates own profile | FR-AUTH-5, UC-P-04 | Only uncovered auth FR | Sprint 1 | Should — approval required |

**Handling rule:** If G-1/G-2 are not approved, Sprint 4 delivers drafts + search infrastructure but a published-trip demo is impossible; Sprint 5/6 payment work cannot be demonstrated end to end. If G-3/G-4 are not approved, operator booking visibility is post-MVP. G-5 can be deferred without blocking the MVP.

### 12.3 Reconciliation notes

| ID | Observation | Resolution used in this plan |
|---|---|---|
| R-1 | `docs/10` lists STY-04 → STY-03, while `docs/11` lists STY-04 as no-dependency. | Use the stricter order: STY-03 before STY-04. Both are in Sprint 1, so no schedule change. |
| R-2 | STY-06 and STY-27 are the same station-catalog capability. | Implement once in Sprint 3; STY-27 is acceptance/verification, not a second build. |
| R-3 | UC-P-03 (sign out) has no epic. | Covered by STY-03's DoD ("sign-out clears cookie"); no separate item. |
| R-4 | FR-BOOK-4/5/11, FR-PAY-6, and FR-PAY-10/11 are not named in epic text. | Implicitly covered by STY-13 (PNR, server-computed total, single booking transaction), STY-15/STY-19 (atomic state and idempotent IPN), and STY-18/STY-36 (no card data, env credentials). The next backlog revision should add the explicit links. |
| R-5 | Frontend/UI has no approved epics. | API-level acceptance only; UI tracked separately (A-4). |
| R-6 | `docs/11` §5 places admin work in Phase 5. | This plan moves admin account/onboarding work to Sprint 2 because its only hard dependencies are STY-04 + STY-36, and doing so removes the need to seed approved operators for Sprints 3–5. Dependency-safe. |

---

## 13. End-to-End MVP Milestones

| Milestone | After sprint | Demonstrable outcome |
|---|---|---|
| M1 — Trusted identity | 1 | Register, sign in, sign out, role checks, secrets validated |
| M2 — Real operator onboarding | 2 | Operator registers → admin approves → operator signs in |
| M3 — Inventory definitions | 3 | Stations, trains, routes created with validated bounds |
| M4 — Published and discoverable | 4 | Operator publishes a trip; public search and detail return it (requires G-1/G-2) |
| M5 — Paid and confirmed | 5 | Passenger holds seats, checks out, verified IPN confirms and issues tickets |
| M6 — **Working end-to-end MVP** | 6 | Full journey: register → search → book → pay → confirm → view booking/status/retry |
| M7 — Observable | 7 | Admin oversight of resources, bookings, payments, audit |
| M8 — Release-ready | 8 | Full concurrency matrix, contract sync, docs, CI/CD, health checks |

---

## 14. Provisional Timeline (adjustable)

No team size, velocity, availability, or deadline is known. The plan therefore defines an **ordered sequence of 8 sprint slots** with relative sizes. Convert to calendar only after measuring velocity.

| Sprint | Approved SP | Cumulative SP | Provisional slot |
|---|---:|---:|---|
| 1 | 16 | 16 | Sprint slot 1 |
| 2 | 25 | 41 | Sprint slot 2 |
| 3 | 18 | 59 | Sprint slot 3 |
| 4 | 16 | 75 | Sprint slot 4 |
| 5 | 23 | 98 | Sprint slot 5 |
| 6 | 14 | 112 | Sprint slot 6 |
| 7 | 18 | 130 | Sprint slot 7 |
| 8 | 18 | 148 | Sprint slot 8 |

**How to set dates (formula, not a commitment):**

- `sprints_needed ≈ ceil(148 / measured_velocity)`.
- If measured velocity is **below** a slot's size (e.g., 25 SP), split that sprint; do not extend it.
- If measured velocity is **well above** 25 SP, merge adjacent small sprints (e.g., 6+7 or 7+8), keeping dependency order.
- Example only: at an assumed 20 SP per 2-week sprint, ~8 slots (~16 weeks); at 30 SP, ~6 slots (~12 weeks); at 40 SP, ~4 slots (~8 weeks). These are illustrations of the formula, **not** team-capacity claims.

**Sequence is fixed; duration is not.** Dependency order in §15 must hold regardless of velocity.

---

## 15. Sprint Dependency Graph

```
Sprint 1  Identity / RBAC / Secrets
   │
   ▼
Sprint 2  Admin onboarding (approve operators)
   │
   ▼
Sprint 3  Catalog (stations → trains ‖ routes)
   │
   ▼
Sprint 4  Draft trips → publish (G-1) → search/detail
   │
   ▼
Sprint 5  Booking hold → idempotency → expiry worker → checkout → IPN
   │
   ▼
Sprint 6  Own bookings / manifest / status / failure & retry
   │
   ├──────────────► Sprint 7  Admin oversight / bookings / payments / audit
   │                        │
   ▼                        ▼
Sprint 8  Full C-1…C-18 matrix → OpenAPI sync → docs → CI/CD
```

**Within-sprint parallelism (safe to split across developers):**

| Sprint | Parallel branches |
|---|---|
| 1 | STY-01 → {STY-02, STY-03}; STY-36 independent |
| 2 | STY-22 → STY-23 → {STY-24, STY-25} → STY-26 |
| 3 | STY-06 → {STY-07, STY-08} |
| 4 | STY-09 → {STY-10, G-1 → G-2}; STY-11 → STY-12 |
| 5 | STY-13 → {STY-14, STY-15, STY-18} → STY-19 |
| 6 | {STY-16 → STY-17} ‖ {STY-20, STY-21} |
| 7 | STY-28 ‖ STY-29 → {STY-30, STY-31} |
| 8 | STY-32 ‖ STY-33 → {STY-34, STY-35} |

No circular dependencies. No sprint starts before every hard dependency from `docs/11` §1 is complete.

---

## 16. Consolidated Sprint Risks

| Risk | Sprints | Mitigation |
|---|---|---|
| Better Auth schema drift / MongoDB migration conflict | 1 | Migration lock; OpenAPI type lint; reviewed schema changes |
| Session not revoked within 10 s | 1, 2, 6 | Server-side session deletion; revocation-vs-request test (C-16) |
| Last active admin removed / self-deactivation | 2 | Transactional admin-count check; `409`; audit |
| Duplicate operator approval / invalid transitions | 2 | Conditional status updates; `409`; C-12 test |
| Bounds drift from OpenAPI (code, seats, stops, fare, phone, NID) | 3, 4 | Shared Zod constants from `docs/05` §9; boundary tests; lint |
| Publish ↔ inventory partial failure | 4, 5 | Idempotency key; compensating retry; `503` leaves draft |
| Search leaks drafts/internal fields; timezone drift | 4 | Response whitelist; Asia/Dhaka fixed tests |
| Seat oversell / double hold | 5 | Atomic conditional update; unique seat index; C-1/C-2/C-14 |
| Expiry worker double-processing | 5 | `JobLock` lease; conditional `holdExpiresAt <= now`; C-15 |
| Duplicate/forged IPN; amount tampering | 5 | Signature verification; status guard; server-computed amount; C-8/C-9 |
| Cross-passenger data leak / NID exposure | 6 | Owner-scoped queries; role-based projection |
| Browser cancel mistaken for failure | 6 | Only verified server-to-server IPN changes state |
| Retry resurrects terminal booking | 6 | Terminal-state guard; C-18 |
| Audit leaks secrets/PII | 7 | Redaction projection; append-only; no payment mutation routes |
| Flaky concurrency tests | 8 | Test clock; deterministic fixtures; `JobLock` in tests |
| OpenAPI/contract drift | 8 | Required lint check; contract tests |
| Deploy fails on missing secret/DB | 8 | Startup validation; `/health`, `/ready`; rollback |

---

## 17. Change Control

- This plan **does not modify** `docs/01`–`docs/11`. It sequences the approved backlog.
- **G-1…G-5** are proposals, not approved scope. Adding them requires an explicit product-owner decision and a backlog update (new epics or a documented scope amendment). Until then, sprint totals exclude them.
- If a gap is rejected, remove it from the sprint and record the resulting MVP limitation.
- If velocity is measured and a sprint must split or merge, keep the dependency order in §15 and keep each sprint's tests with its epics.
- Any change to an accepted requirement, endpoint, business rule, or resolved open question requires approval before it is reflected here.
