# 11 — Dependency Map (MVP)

**Status:** Complete

## Overview

This document analyzes all 36 product backlog epics (E-01..E-36) from `docs/10-product-backlog.md` for blocking/non-blocking dependencies, parallelizable tasks, technical risks/bottlenecks, and the critical path. The execution order respects all hard dependencies and groups independent work streams.

The dependency graph is derived from the `Dependencies` field in each epic. Where an epic lists multiple dependencies, all must be satisfied before execution begins.

---

## 1. Dependency Summary

| Epic | ID | Dependencies | Blocking? |
|------|-----|---|---|
| E-01 | STY-01 | None | Yes (foundation) |
| E-02 | STY-02 | STY-01 | Yes (requires passenger DB) |
| E-03 | STY-03 | STY-01 | Yes (session depends on user records) |
| E-04 | STY-04 | STY-03 | Yes (requires sign-in/session) |
| E-05 | STY-05 | STY-04 | Yes (requires RBAC foundation) |
| E-06 | STY-06 | STY-04 | Yes (catalog foundation) |
| E-07 | STY-07 | STY-06, STY-04 | Yes (train needs station + auth) |
| E-08 | STY-08 | STY-06, STY-04 | Yes (route needs station + auth) |
| E-09 | STY-09 | STY-07, STY-08 | Yes (trip needs train + route) |
| E-10 | STY-10 | STY-09 | Yes (editing needs draft creation) |
| E-11 | STY-11 | STY-06, STY-08 | Yes (search needs stations + routes) |
| E-12 | STY-12 | STY-11 | Yes (detail depends on search) |
| E-13 | STY-13 | STY-11, STY-04 | Yes (booking needs search + auth) |
| E-14 | STY-14 | STY-13 | Yes (idempotent booking needs creation) |
| E-15 | STY-15 | STY-13 | Yes (hold expiry needs bookings) |
| E-16 | STY-16 | STY-03 | Yes (own bookings needs session) |
| E-17 | STY-17 | STY-16 | Yes (detail needs own-booking scope) |
| E-18 | STY-18 | STY-13 | Yes (checkout needs booking context) |
| E-19 | STY-19 | STY-13, STY-18 | Yes (IPN needs booking + payment) |
| E-20 | STY-20 | STY-19 | Yes (retry needs verified IPN) |
| E-21 | STY-21 | STY-19 | Yes (status needs payment flow) |
| E-22 | STY-22 | STY-04 | Yes (admin foundation) |
| E-23 | STY-23 | STY-22 | Yes (role change needs admin list) |
| E-24 | STY-24 | STY-23 | Yes (status toggle needs role change) |
| E-25 | STY-25 | STY-23 | Yes (operator review needs role change) |
| E-26 | STY-26 | STY-25 | Yes (suspend/reactivate needs review) |
| E-27 | STY-27 | STY-04 | Yes (station catalog needs auth) |
| E-28 | STY-28 | STY-27, STY-07, STY-08 | Yes (admin oversight needs stations + trains + routes) |
| E-29 | STY-29 | STY-13 | Yes (admin bookings needs booking creation) |
| E-30 | STY-30 | STY-29 | Yes (payment review needs admin bookings) |
| E-31 | STY-31 | STY-29 | Yes (audit needs admin bookings) |
| E-32 | STY-32 | STY-13 through STY-31 | Yes (tests cover all critical paths) |
| E-33 | STY-33 | STY-13 through STY-31 | Yes (openAPI must reflect all endpoints) |
| E-34 | STY-34 | STY-32, STY-33 | Yes (docs need tests + spec) |
| E-35 | STY-35 | STY-32, STY-33 | Yes (CI/CD needs tests + spec) |
| E-36 | STY-36 | None | Yes (secrets foundational) |

---

## 2. Blocking vs Non-Blocking Dependencies

### Blocking Dependencies (must complete first)

| Dependency | Reason |
|---|---|
| STY-01 → STY-02, STY-03 | Registration foundation; user records needed before sign-in or operator registration |
| STY-04 → STY-05, STY-27 | RBAC foundation; role checks depend on auth schema and station code validation |
| STY-01 → STY-03 | Session setup depends on user records existing |
| STY-06 → STY-07, STY-08, STY-11, STY-09 | Station catalog is prerequisite for trains, routes, and search |
| STY-07, STY-08 → STY-09 | Draft trip requires owned train and route |
| STY-08 → STY-11 | Search needs route definitions for origin/destination filtering |
| STY-11 → STY-12 | Trip detail depends on search results |
| STY-11, STY-04 → STY-13 | Booking needs search results + authenticated passenger |
| STY-13 → STY-14, STY-15, STY-18, STY-19, STY-20, STY-21 | All payment/booking-flow epics depend on booking creation |
| STY-03 → STY-16 | Own-bookings endpoint depends on session/sign-in |
| STY-16 → STY-17 | Passenger detail needs own-booking scope |
| STY-13, STY-18 → STY-19 | IPN verified payment depends on booking + checkout initiation |
| STY-13 → STY-29, STY-30, STY-31 | Admin views need booking creation as data source |
| STY-29 → STY-30, STY-31 | Admin payment and audit depend on admin booking list |
| STY-32, STY-33 → STY-34, STY-35 | Tests and OpenAPI must be in sync before docs and CI/CD |
| STY-36 (secrets) — can be set up early but validated at startup | No strict ordering, but startup failure if missing |

### Non-Blocking / Parallelizable Dependencies

| Dependency Group | Can Run In Parallel? | Reason |
|---|---|---|
| STY-02 (operator self-registration) | ✅ With STY-01 | Only needs passenger registration DB; operator flow is independent |
| STY-07 (trains) and STY-08 (routes) | ✅ After STY-06 | Both depend on station catalog but are otherwise independent |
| STY-18, STY-19, STY-20, STY-21 (payment flow) | ✅ After STY-13 | All depend on booking creation; IPN, retry, and status are separate concerns |
| STY-22, STY-23, STY-24 (admin users) | ✅ After STY-22 | Admin list, role change, and status toggle are separate endpoints but share auth |
| STY-25, STY-26 (operator review + suspend) | ✅ After STY-23 | Approve/reject and suspend/reactivate are separate admin actions |
| STY-27 (station catalog admin) | ✅ After STY-04 | Independent of train/route creation; only needs auth schema |
| Frontend integration points (search UI, booking UI, payment UI) | ✅ After respective backend foundations | Frontend can be stubbed once API contracts are stable |

---

## 3. Technical Risks and Bottlenecks

| Risk | Affected Epics | Description | Mitigation |
|---|---|---|---|
| **Better Auth session revocation timing** | STY-03, STY-16, STY-25, STY-26 | 24-hour session Max-Age; operator suspension/reactivation must delete sessions; race between session expiry and admin action. | Implement server-side session revocation on suspension/reactivation; health check /ready endpoint. |
| **MongoDB Atlas cross-service boundary** | STY-01, STY-02, STY-04, STY-06, STY-07, STY-08 | Each service owns one DB (`railway_auth`, `railway_catalog`, etc.). Data must not cross boundaries; service tokens for internal REST. | Strict MongoDB schemas per service; gateway only resolves identity; no cross-DB relations. |
| **Express API idempotency and rate limiting** | STY-13, STY-14, STY-19 | Idempotency key replay; SSLCommerz IPN duplicate handling; rate limits on payment retries. | Idempotency key unique per userId; retry tokens; rate limiter per IP/user. |
| **Automatic seat allocation concurrency** | STY-13, STY-15 | Hold expiry worker races; two workers processing same booking; oversell risk. | `findOneAndUpdate` with `status: AVAILABLE && holdExpiresAt > now`; JobLock lease; batch of 100. |
| **Frontend integration under auth state changes** | STY-03, STY-16, STY-25, STY-26 | Session expiry (24h), role/operator status changes; UI must re-fetch permissions. | Auth state management; protected route guards; token refresh where applicable. |
| **Draft trip editing vs. bookings existence** | STY-10 | Coach replacement only allowed if no bookings exist; race between edit and new booking. | PATCH validation: check bookings count at time of edit; 409 if bookings exist. |
| **Admin self-deactivation prevention** | STY-05 | Must prevent last-admin demotion; race between concurrent admin actions. | 409 INVALID_STATE_TRANSITION when attempting self-deactivation; audit entry. |
| **Verified IPN vs. browser cancellation** | STY-19, STY-20 | Server-to-server IPN marks `failed` + releases seats; browser cancellation leaves `pending_payment` until hold expires. | IPN signature verification; browser redirect never changes booking state (per OI-4). |
| **Numeric bounds alignment across docs** | STY-06, STY-07, STY-08 | Station code, route stops, fare, phone, NID bounds must match OpenAPI/contract. | Reference `docs/05` §9; automated lint in CI (E-33). |

---

## 4. Critical Path

The critical path runs through the MVP's core workflow: **registration → sign-in → role enforcement → station/train/route creation → draft trip → search → booking → payment → IPN verification → admin oversight**.

```
STY-01 → STY-03 → STY-04 → STY-06 → STY-07/STY-08 → STY-09 → STY-11 → STY-13 → STY-18/STY-19 → STY-29 → STY-31
```

### Critical Path Detail (earliest-start order)

1. **STY-01** — Passenger registration (no deps; foundational)
2. **STY-02** — Operator self-registration (blocks: STY-01; parallelizable with STY-03 after STY-01)
3. **STY-03** — Sign in and session (blocks: STY-16, STY-25, STY-26; parallelizable with STY-02 after STY-01)
4. **STY-04** — Role-based access control (blocks: STY-05, STY-27; can run after STY-03)
5. **STY-06** — Station catalog (blocks: STY-07, STY-08; can run independently)
6. **STY-07** — Operator-owned trains (blocks: STY-09; parallel with STY-08 after STY-06)
7. **STY-08** — Operator-owned routes (blocks: STY-09, STY-11; parallel with STY-07 after STY-06)
8. **STY-09** — Draft trip creation (blocks: STY-10, STY-11; after STY-07 + STY-08)
9. **STY-10** — Draft trip editing/deletion (blocks: none critical; after STY-09)
10. **STY-11** — Public trip search (blocks: STY-12, STY-13; after STY-06 + STY-07/08)
11. **STY-12** — Trip detail and seat availability (blocks: none critical; after STY-11)
12. **STY-13** — Create booking and hold seats (blocks: STY-14, STY-15, STY-18, STY-19, STY-29, STY-30, STY-31)
13. **STY-14** — Idempotent booking creation (after STY-13)
14. **STY-15** — Hold expiry and release (after STY-13)
15. **STY-18** — SSLCommerz checkout initiation (after STY-13)
16. **STY-19** — Verified IPN processes payment (after STY-13 + STY-18)
17. **STY-20** — Payment failure and retry (after STY-19)
18. **STY-21** — Payment status visible to passenger (after STY-19)
19. **STY-29** — Admin views all bookings (after STY-13)
20. **STY-31** — Admin views audit log (after STY-29)
21. **STY-32** — Unit and integration tests (after STY-13 through STY-31)
22. **STY-33** — OpenAPI kept in sync (after STY-13 through STY-31)
23. **STY-34** — Documentation kept current (after STY-32 + STY-33)
24. **STY-35** — CI/CD pipeline (after STY-32 + STY-33)
25. **STY-36** — Secrets and environment configuration (no strict order; early setup)

**Critical path length**: ~25 steps (sequential chain from STY-01 to STY-35). Parallel branches reduce actual time.

---

## 5. Logical Execution Order (Topological Sort)

### Phase 1 — Foundations (illustrative weeks 1–2; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 1 | Passenger registration | STY-01 | DB schemas, Better Auth setup; no deps |
| 2 | Role-based access control | STY-04 | Auth middleware, 403 checks; after STY-01 |
| 3 | Sign in and session | STY-03 | Session cookie, 24h Max-Age; after STY-01 |
| 4 | Secrets and environment | STY-36 | Env vars, startup validation; no strict order |
| 5 | Admin lists and searches users | STY-22 | After STY-04 + STY-36 |

### Phase 2 — Catalog (illustrative weeks 2–3; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 6 | Station catalog (admin) | STY-06 | Codes, names, cities; after STY-04, STY-36 |
| 7 | Operator-owned trains | STY-07 | Code, seats 1–65; after STY-06 |
| 8 | Operator-owned routes | STY-08 | 2–20 stops; after STY-06 |

### Phase 3 — Search & Booking (illustrative weeks 3–4; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 9 | Draft trip creation | STY-09 | Train + route selection; after STY-07 + STY-08 |
| 10 | Draft trip editing/deletion | STY-10 | After STY-09 |
| 11 | Public trip search | STY-11 | Origin/destination/date; after STY-06 + STY-07/08 |
| 12 | Trip detail and seat availability | STY-12 | After STY-11 |
| 13 | Create booking and hold seats | STY-13 | Core workflow; after STY-11 + STY-04 |
| 14 | Idempotent booking creation | STY-14 | After STY-13 |

### Phase 4 — Payment (illustrative weeks 4–5; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 15 | SSLCommerz hosted checkout initiation | STY-18 | After STY-13 |
| 16 | Verified IPN processes payment | STY-19 | After STY-13 + STY-18 |
| 17 | Payment failure and retry | STY-20 | After STY-19 |
| 18 | Payment status visible to passenger | STY-21 | After STY-19 |

### Phase 5 — Administration (illustrative weeks 5–6; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 19 | Admin changes a user's role | STY-23 | After STY-22 |
| 20 | Admin activates or deactivates a user account | STY-24 | After STY-23 |
| 21 | Admin reviews operator applications | STY-25 | After STY-23 |
| 22 | Admin suspends or reactivates an operator | STY-26 | After STY-25 |
| 23 | Admin manages the station catalog | STY-27 | After STY-04 |
| 24 | Admin oversees operator resources | STY-28 | After STY-27 + STY-07 + STY-08 |
| 25 | Admin views all bookings | STY-29 | After STY-13 |
| 26 | Admin views payments and reconciliation flags | STY-30 | After STY-29 |
| 27 | Admin views audit log | STY-31 | After STY-29 |

### Phase 6 — Testing, Documentation, Deployment (illustrative weeks 6–7; see docs/12 §14)
| Order | Epic | ID | Notes |
|---|---|---|---|
| 28 | Unit and integration tests | STY-32 | C-1..C-18; after STY-13 through STY-31 |
| 33 | OpenAPI kept in sync | STY-33 | After STY-13 through STY-31 |
| 34 | Documentation kept current | STY-34 | After STY-32 + STY-33 |
| 35 | CI/CD pipeline for deployment | STY-35 | After STY-32 + STY-33 |
| 36 | Secrets and environment configuration | STY-36 | Early; validated at startup (already in Phase 1) |

---

## 6. Parallel Work Streams

| Stream | Epics | Can Run In Parallel? | Reason |
|---|---|---|---|
| **Auth foundations** | STY-01, STY-03, STY-04, STY-36 | ✅ | STY-01 is sole blocker for STY-03/STY-04; STY-36 independent |
| **Catalog construction** | STY-06, STY-07, STY-08 | ✅ | STY-06 is sole blocker for STY-07/STY-08; STY-07 and STY-08 independent |
| **Search + booking** | STY-11, STY-12, STY-13, STY-14 | ✅ | STY-11 and STY-12 can run after STY-06/07/08; STY-13 after STY-11; STY-14 after STY-13 |
| **Payment variants** | STY-18, STY-19, STY-20, STY-21 | ✅ | All after STY-13; separate concerns (checkout, IPN, retry, status) |
| **Admin actions** | STY-22, STY-23, STY-24, STY-25, STY-26, STY-27 | ✅ | STY-22 is sole blocker for STY-23/24; STY-23 blocker for STY-25/26; STY-27 independent of train/route |
| **Testing + docs + CI/CD** | STY-32, STY-33, STY-34, STY-35 | ✅ | STY-32/33 can start once their dep set is partially complete; STY-34 after both; STY-35 after STY-32/33 |

---

## 7. Execution Order Summary (Topological Order)

```
STY-01 → STY-03 → STY-04 → STY-06 → STY-07, STY-08 → STY-09 → STY-10
          ↘           → STY-11 → STY-12
           → STY-05 → STY-27 → STY-28
           → STY-22 → STY-23 → STY-24
                         → STY-25 → STY-26
          ↘           → STY-13 → STY-14
                   → STY-18 → STY-19 → STY-20 → STY-21
                   → STY-29 → STY-30
                          → STY-31
                   → STY-32, STY-33 → STY-34 → STY-35
```

All 36 epics are accounted for. No circular dependencies exist. The critical path runs through the core passenger workflow (registration → sign-in → search → booking → payment → admin oversight), with parallel branches for operator catalog, admin actions, and testing/docs/CI/CD.

---

## 8. Dependency-Risk Matrix

| Epic | Primary Risk | Secondary Risk | Mitigation |
|---|---|---|---|
| STY-01 | Better Auth schema drift | — | Lint OpenAPI types; MongoDB migration lock |
| STY-03 | Session fixation after 24h | Token reuse on expiry | Rotate session cookie on sign-in; /ready checks DB reachability |
| STY-06 | Station code collision | Duplicate codes block train/route creation | Unique index on code; API 409 on conflict |
| STY-07 | Train referenced by published trip | Soft-delete prevents data loss | Check trip references before deactivation; 409 if active |
| STY-09 | Coach seats don't sum to 1–65 | Invalid coach configuration | Validation on create; sum check; 400 on mismatch |
| STY-13 | Concurrent bookings oversell | Two holds claimed for same seat | `findOneAndUpdate` with AVAILABLE filter; JobLock; batch of 100 |
| STY-15 | Hold expiry worker race | Two workers process same booking | JobLock lease; condition `holdExpiresAt <= now && status = HELD` |
| STY-18 | SSLCommerz URL tampering | — | HTTPS-only; amount validated against booking total |
| STY-19 | Duplicate IPN processing | Resale of released seats | Idempotent key; `status = HELD` check before confirm |
| STY-25 | Operator approval timing | Pending operator signs in before approval | AC-AUTH-8.2: pending → passenger-level only; no operator writes |
| STY-32 | Test flakiness from races | Concurrent booking tests fail | Use JobLock in tests; deterministic hold expiry; mock time |
| STY-33 | OpenAPI mismatch after endpoint change | — | CI step: `npm run lint:openapi`; auto-update script |
| STY-35 | CI/CD deploy fails in prod | — | Health checks /health and /ready; staged rollout; rollback script |