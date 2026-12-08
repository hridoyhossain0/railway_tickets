# 13 — Milestones and Release Plan (MVP)

**Status:** Complete

## 0. Purpose and Scope

This document defines the **measurable milestones** and the **release sequence** for the approved MVP. It sits on top of `docs/10-product-backlog.md` (what), `docs/11-dependency-map.md` (order constraints), and `docs/12-sprint-plan.md` (work containers).

- **Inputs:** `docs/01-requirements.md`, `docs/08-use-cases.md`, `docs/09-acceptance-criteria.md`, `docs/10-product-backlog.md`, `docs/11-dependency-map.md`, `docs/12-sprint-plan.md`.
- **This document is planning only.** It contains no application code and changes no approved requirement, endpoint, or decision.
- **It adds no scope.** Every milestone is composed of already-approved epics, plus the explicitly provisional gaps G-1…G-5 where noted.
- **It sets no calendar dates.** No start date, team size, velocity, availability, or deadline is assumed. Dates can only be derived after an agreed start date and measured velocity (§8).

---

## 1. Planning Model: Milestones, Sprints, Releases

| Concept | Definition | Changes what? | Source |
|---|---|---|---|
| **Milestone** | A verifiable state of the product, proven by cited acceptance criteria, concurrency cases, contract tests, and a demo | Nothing — it is a gate, not a work container | This document |
| **Sprint** | A time-boxed container of epics with a fixed Definition of Done | Scope per sprint | `docs/12` |
| **Release** | A tagged, deployable increment exposed to a named audience in a named environment | What is running where | This document §5 |

Key consequences:

- Milestones are **not** one-per-sprint. Sprint 5 is split into two milestones (booking core, then payment + tickets) because those are independently demonstrable and have different risk profiles. Sprint 8 is split into verification and deployment.
- A milestone can be **met inside a sprint**; the sprint still closes on its own Definition of Done.
- A release may combine milestones, but **no release may skip a milestone gate**. Production is reachable only through MS-11.
- `docs/12` §13 uses M1–M8 for sprint-level checkpoints. This document uses **MS-00…MS-11** to avoid collision; the mapping is in §7.2.

---

## 2. Measurement Rules

### 2.1 Gate types

Every milestone closes on evidence, not opinion. Each completion criterion is tagged with the gate it proves:

| Gate | Meaning | Evidence required |
|---|---|---|
| `AC` | The cited acceptance criteria pass | Test report with AC IDs mapped to test names |
| `CONC` | The cited concurrency/race cases pass repeatably | CI run of C-IDs, deterministic clock/locks |
| `CONTRACT` | Gateway↔service calls match `docs/openapi.yaml` | Contract test report + OpenAPI lint output |
| `SEC` | Authorization, session, and secret rules hold | 401/403 matrix, secret scan, redaction test |
| `OPS` | Service operability | `/health` 200, `/ready` 503 on DB loss, deploy + rollback log |
| `DEMO` | A scripted end-to-end flow runs without manual repair | Demo script committed and executed in staging |
| `SIGN` | A named decision or artefact is approved | Recorded sign-off reference |

### 2.2 Milestone states

`Not started → In progress → Met` with two side states, `At risk` and `Failed`.

A milestone is **Met** only when **all** of its criteria are evidenced **and** the sign-off is recorded. A milestone that passes its tests but has an open scope decision is `At risk`, not `Met`.

### 2.3 Defect severity (release-blocking)

This scale is used by every release gate in §5. It is a planning convention, not an approved product requirement.

| Severity | Definition | Blocks a release? |
|---|---|---|
| **P1** | Data loss, double-booking, payment confirmed without verification, auth bypass, secret exposure | Yes, always |
| **P2** | An approved AC/FR in the release scope fails, with no workaround | Yes |
| **P3** | An approved AC fails but a documented workaround exists | No, if recorded in release notes |
| **P4** | Cosmetic or documentation issue | No |

### 2.4 Evidence standard

- Every milestone has one **milestone record** (issue, wiki page, or `docs/releases/` entry) linking: CI run, test report, demo script/output, contract lint, and sign-off.
- A criterion with no linked evidence is **not met**, regardless of verbal confirmation.
- Demo scripts are committed and re-runnable; a one-off manual click-through is not evidence.

---

## 3. Milestone Summary

| ID | Milestone | Objective | Included task IDs | Approved SP | Target sprint |
|---|---|---|---|---|---|
| MS-00 | Planning baseline approved | Freeze the plan of record before any build starts | `docs/08`–`docs/13`; decisions OI-1…OI-11; gap decisions G-1…G-5 | 0 | Pre-Sprint 1 gate |
| MS-01 | Project foundation ready | A buildable, testable, deployable skeleton for all six services | FND-1…FND-9 (milestone-local) | 0 (pre-sprint, A-3) | Sprint 0, conditional |
| MS-02 | Identity, sessions, and roles | Every later call has a trusted, authorized caller | STY-01, 02, 03, 04, 36 | 16 | Sprint 1 |
| MS-03 | Operator onboarding and admin accounts | A real operator can be approved and can sign in; admins can manage accounts | STY-05, 22, 23, 24, 25, 26 | 25 | Sprint 2 |
| MS-04 | Catalog: stations, trains, routes | An approved operator owns validated inventory definitions | STY-06, 27, 07, 08 | 18 | Sprint 3 |
| MS-05 | Publish and trip discovery | A trip can be published, found publicly, and inspected | STY-09, 10, 11, 12 (+ G-1, G-2) | 16 | Sprint 4 |
| MS-06 | Booking and automatic seat hold/release | Seats are claimed atomically and released automatically; no oversell | STY-13, 14, 15 | 13 | Sprint 5 (first half) |
| MS-07 | Payment verification and ticket issuance | Money is verified server-side before confirmation; tickets are issued | STY-18, 19 | 10 | Sprint 5 (second half) |
| MS-08 | Passenger self-service and status | A passenger can retrieve, read, and act on their own booking | STY-16, 17, 20, 21 (+ G-3, G-4) | 14 | Sprint 6 |
| MS-09 | Admin oversight and audit | Operators, bookings, payments, and the audit trail are observable | STY-28, 29, 30, 31 | 18 | Sprint 7 |
| MS-10 | MVP verification | The approved concurrency matrix, contract, and docs are proven consistent | STY-32, 33, 34 | 13 | Sprint 8 (first half) |
| MS-11 | MVP deployment | Every service is deployable, observable, and rollback-safe | STY-35 | 5 | Sprint 8 (second half) |
| | **Total** | | **36/36 epics** | **148** | |

**Partition check:** 16 + 25 + 18 + 16 + 13 + 10 + 14 + 18 + 13 + 5 = **148 SP**. Milestones partition the approved backlog exactly; no epic is counted twice. MS-00/MS-01 carry no approved story points because they are document/plumbing gates (see §4.1).

---

## 4. Milestone Definitions

### MS-00 — Planning baseline approved

**Objective.** Freeze the plan of record — use cases, acceptance criteria, backlog, dependencies, sprint plan, and this release plan — and resolve the scope questions that would otherwise block later gates.

**Included task IDs.**

| ID | Item | Source |
|---|---|---|
| DOC-08 | Use cases complete (32 UCs, traceability) | `docs/08` |
| DOC-09 | Acceptance criteria complete (302 ACs, C-1…C-18, boundary matrix) | `docs/09` |
| DOC-10 | Product backlog (36 epics, 148 SP) | `docs/10` |
| DOC-11 | Dependency map (acyclic graph, critical path, risks) | `docs/11` |
| DOC-12 | Sprint plan (8 sprints, 36/36 epics, 148/148 SP) | `docs/12` |
| DOC-13 | Milestones and release plan (this document) | `docs/13` |
| DEC-OI | Disposition of OI-1…OI-11 recorded | `docs/09` §12 |
| DEC-G | Disposition of G-1…G-5 recorded | `docs/12` §12.2 |

**Expected deliverables.**
- The six planning documents above, internally consistent.
- A recorded decision on each gap: **approved**, **deferred**, or **rejected** — with the resulting MVP limitation written down.
- A recorded confirmation that the stricter interpretations in `docs/09` §12 remain the behavioural baseline (e.g., browser redirect never changes booking state; only verified server-to-server IPN does).

**Completion criteria.**
- [ ] `AC` 48/48 functional requirements trace to at least one AC (`docs/09` §11).
- [ ] `AC` 36/36 epics map to a milestone and a sprint; 148/148 SP allocated (`docs/12` §12.1, §3 here).
- [ ] `CONC` C-1…C-18 each have a defined scenario and expected outcome.
- [ ] `SIGN` Every gap G-1…G-5 has a recorded disposition. **G-1 and G-2 must be decided here**, because MS-05 cannot be met without them.
- [ ] `SIGN` Product owner signs off the baseline and this release plan.

**Dependencies.** None technical. Requires product-owner availability for the gap decisions.

**Target sprint.** Pre-Sprint 1 gate. No code starts before it closes.

**Exclusions.** No environments, no code, no vendor credentials.

---

### MS-01 — Project foundation ready

**Objective.** A buildable, testable, deployable skeleton for the six services, so Sprint 1 delivers behaviour rather than plumbing.

**Included task IDs.** Milestone-local checklist items, **not backlog epics** and **not counted in the 148 SP** (per `docs/12` A-3, this scaffolding is assumed to exist before Sprint 1).

| ID | Item |
|---|---|
| FND-1 | Monorepo/workspaces; strict TypeScript base config; shared lint/format |
| FND-2 | Six service skeletons: `gateway`, `auth-service`, `catalog-service`, `trip-service`, `booking-service`, `audit-service`, each route → controller → service → MongoDB driver |
| FND-3 | One MongoDB database per service; migration workflow via collection validation and indexes |
| FND-4 | `packages/service-kit`: config loader, error envelope, logger, MongoDB factory, internal-auth middleware, health routes |
| FND-5 | Base CI: install, lint, type-check, unit test, OpenAPI lint stub |
| FND-6 | Local dev stack: MongoDB, env templates for every required secret, run scripts |
| FND-7 | Initial admin seeded operationally (approved assumption A-5) — no public admin registration |
| FND-8 | Test harness baseline: isolated test DB per service, fake clock hook, SSLCommerz/IPN mock stub |
| FND-9 | Observability baseline: request IDs, structured logs, `/health`, `/ready` |

**Expected deliverables.** All six services start locally; `/health` returns 200 on each; CI is green on an empty change; the initial admin can be created by a reviewed script; no secret is committed.

**Completion criteria.**
- [ ] `OPS` All six services boot locally and expose `/health` 200.
- [ ] `OPS` `/ready` returns 503 when its database is unreachable, 200 when reachable.
- [ ] `SEC` Env templates enumerate every required key; secret scan passes; no credential in the repo or logs.
- [ ] `CONTRACT` OpenAPI lint runs in CI (even against the seed spec).
- [ ] `SIGN` A one-page foundation checklist is checked off and linked.

**Dependencies.** MS-00; toolchain and MongoDB Atlas connectivity; CI runner availability.

**Target sprint.** **Sprint 0**, used only if A-3 is false. If the scaffolding already exists, MS-01 is verified during the first days of Sprint 1 and Sprint 0 is not opened.

**Exclusions.** No business endpoints, no real payment integration, no production data or production credentials.

> **Re-baselining rule:** because FND-1…FND-9 carry 0 approved SP, a missing foundation is the single largest schedule risk in this plan. If MS-01 requires real work, record it as a Sprint 0 increment and re-baseline the timeline — do not silently absorb it into Sprint 1.

---

### MS-02 — Identity, sessions, and roles

**Objective.** Every later call has a trusted, authorized caller: passengers and operators can register, sign in, sign out, and are subject to role and ownership enforcement.

**Included task IDs.** STY-01 (3), STY-02 (5), STY-03 (3), STY-04 (3), STY-36 (2) — **16 SP**.

**Expected deliverables.**
- `POST /api/auth/sign-up/email` — passenger, role `passenger`, `operatorStatus none`, hashed password, audit entry, `200`.
- `POST /api/v1/auth/register-operator` — `operatorStatus pending`, no session, compensating delete on partial failure.
- `POST /api/auth/sign-in/email` — HttpOnly/Secure/SameSite=Lax cookie, `Max-Age=86400`, absolute expiry, no sliding refresh.
- `POST /api/auth/sign-out` — clears the cookie (UC-P-03).
- RBAC guard: gateway authenticates and forwards identity; the owning service authorizes and returns `403`; every protected route is covered.
- Environment loader with fail-fast startup validation and CI secret scanning.

**Completion criteria.**
- [ ] `AC` AC-AUTH-1.1–1.5, 2.1–2.3, 3.1–3.5, 4.1–4.2, 6.1–6.5, 7.1–7.4, 9.1, 9.4, 9.5 pass.
- [ ] `AC` AC-AUTH-8.2 sign-in portion passes (pending operator signs in with passenger-level access); operator-write denial is authored here and re-verified in MS-04, when operator routes exist.
- [ ] `CONC` C-16 (revocation vs request) and C-17 (concurrent registration) pass.
- [ ] `SEC` Cookie flags asserted; 401 vs 403 matrix complete; no endpoint reachable without its guard; startup fails when a secret is missing.
- [ ] `CONTRACT` Auth routes match the OpenAPI contract.
- [ ] `DEMO` Register → sign in → call a protected route → sign out.

**Dependencies.** MS-00, MS-01; Better Auth + MongoDB adapter schema.

**Target sprint.** Sprint 1.

**Exclusions and deferred criteria.** AC-AUTH-7.5 (approved operator writes) needs the catalog → MS-04. AC-AUTH-8.1, 8.3, 8.4, 9.2, 9.3 need admin actions → MS-03. G-5 (profile, `FR-AUTH-5`, UC-P-04) is **not** included: it is an unapproved gap, and deferring it leaves AC-AUTH-5.1–5.6 unowned — record that if G-5 is rejected.

---

### MS-03 — Operator onboarding and admin accounts

**Objective.** Remove seeded-operator shortcuts: an admin can manage accounts, and a real operator can register, be approved, and sign in.

**Included task IDs.** STY-05 (2), STY-22 (5), STY-23 (5), STY-24 (3), STY-25 (5), STY-26 (5) — **25 SP**.

**Expected deliverables.**
- `GET /api/v1/admin/users` — filters `q`, `role`, `isActive`; pagination; `403` for non-admins.
- `PATCH /api/v1/admin/users/{userId}/role` — sessions revoked; last-active-admin demotion blocked with `409`; role→operator sets `operatorStatus approved`.
- `PATCH /api/v1/admin/users/{userId}/status` — deactivation revokes sessions; reactivation restores sign-in; `404` unknown user.
- `GET /api/v1/admin/operators?status=pending` and approve/reject with conditional transitions, reason, audit.
- Suspend/reactivate an approved operator; `409` on invalid transitions; sessions revoked on suspension.
- Admin self-deactivation guard (STY-05) enforced inside the same mutation path.

**Completion criteria.**
- [ ] `AC` AC-ADM-1.1–1.10, AC-ADM-2.1–2.11, AC-ADM-5.1–5.6 pass.
- [ ] `AC` AC-AUTH-8.1, 8.3, 8.4, 9.2, 9.3 pass (deferred from MS-02).
- [ ] `CONC` C-12 (double approval), C-13 (last-admin demotion), C-16 (revocation vs request) pass.
- [ ] `SEC` Every admin route rejects passenger and operator callers with `403`; no self-service escalation path.
- [ ] `CONTRACT` Admin routes match the OpenAPI contract; all mutations audited.
- [ ] `DEMO` Operator registers → admin approves → operator signs in; second demo: admin suspends the operator → old session rejected → new sign-in has passenger-level access only.

**Dependencies.** MS-02 (RBAC, sessions, operator registration); an operationally seeded admin from MS-01/FND-7.

**Target sprint.** Sprint 2.

**Exclusions.** No operator resources yet (MS-04); no booking/payment oversight (MS-09).

---

### MS-04 — Catalog: stations, trains, routes

**Objective.** An approved operator can build the validated inventory definitions the rest of the product consumes, with strict ownership.

**Included task IDs.** STY-06 (5), STY-27 (3), STY-07 (5), STY-08 (5) — **18 SP**.

> STY-06 and STY-27 are one station-catalog capability (`docs/12` R-2). Build once; STY-27 is the admin-facing acceptance of the same endpoints.

**Expected deliverables.**
- Station CRUD and soft-deactivation; code `^[A-Z0-9]{2,8}$`, unique case-insensitively; `409` on duplicate; `409 RESOURCE_IN_USE` when referenced; inactive hidden from public reads.
- Train CRUD scoped to owner; code unique per operator; `totalSeats` 1–65; not deletable/deactivatable while referenced by a non-cancelled trip.
- Route CRUD scoped to owner; 2–20 ordered stops; non-decreasing offsets; unique stations; code unique per operator.
- Audit entries for every mutation.

**Completion criteria.**
- [ ] `AC` AC-CAT-1.1–1.8 and 2.1–2.7 pass; the train/route facets of AC-CAT-6.1, 6.2, 6.3, 6.5, 6.7 pass (trip facets re-verified in MS-05); AC-AUTH-7.5 passes.
- [ ] `AC` Route validation is proven by UC-O-04 and the boundary matrix (2–20 stops, non-decreasing offsets, unique stations, per-operator code). Routes have no numbered FR, so there are no AC-CAT-3.x criteria for them — see reconciliation note N-1 (§7.4).
- [ ] `AC` Boundary matrix rows pass: station code 2/8 and 1/9 characters; seats 1/65 and 0/66; route stops 2/20 and 1/21; name 2/120 and 1/121.
- [ ] `SEC` Cross-owner read/write returns `403`; pending/suspended operator writes return `403`; admin oversight writes are allowed and audited.
- [ ] `CONTRACT` Catalog routes match the OpenAPI contract.
- [ ] `DEMO` Admin creates two stations; operator creates a train and a route; a second operator is denied access to both.

**Dependencies.** MS-02 (RBAC); MS-03 (an approved operator exists).

**Target sprint.** Sprint 3.

**Exclusions.** No trips or publish (MS-05); published-trip immutability (AC-CAT-6.4) and in-use rules for trips (AC-CAT-6.6) are deferred to MS-05.

---

### MS-05 — Publish and trip discovery

**Objective.** Turn definitions into bookable, discoverable trips: draft creation and editing, publish to booking-side inventory, public search, public detail. This is the first passenger-visible capability.

**Included task IDs.** STY-09 (5), STY-10 (3), STY-11 (5), STY-12 (3) — **16 SP**, plus provisional **G-1** (publish, `FR-CAT-7`/UC-O-07) and **G-2** (operator cancel, `FR-CAT-8`/UC-O-08), unestimated and excluded from 148 until approved.

**Expected deliverables.**
- `POST /api/v1/trips` — own active train + route; future departure, later arrival; 1–10 coaches with unique codes, classes, integer fares, seats summing 1–65; snapshot names; not searchable.
- `PATCH`/`DELETE /api/v1/trips/{tripId}` — editable only while `draft`; `409` if bookings exist; published trips immutable.
- `POST /api/v1/trips/{id}/publish` (**G-1**) — re-validate seats, positive fare, future departure; idempotent inventory upsert keyed `publish:<tripId>:<version>`; `400` invalid, `503` if inventory is unavailable (trip stays `draft`), `409` if already published/cancelled.
- `POST /api/v1/trips/{id}/cancel` (**G-2**) — `409 TRIP_HAS_BOOKINGS` when confirmed bookings exist; releases open inventory; audited.
- `GET /api/v1/trips?origin=&destination=&date=` — public, Asia/Dhaka day window, published + future + available seats only, paginated, `availableSeatCount`, integer `minFare`, no internal fields.
- `GET /api/v1/trips/{id}` — public detail with train, route, times, class summaries, `minFare`; no passenger or payment data.

**Completion criteria.**
- [ ] `AC` AC-CAT-3.1–3.7, 4.1–4.5, 5.1, 5.4, 6.4, 6.6, 7.1–7.6 pass.
- [ ] `AC` AC-CAT-8.2, 8.5, 8.7 pass with G-2 (owner cancel, `409 TRIP_HAS_BOOKINGS`, audit, cancel-vs-booking race). AC-CAT-8.3 reuses the MS-04 in-use check but is admin-triggered, so it closes in MS-09; 8.1, 8.4, 8.6 also close in MS-09/MS-03.
- [ ] `AC` AC-SRCH-1.1–1.7, 2.1–2.7, 3.1–3.7, 4.1–4.6 pass, including the date-window boundary (yesterday `400`, today/tomorrow accepted).
- [ ] `CONC` C-10 (concurrent publish) passes; C-11 (cancel vs booking) passes if G-2 is approved.
- [ ] `SEC` Drafts, internal fields, and other operators' drafts never appear in public responses.
- [ ] `CONTRACT` Trip/search/detail routes match the OpenAPI contract.
- [ ] `DEMO` Operator publishes a trip → an unauthenticated caller searches and opens its detail.

**Dependencies.** MS-04 (STY-06/07/08); MS-03 (approved operator). **G-1 is a hard gate:** without it the approved backlog can create drafts but cannot publish, so search returns nothing and the demo is impossible. Approve or defer at MS-00.

**Target sprint.** Sprint 4.

**Exclusions.** No booking (MS-06); operator booking views (G-3/G-4, MS-08). If **G-1 is rejected**, MS-05 is `Failed` as specified and the plan stops at release R-3.

---

### MS-06 — Booking and automatic seat hold/release

**Objective.** The core economic guarantee: specific seats are claimed atomically, held for exactly 10 minutes, and released automatically, with no oversell.

> **Terminology.** The approved behaviour is **passenger-selected, coach-scoped seats** (FR-BOOK-1), *not* algorithmic auto-assignment. "Automatic" here means the atomic claim and the automatic expiry release (FR-BOOK-2, FR-BOOK-7). No seat-allocation algorithm is in scope, and none should be invented.

**Included task IDs.** STY-13 (5), STY-14 (3), STY-15 (5) — **13 SP**.

**Expected deliverables.**
- `POST /api/v1/bookings` — 1–6 seats, atomic `AVAILABLE → HELD`, `pending_payment`, `holdExpiresAt = createdAt + 10 min`, server-computed total, unique PNR, one manifest row per seat.
- Idempotency — key scoped per user; replay returns the original booking with `Idempotent-Replayed: true`; missing/invalid key `400`.
- Expiry worker — every 60 s, `JobLock` lease, batches of 100, conditional `pending_payment && holdExpiresAt <= now → expired`, seats restored to `AVAILABLE`.

**Completion criteria.**
- [ ] `AC` AC-BOOK-1.1–1.7, 2.1–2.8, 3.1–3.4, 3.6, 4.1–4.5, 5.1–5.5, 6.1–6.6, 7.1–7.9, 9.1–9.7 pass.
- [ ] `AC` AC-BOOK-11.1, 11.2, 11.4, 11.5, 11.6, 11.7, 11.8 pass; AC-BOOK-11.3 (payment-confirmation atomicity) closes in MS-07.
- [ ] `AC` AC-CAT-5.2, 5.3, 5.5 pass (coach-scoped identity under booking).
- [ ] `CONC` C-1, C-2, C-3, C-4, C-5, C-6, C-14, C-15 pass; hold-age boundary 9:59 / 10:00 / 10:01 behaves as specified; idempotency-key length 7/8/128/129 behaves as specified.
- [ ] `SEC` Booking is scoped to the authenticated caller; another passenger cannot read or replay it.
- [ ] `CONTRACT` Booking routes match the OpenAPI contract; no seat state leaks to public responses.
- [ ] `DEMO` Search → hold 2 seats → replay the same request safely → wait for expiry (or use the test clock) → seats are available again.

**Dependencies.** MS-05 (a published, searchable trip) and MS-02 (passenger auth).

**Target sprint.** Sprint 5, first half.

**Exclusions.** No payment (MS-07); no passenger booking list/detail (MS-08). A held booking is not yet convertible to a confirmed one.

---

### MS-07 — Payment verification and ticket issuance

**Objective.** Money is confirmed only after server-side verification, and confirmation is atomic with seat and ticket issuance.

**Included task IDs.** STY-18 (5), STY-19 (5) — **10 SP**.

**Expected deliverables.**
- `POST /api/v1/bookings/{bookingId}/payments` — HTTPS hosted URL, server-generated `tranId`, amount equal to the booking total, no card data collected or stored.
- IPN endpoint — signature verification, `pending_payment → confirmed`, `HELD → BOOKED`, one ticket per passenger, inventory booked count updated, duplicate IPN safe, `200` returned to the provider.
- Ticket records — unique ticket number per passenger, opaque `qrPayload` for the owner.

**Completion criteria.**
- [ ] `AC` AC-PAY-1.1–1.4, 2.1–2.5, 3.1–3.4, 4.1–4.6, 5.1–5.6, 6.1–6.5, 7.1–7.8, 10.1–10.4, 11.1, 11.3, 11.5 pass; AC-BOOK-11.3 passes.
- [ ] `AC` AC-PAY-11.2 and 11.4 (production-only credential behaviour) are deferred to MS-11 / R-8.
- [ ] `CONC` C-7 (confirmation vs expiry), C-8 (duplicate IPN), C-9 (late IPN → `needsReview`) pass.
- [ ] `SEC` Forged/invalid signature is rejected; a client-supplied amount is ignored; no card data is logged or stored; sandbox credentials come only from env.
- [ ] `CONTRACT` Payment routes match the OpenAPI contract.
- [ ] `DEMO` Checkout → simulated verified IPN → booking `confirmed`, seats `BOOKED`, one ticket per passenger; replay the IPN and prove no duplicate ticket.

**Dependencies.** MS-06 (booking and hold); SSLCommerz **sandbox** credentials and a reachable IPN callback URL by Sprint 5 (`docs/12` A-7). Production credentials are not needed until R-8.

**Target sprint.** Sprint 5, second half.

**Exclusions.** No failure/retry UX (MS-08); no passenger ticket **view** yet — tickets exist in the database but are not retrievable by the passenger until MS-08. Email delivery is out of scope (§6.3).

---

### MS-08 — Passenger self-service and booking status

**Objective.** Complete the passenger journey: retrieve own bookings, read detail/manifest/tickets with role-based NID masking, see one of four statuses, and recover from failure or allow retry while the hold is valid.

**Included task IDs.** STY-16 (3), STY-17 (3), STY-20 (5), STY-21 (3) — **14 SP**, plus provisional **G-3** (operator views bookings, UC-O-09) and **G-4** (operator manifest/tickets, UC-O-10), unestimated.

**Expected deliverables.**
- `GET /api/v1/bookings` — caller sees only their own bookings; paginated; `401` without a session; status filter.
- `GET /api/v1/bookings/{id}` — manifest (name + phone per seat), tickets with status and seat, NID masked for non-owner/non-admin, full NID for owner/admin; `403` otherwise.
- Verified failure IPN → `failed` + seats released; browser cancellation leaves `pending_payment` until expiry.
- Retry while `pending_payment` and hold valid; new `tranId` per retry; `confirmed`/`expired`/`failed` are terminal (`409`).
- Exactly four statuses: `pending_payment | confirmed | expired | failed`, snake_case in the API, no internal seat state exposed.
- **G-3/G-4**, if approved: operator sees bookings, manifests, and tickets limited to their own trips, with a limited ticket view that excludes the QR.

**Completion criteria.**
- [ ] `AC` AC-BOOK-3.5, 3.7, 8.1, 8.2, 8.6, 8.7, 8.8, 8.9, 10.1–10.6 pass; AC-PAY-7.7 (owner gets `qrPayload`, operator limited view) passes.
- [ ] `AC` AC-BOOK-8.3 (owning operator reads a booking) passes if G-3 is approved; AC-BOOK-8.4 (admin view) closes in MS-09.
- [ ] `AC` AC-PAY-8.1–8.7 and AC-PAY-9.1–9.7 pass.
- [ ] `CONC` C-7 (retry vs expiry boundary) and C-18 (concurrent retries → two `tranId`s, one booking) pass.
- [ ] `SEC` Cross-passenger read returns `403`; NID masking matrix passes; no internal seat or payment field is exposed.
- [ ] `CONTRACT` Booking/payment-status routes match the OpenAPI contract.
- [ ] `DEMO A` Full passenger journey: register → search → book → pay → verified IPN → view booking, manifest, ticket, status → print e-ticket (UC-P-12).
- [ ] `DEMO B` (if G-3/G-4 approved) Operator sees the same booking on their own trip and cannot see another operator's.

**Dependencies.** MS-07 (STY-19) and MS-02 (sessions). G-4 depends on G-3.

**Target sprint.** Sprint 6.

**Exclusions.** No admin-wide views (MS-09); no operator booking visibility if G-3/G-4 are rejected (record as post-MVP).

---

### MS-09 — Admin oversight and audit

**Objective.** Admins can observe and correct operator resources, find any booking or payment, and read an append-only audit trail — without gaining manual confirm/refund powers.

**Included task IDs.** STY-28 (5), STY-29 (5), STY-30 (5), STY-31 (3) — **18 SP**.

**Expected deliverables.**
- Admin resource oversight: list/filter all operators' trains, routes, trips; update/soft-deactivate; edit draft, publish, cancel, delete draft; every mutation audited with the admin as actor.
- `GET /api/v1/admin/bookings` — filters (`status`, `pnr`, `userId`, `tripId`, date), pagination, user email + trip summary, detail with manifest/tickets.
- `GET /api/v1/admin/payments` — filters (`status`, `needsReview`, `bookingId`, date), pagination; late successes and failures visible.
- `GET /api/v1/admin/audit-logs` — filters (`entityType`, `entityId`, `actorId`, `action`, date), pagination, redacted before/after, append-only.
- No manual confirm/refund endpoint anywhere.

**Completion criteria.**
- [ ] `AC` AC-CAT-8.1, 8.3, 8.4 pass; the full AC-CAT-8.1–8.7 suite re-runs green (8.2/8.5/8.7 closed in MS-05, 8.6 in MS-03).
- [ ] `AC` AC-ADM-3.1–3.8 pass, including AC-ADM-3.3 and AC-BOOK-8.4 (admin booking detail).
- [ ] `AC` AC-ADM-4.1–4.9 pass.
- [ ] `SEC` Non-admin callers get `403` on every route; audit payloads expose no secret, no password hash, no full card data.
- [ ] `AC` Audit storage is append-only: no edit or delete path exists.
- [ ] `CONTRACT` Admin routes match the OpenAPI contract.
- [ ] `DEMO` Admin finds a booking by PNR, inspects its payment and `needsReview` flag, and views the matching audit entries; attempts a manual confirm and finds no such endpoint.

**Dependencies.** MS-04 (catalog), MS-06/MS-07 (booking/payment data), MS-03 (admin identity).

**Target sprint.** Sprint 7.

**Exclusions.** Refund processing, revenue settlement, and analytics are out of scope (`docs/01` §2.2).

---

### MS-10 — MVP verification

**Objective.** Prove the approved quality bar: the full concurrency matrix, the OpenAPI contract, and the documentation set are consistent and repeatable.

**Included task IDs.** STY-32 (8), STY-33 (3), STY-34 (2) — **13 SP**.

**Expected deliverables.**
- Consolidated automated suite for **C-1…C-18**, plus gateway↔service contract tests for every endpoint.
- OpenAPI lint with zero unaccepted mismatches; every documented operation exists and vice versa.
- Documentation reconciliation: `docs/08`–`docs/10` current, every FR has an AC, every open question recorded or resolved.

**Completion criteria.**
- [ ] `CONC` C-1…C-18 pass; the run is repeatable — **proposed gate:** two consecutive green runs of the full matrix on the release commit (adjust by decision).
- [ ] `CONTRACT` Contract tests green for every implemented endpoint; OpenAPI lint passes with no unaccepted mismatch.
- [ ] `AC` AC-NFR-12.1 and AC-NFR-13.1 pass; zero FR without an AC; zero implemented endpoint without documentation.
- [ ] `SEC` Secret scan and dependency audit are clean; no P1/P2 open in scope.
- [ ] `SIGN` Test summary and coverage report published; docs reviewer sign-off recorded.

**Dependencies.** MS-02…MS-09 complete.

**Target sprint.** Sprint 8, first half.

**Exclusions.** Deployment and production credentials (MS-11). This milestone certifies consistency, not production traffic.

---

### MS-11 — MVP deployment

**Objective.** Every service is deployable through CI/CD, observable in its environment, and safe to roll back.

**Included task IDs.** STY-35 (5) — **5 SP**.

**Expected deliverables.**
- Pipeline on every PR: lint → type-check → unit → integration → contract → OpenAPI lint.
- Per-service deployment (gateway, auth, catalog, trip, booking, audit) to isolated environments; frontend deployment per the approved Next.js/Vercel decision.
- `/health` and `/ready` probes wired to the platform; structured logs with request IDs.
- Release checklist and a demonstrated rollback.

**Completion criteria.**
- [ ] `OPS` Main is green; every service deploys; `/health` returns 200 and `/ready` returns 503 when the database is unreachable.
- [ ] `OPS` Rollback to the previous image/tag is executed successfully in staging, with a written procedure.
- [ ] `SEC` No secret in code, images, or logs; production secrets injected by the platform, not baked in.
- [ ] `AC` AC-NFR-8.1 (fail-fast on missing secret) holds in the deployed environment.
- [ ] `DEMO` Deploy the full stack to staging, run the MS-08 end-to-end journey against it, roll back, re-deploy.
- [ ] `SIGN` Go/no-go checklist (§9) signed for the release version.

**Dependencies.** MS-10; production-grade SSLCommerz credentials (FR-PAY-11) if the release is public; hosting accounts and DNS for staging/production.

**Target sprint.** Sprint 8, second half.

**Exclusions.** Monitoring/alerting beyond health and logs, autoscaling, and multi-region are not approved MVP scope.

---

## 5. Release Sequence

### 5.1 Release overview

Releases are **cumulative** and named by the highest milestone they include. A release may combine milestones, but may not skip one.

| Release | Name | Milestone gate | Environment | Audience | What works | Blocking condition |
|---|---|---|---|---|---|---|
| R-0 | Planning baseline | MS-00 | none (repository tag) | Product owner, team | Approved plan of record | Gap decisions unrecorded |
| R-1 | Identity alpha | MS-02 | dev/staging | Team | Register, sign in/out, RBAC, 24 h sessions, secrets validated | MS-01 unmet |
| R-2 | Operator alpha | MS-03 | staging | Team | Operator applies, admin approves/suspends, roles and account state enforced | MS-02 unmet |
| R-3 | Catalog alpha | MS-04 | staging | Team | Stations, trains, routes with bounds and ownership | MS-03 unmet |
| R-4 | Discovery beta | MS-05 | staging | Internal testers, selected operators | Draft → publish → public search → detail (**requires G-1/G-2**) | G-1 not approved → **release cancelled** |
| R-5 | Payments beta | MS-06 + MS-07 | staging only | Team + finance reviewer | Hold seats, checkout, verified IPN, tickets issued | Sandbox credentials/IPN unreachable |
| R-6 | MVP release candidate | MS-08 | staging / pre-prod | Pilot passengers (closed) | Full journey incl. own bookings, status, retry, ticket print | UI tickets not scheduled (A-4) |
| R-7 | Ops-ready RC | MS-09 | staging / pre-prod | Pilot + operations staff | Admin oversight, booking/payment lookup, audit | MS-08 unmet |
| R-8 | MVP 1.0 production | MS-10 + MS-11 | production | Public | Approved MVP scope, hardened and deployed | Any open P1/P2; rollback not proven |

### 5.2 Release rules

1. **No gate skipping.** A release is blocked until every included milestone is `Met`. Combining milestones compresses time; it does not remove evidence.
2. **No production before R-8.** R-1…R-7 are staging/pre-production. Payment confirmation in a non-production environment always uses the sandbox.
3. **Scope mutates only by decision.** Deferring G-3/G-4 is allowed and does not block R-6. Rejecting G-1/G-2 cancels R-4 and everything after it, because there is nothing to book.
4. **Contract before exposure.** From R-4 onward, every exposed endpoint has green contract tests and OpenAPI lint.
5. **Rollback never rewrites booking history.** A rollback reverts code/images, not confirmed bookings or payments. Database migrations must be backward compatible for at least one release so the previous image can run against the new schema.
6. **Incomplete surfaces stay hidden.** A capability that is implemented but not yet verified (e.g., payment before MS-07) is disabled by configuration, not left half-live.
7. **Release notes state the scope boundary** — especially the out-of-scope list in §6 and any deferred gap.

### 5.3 Release dependency chain

```
MS-00 Planning
   │
   ▼
MS-01 Foundation (conditional Sprint 0)
   │
   ▼
MS-02 Identity ──► R-1
   │
   ▼
MS-03 Onboarding ──► R-2
   │
   ▼
MS-04 Catalog ──► R-3
   │
   ▼
MS-05 Publish + Search ──► R-4   [blocked without G-1/G-2]
   │
   ▼
MS-06 Hold/Release ──► R-5 (with MS-07)
   │
   ▼
MS-07 Payment + Tickets
   │
   ▼
MS-08 Passenger self-service ──► R-6  = end-to-end MVP
   │
   ▼
MS-09 Admin oversight ──► R-7
   │
   ▼
MS-10 Verification ──┐
                     ├──► R-8  = MVP 1.0 production
MS-11 Deployment ────┘
```

MS-06 and MS-07 are sequential inside Sprint 5 (payment needs a hold), but they are separate release gates because R-5 can be exercised at the API level without any passenger view.

---

## 6. MVP Scope Boundary

### 6.1 Requested milestone list mapped to this plan

The milestone set requested for this document is covered as follows. Two items are deliberately split, and one is deliberately renamed, because the approved scope does not support the literal wording.

| Requested milestone | Planned milestone(s) | Note |
|---|---|---|
| Planning completed | MS-00 | Document/decision gate, not a sprint |
| Project foundation ready | MS-01 | Conditional Sprint 0; not part of the 148 SP |
| Authentication and roles completed | MS-02 (+ MS-03) | Identity and RBAC in MS-02; admin-side role management in MS-03 |
| Train management and search completed | MS-04 + MS-05 | Split: search only returns **published** trips, so publish must land with search |
| Booking and automatic seat allocation completed | MS-06 | Seat **selection** is passenger-driven; "automatic" = atomic claim + timed release |
| Ticket and email completed | MS-07 + MS-08 | Tickets are issued in MS-07 and readable/printable in MS-08; **email is out of scope** |
| MVP testing completed | MS-10 | Continuous testing per sprint; MS-10 proves the full matrix |
| MVP deployment completed | MS-11 | Staging deploy + rollback, then R-8 production |

### 6.2 In scope at R-8

Approved `docs/01` §2.1 scope only: accounts and roles; admin stations; operator trains, routes, trips; public search; seat-level booking with manifest, PNR, history; SSLCommerz hosted payment with verified IPN and retry-while-held; operator management of own resources; admin user/role/operator/station/audit oversight; REST gateway with Zod and OpenAPI; tests for concurrency, payment verification, authorization, and contracts.

### 6.3 "Ticket and email" — reconciliation

The requested milestone list names **"Ticket and email completed"**. These are two different things in this project, and only one is approved:

| Element | Status | Evidence |
|---|---|---|
| **Ticket issuance** | **In scope** | STY-19; AC-PAY-7.1–7.8; one ticket per passenger, unique number, `qrPayload` for the owner |
| **Ticket viewing/printing** | **In scope** | STY-17/STY-21; UC-P-12; AC-BOOK-3.x, AC-PAY-7.7 |
| **Email delivery** | **Out of scope** | `docs/01` §2.2 ("Email/SMS notifications and reminders"); `docs/08` assumption: "the MVP email port is a no-op" |
| **Email record** | **Data only** | `email_notifications` exists in `railway_booking` (AC-BOOK-11.1) but no message is delivered |

Therefore the milestone is **MS-07 "Payment verification and ticket issuance"** plus the ticket-view portion of **MS-08**. It is deliberately **not** called "ticket and email". A stakeholder expecting confirmation emails at R-8 must be told now that email is a scope change requiring approval; it would add a provider integration, templates, retries, and delivery monitoring that the 148 SP do not contain.

### 6.4 "Automatic seat allocation" — reconciliation

The requested wording implies the system picks seats. The approved rule is the opposite: the **passenger selects specific coach-scoped seats** (FR-BOOK-1), and the system guarantees atomic claim (FR-BOOK-2) and automatic release after 10 minutes (FR-BOOK-6/7). MS-06 is named accordingly. An auto-assign feature would be new scope.

### 6.5 Other non-goals at R-8

Passenger ticket cancellation and refund processing (policy reserved post-MVP; trip cancellation without confirmed bookings is in scope), OAuth/MFA/password reset, real-time seat maps, analytics/settlement, mobile/offline/localization, waiting lists, discounts, promo codes, loyalty, manual admin payment confirmation. None of these should appear as release acceptance criteria.

---

## 7. Traceability

### 7.1 Milestone → epics → use cases

| Milestone | Epics | Use cases |
|---|---|---|
| MS-02 | STY-01, 02, 03, 04, 36 | UC-P-01, 02, 03; UC-O-01, 02 |
| MS-03 | STY-05, 22, 23, 24, 25, 26 | UC-A-01, 02, 03, 04, 05 |
| MS-04 | STY-06, 27, 07, 08 | UC-A-06; UC-O-03, 04 |
| MS-05 | STY-09, 10, 11, 12 (+ G-1, G-2) | UC-O-05, 06, 07, 08; UC-P-05, 06 |
| MS-06 | STY-13, 14, 15 | UC-P-07; SF-01 |
| MS-07 | STY-18, 19 | UC-P-08, 09 (payment + verification) |
| MS-08 | STY-16, 17, 20, 21 (+ G-3, G-4) | UC-P-08 (retry), 09, 10, 11, 12; UC-O-09, 10 |
| MS-09 | STY-28, 29, 30, 31 | UC-A-07, 08, 09, 10 |
| MS-10 | STY-32, 33, 34 | All (verification) |
| MS-11 | STY-35 | All (deployment) |

Uncovered by the approved backlog and therefore provisional: UC-P-04 (G-5), UC-O-07/08 (G-1/G-2), UC-O-09/10 (G-3/G-4).

### 7.2 Mapping to `docs/12` §13

| `docs/12` checkpoint | This document |
|---|---|
| M1 — Trusted identity | MS-02 |
| M2 — Real operator onboarding | MS-03 |
| M3 — Inventory definitions | MS-04 |
| M4 — Published and discoverable | MS-05 |
| M5 — Paid and confirmed | MS-06 + MS-07 |
| M6 — Working end-to-end MVP | MS-08 (release R-6) |
| M7 — Observable | MS-09 |
| M8 — Release-ready | MS-10 + MS-11 (release R-8) |

### 7.3 Coverage check

- 36/36 approved epics appear in exactly one milestone.
- 148/148 approved story points appear in exactly one milestone.
- Every in-scope use case in `docs/08` §2 maps to a milestone; the five gap use cases (UC-P-04, UC-O-07, UC-O-08, UC-O-09, UC-O-10) are marked provisional.
- Every FR in `docs/01` is exercised by at least one milestone acceptance criterion, except FR-AUTH-5 (G-5) which has no approved epic. FR-CAT-7 and the operator half of FR-CAT-8 are covered only if G-1/G-2 are approved.

### 7.4 Acceptance-criteria allocation notes

Some FRs span more than one milestone. This table records where each part closes, so no criterion is claimed twice or silently dropped.

| ID | Observation | Allocation used here |
|---|---|---|
| N-1 | `docs/12` Sprint 3 cites AC-CAT-3.1–3.7 for route CRUD. | AC-CAT-3.x is **trip creation** (STY-09). Routes have no numbered FR, so MS-04 proves them with UC-O-04 and the boundary matrix; AC-CAT-3.x closes in MS-05. |
| N-2 | FR-CAT-5 spans publish and booking. | AC-CAT-5.1, 5.4 → MS-05; AC-CAT-5.2, 5.3, 5.5 → MS-06. |
| N-3 | FR-CAT-8 spans operator cancel and admin authority. | 8.2, 8.5, 8.7 → MS-05 (with G-2); 8.6 → MS-03; 8.1, 8.3, 8.4 → MS-09. |
| N-4 | AC-BOOK-11.3 is payment-confirmation atomicity. | MS-07, not MS-06. |
| N-5 | AC-BOOK-8.3 and 8.4 need operator/admin views. | 8.3 → MS-08 only if G-3 is approved; 8.4 → MS-09. |
| N-6 | AC-PAY-11.2 and 11.4 describe production-only credential behaviour. | MS-11 / R-8; MS-07 covers sandbox behaviour (11.1, 11.3, 11.5). |
| N-7 | AC-AUTH-7.5 and 8.1/8.3/8.4/9.2/9.3 need resources or admin actions. | 7.5 → MS-04; 8.1/8.3/8.4/9.2/9.3 → MS-03. |
| N-8 | AC-AUTH-5.1–5.6 (profile) belong to G-5. | Unallocated. If G-5 is rejected, record them as out of MVP scope rather than marking them met. |
| N-9 | AC-BOOK-3.1–3.4 and 3.6 are booking-creation criteria; AC-BOOK-3.5 and 3.7 are read/view criteria. | 3.1–3.4 and 3.6 close in MS-06 (STY-13); 3.5 and 3.7 close in MS-08 (STY-17). The earlier MS-08-only allocation was corrected. |
| N-10 | AC-CAT-6.1–6.3, 6.5, and 6.7 cover trains, routes, and draft trips. | Train/route facets close in MS-04; draft-trip facets close in MS-05. |

---

## 8. Schedule Conversion — No Fixed Dates

No dates are asserted. Converting the ordered sequence to a calendar requires four inputs that are not yet known:

1. An **agreed start date**.
2. A **measured velocity** (story points per sprint) from at least two completed sprints.
3. A **decision on G-1/G-2** (and optionally G-3/G-4/G-5).
4. Confirmation of **A-3** (foundation exists) and **A-7** (sandbox credentials arrive by Sprint 5).

### 8.1 Relative size table

| Milestone | Release | Approved SP | Cumulative SP | Sprint slot |
|---|---|---:|---:|---|
| MS-00 | R-0 | 0 | 0 | Pre-Sprint 1 |
| MS-01 | — (prerequisite) | 0 | 0 | Sprint 0 (conditional) |
| MS-02 | R-1 | 16 | 16 | 1 |
| MS-03 | R-2 | 25 | 41 | 2 |
| MS-04 | R-3 | 18 | 59 | 3 |
| MS-05 | R-4 | 16 | 75 | 4 |
| MS-06 | R-5 | 13 | 88 | 5 (first half) |
| MS-07 | R-5 | 10 | 98 | 5 (second half) |
| MS-08 | R-6 | 14 | 112 | 6 |
| MS-09 | R-7 | 18 | 130 | 7 |
| MS-10 | R-8 | 13 | 143 | 8 (first half) |
| MS-11 | R-8 | 5 | 148 | 8 (second half) |

### 8.2 Formulas (not commitments)

- `sprints_needed ≈ ceil(remaining_SP / measured_velocity)`.
- If velocity is below a sprint's size (max 25 SP), **split the sprint**; never extend it and never compress the gate.
- If velocity is well above 25 SP, adjacent small sprints may merge, but milestone gates stay distinct.
- Sprint length is whatever the team agrees as an input; it is **not assumed** by this document.
- Production date = start date + (measured sprint count × sprint length) + agreed contingency. **No contingency is assumed here**; adding one is a management decision.

> Illustrative arithmetic only: 148 SP at 20 SP per sprint ≈ 8 sprints; at 30 SP ≈ 5 sprints; at 40 SP ≈ 4 sprints. These show the formula working. They are **not** capacity claims, and they ignore the foundation and gap risks.

---

## 9. Release Go/No-Go Checklist

Used at R-6 (MVP candidate) and mandatory at R-8 (production).

**Scope and evidence**
- [ ] Every milestone included in the release is `Met` with linked evidence.
- [ ] G-1/G-2 decision recorded; if rejected, the release scope explicitly excludes publish/search.
- [ ] Release notes list what is in, what is not, and every P3 workaround.

**Quality**
- [ ] Zero open P1 and P2 in scope.
- [ ] Full C-1…C-18 matrix green on the release commit.
- [ ] Contract tests and OpenAPI lint green.
- [ ] AC traceability: every in-scope FR has a passing AC.

**Security and data**
- [ ] 401/403 matrix and NID-masking matrix pass.
- [ ] Secret scan and dependency audit clean.
- [ ] No card data, password hash, or full NID in logs.
- [ ] Audit log append-only and redacted.

**Operations**
- [ ] `/health` 200 and `/ready` 503-on-DB-loss verified in the target environment.
- [ ] Rollback executed in staging within the release window.
- [ ] Backward-compatible migration confirmed for one release.
- [ ] On-call/owner named for the release window.

**Business**
- [ ] SSLCommerz credentials correct for the environment (sandbox for R-1…R-7; live for R-8).
- [ ] Product owner signs the release notes and the known-limitations list.
- [ ] Support/operations briefed on the absence of refunds, email, and manual payment confirmation.

**No-go triggers.** Any P1/P2; any unmet milestone; any unrecorded G-1/G-2 decision; unproven rollback; sandbox IPN unreachable at MS-07.

---

## 10. Risks to the Release Sequence

| ID | Risk | Affects | Release impact | Mitigation / decision point |
|---|---|---|---|---|
| RR-1 | **G-1/G-2 not approved** | MS-05 | R-4 onward cancelled; nothing can be published or booked | Decide at MS-00; the approved backlog cannot reach an end-to-end MVP without them |
| RR-2 | **Foundation (A-3) does not exist** | MS-01 | Sprint 0 added; all releases shift | Verify MS-01 before Sprint 1 starts; re-baseline rather than absorb |
| RR-3 | Sandbox credentials or reachable IPN delayed | MS-07 | R-5 slips; R-6/R-8 follow | Secure access before Sprint 5 (A-7); keep the IPN mock for contract tests |
| RR-4 | UI/frontend not scheduled (A-4) | R-4…R-8 | API milestones met but releases are not user-usable | Track UI tickets alongside each MS; do not certify a user release on API evidence alone |
| RR-5 | Email expected by stakeholders | R-8 | Late scope change | Explicit boundary in §6.3 and in release notes from R-1 onward |
| RR-6 | Payment or booking race defects found late | MS-06/MS-07 | R-5 blocked | Introduce C-cases with the epic, not only in MS-10; deterministic clock and `JobLock` |
| RR-7 | Audit/PII redaction gaps | MS-09 | R-7 blocked | Redaction projection reviewed before the admin views ship |
| RR-8 | Rollback cannot run against new schema | MS-11 | Production release blocked | Backward-compatible migration rule (release rule 5) enforced per PR |
| RR-9 | Last-admin or session-revocation defect | MS-03 | R-2 blocked and security exposure | C-12/C-13/C-16 in the sprint that introduces them |
| RR-10 | Contract drift after rapid endpoint changes | MS-05…MS-09 | R-4 onward blocked at gate | OpenAPI lint required on every PR from MS-02 |

---

## 11. Change Control

- This document **sequences and gates** the approved backlog; it does not modify `docs/01`–`docs/12`.
- **G-1…G-5 remain proposals.** They are included only in the provisional capacity described in `docs/12` §12.2. Approving one requires a backlog update; rejecting one requires the resulting limitation to be recorded here and in the release notes.
- Changing a milestone's **scope** requires product-owner approval. Changing its **order** requires re-checking `docs/11` dependencies. Changing its **evidence standard** requires agreement from whoever signs the release.
- If velocity is measured and sprints split or merge, milestone gates do not move relative to each other: MS-05 still precedes MS-06, and R-8 still requires MS-10 + MS-11.
- No calendar commitment exists in this document. Any date offered to a stakeholder must cite an agreed start date, a measured velocity, and the gap decisions above.
