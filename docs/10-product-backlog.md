# 10 — Product Backlog (MVP)

**Status:** Complete

## Scope

This backlog is derived from the approved use cases and acceptance criteria in `docs/08-use-cases.md` and `docs/09-acceptance-criteria.md`. It covers backend, frontend, database, authentication, security, testing, documentation, and deployment items. Out-of-scope features (refunds, email/SMS, OAuth/MFA, real-time seat maps, reports/analytics, mobile/offline, waiting lists, discounts, promo codes) are not included.

## Legend

- **Epic** — Major functional area grouping related stories.
- **Story** — User-focused deliverable with acceptance criteria.
- **Task** — Specific development work (backend, frontend, DB, test, doc, deploy).
- **Relative Story Points** — 1 = small, 2 = medium, 3 = large, 5 = extra-large (avoid 5).
- **Definition of Done** — Minimal checklist: code reviewed, unit tests pass, integration/endpoint test passes, docs updated, no open conflicts.

---

## 1. Authentication and Authorization

### E-01 — Passenger registration
| Field | Value |
|---|---|
| ID | STY-01 |
| Title | Register a new passenger account |
| Description | Passenger enters name, email, password; API validates, creates Better Auth user with role `passenger` and `operatorStatus none`. |
| Related UC | UC-P-01 |
| Related FR | FR-AUTH-1, FR-AUTH-2, FR-AUTH-4 |
| Priority | Must |
| Acceptance Criteria | AC-AUTH-1.1–1.5 |
| Effort | 3 |
| Dependencies | None |
| Definition of Done | Registration endpoint returns 201; user can sign in; password is hashed; audit entry written. |

### E-02 — Operator self-registration
| Field | Value |
|---|---|
| ID | STY-02 |
| Title | Register as an operator with pending status |
| Description | Visitor submits operator details; API creates user with role `operator` and `operatorStatus pending`; no session cookie; second write sets company name. |
| Related UC | UC-O-01 |
| Related FR | FR-AUTH-7 |
| Priority | Must |
| Acceptance Criteria | AC-AUTH-7.1–7.5 |
| Effort | 5 |
| Dependencies | STY-01 (passenger registration) |
| Definition of Done | Application submitted; UI shows "sign in to check status"; no partial account remains on failure. |

### E-03 — Sign in and session
| Field | Value |
|---|---|
| ID | STY-03 |
| Title | Authenticated sign-in with 24-hour session |
| Description | Passenger or operator signs in; API sets HttpOnly Secure SameSiteLax session cookie Max-Age 86400; session expires after 24 hours regardless of use. |
| Related UC | UC-P-02, UC-O-02 |
| Related FR | FR-AUTH-3 |
| Priority | Must |
| Acceptance Criteria | AC-AUTH-3.1–3.5 |
| Effort | 3 |
| Dependencies | STY-01 |
| Definition of Done | Session cookie set; protected endpoint returns 200; 24h later returns 401; sign-out clears cookie. |

### E-04 — Role-based access control
| Field | Value |
|---|---|
| ID | STY-04 |
| Title | Enforce role and ownership on every protected endpoint |
| Description | Backend validates caller's role and ownership per AC-X-3; service returns 403 if unauthorized; gateway authenticates, owning service authorizes. |
| Related UC | All protected use cases |
| Related FR | FR-AUTH-6 |
| Priority | Must |
| Acceptance Criteria | AC-AUTH-6.1–6.5 |
| Effort | 3 |
| Dependencies | STY-03 |
| Definition of Done | All protected endpoints have role checks; 403 returned for cross-owner requests; no security bypass. |

### E-05 — Admin self-deactivation prevention
| Field | Value |
|---|---|
| ID | STY-05 |
| Title | Admin cannot deactivate own account |
| Description | Admin mutation to deactivate own user account returns 409 INVALID_STATE_TRANSITION; only other users may be deactivated. |
| Related UC | UC-A-03 |
| Related FR | FR-ADM-5 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-5.6 |
| Effort | 2 |
| Dependencies | STY-04 |
| Definition of Done | API rejects self-deactivation; admin can deactivate other users; audit entry written. |

---

## 2. Stations, Trains, Routes, and Schedules

### E-06 — Station catalog (admin)
| Field | Value |
|---|---|
| ID | STY-06 |
| Title | Admin creates, updates, and deactivates stations |
| Description | Admin manages station codes (uppercase letters/digits 2–8), names, cities. Inactive stations omitted from public reads. |
| Related UC | UC-A-06 |
| Related FR | FR-CAT-1 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-1.1–1.8 |
| Effort | 5 |
| Dependencies | STY-04 |
| Definition of Done | Station CRUD endpoints; inactive stations filtered; audit entries on mutations. |

### E-07 — Operator-owned trains
| Field | Value |
|---|---|
| ID | STY-07 |
| Title | Approved operator creates, updates, and soft-deactivates own trains |
| Description | Operator creates train with code, name, totalSeats 1–65; code unique per operator; updates and deactivations scoped to owner; train not deletable if referenced by non-cancelled trip. |
| Related UC | UC-O-03 |
| Related FR | FR-CAT-2 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-2.1–2.7 |
| Effort | 5 |
| Dependencies | STY-06, STY-04 |
| Definition of Done | Train CRUD scoped to owner; 403 for other operators; seats bounded 1–65; audit entries. |

### E-08 — Operator-owned routes
| Field | Value |
|---|---|
| ID | STY-08 |
| Title | Approved operator creates, updates, and soft-deactivates own routes |
| Description | Operator defines route with 2–20 ordered stops, non-decreasing offsets, unique stations. Code unique per operator. Inactive if referenced by published trip. |
| Related UC | UC-O-04 |
| Related FR | FR-CAT-3, FR-CAT-6 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-3.1–3.7, AC-CAT-6.1–6.7 |
| Effort | 5 |
| Dependencies | STY-06, STY-04 |
| Definition of Done | Route CRUD scoped to owner; 403 for other operators; stop bounds 2–20; audit entries. |

### E-09 — Draft trip creation
| Field | Value |
|---|---|
| ID | STY-09 |
| Title | Approved operator creates a draft trip |
| Description | Operator selects own active train and route; enters future departure and later arrival; defines 1–10 coaches with unique codes, travel classes, integer fares, seat counts summing to 1–65. Result is `draft` schedule, not yet searchable. |
| Related UC | UC-O-05 |
| Related FR | FR-CAT-3, FR-CAT-4, FR-CAT-5 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-3.1–3.7, AC-CAT-4.1–4.5, AC-CAT-5.1–5.5 |
| Effort | 5 |
| Dependencies | STY-07, STY-08 |
| Definition of Done | Draft trip returned; snapshotted names; seatCount = sum of coach seats; not searchable; ownerId set. |

### E-10 — Draft trip editing and deletion
| Field | Value |
|---|---|
| ID | STY-10 |
| Title | Operator edits or deletes own draft trip |
| Description | Operator may PATCH departure/arrival/coaches on a draft; coach replacement allowed only if no bookings exist. Hard delete removes the draft and its seats. Published trips are immutable. |
| Related UC | UC-O-06 |
| Related FR | FR-CAT-6 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-6.1–6.7 |
| Effort | 3 |
| Dependencies | STY-09 |
| Definition of Done | PATCH and DELETE on drafts; 409 on published trips; 409 if bookings exist; audit entries. |

---

## 3. Search and Trip Discovery

### E-11 — Public trip search
| Field | Value |
|---|---|
| ID | STY-11 |
| Title | Public search trips by origin, destination, and date |
| Description | Public caller searches with origin/destination station codes and date. Only published trips with future departure and available seats are returned. Date is Asia/Dhaka day window. |
| Related UC | UC-P-05 |
| Related FR | FR-SRCH-1, FR-SRCH-2, FR-SRCH-3, FR-SRCH-4 |
| Priority | Must |
| Acceptance Criteria | AC-SRCH-1.1–1.7, AC-SRCH-2.1–2.7, AC-SRCH-3.1–3.7, AC-SRCH-4.1–4.6 |
| Effort | 5 |
| Dependencies | STY-06, STY-08 |
| Definition of Done | Search endpoint returns paginated results; availableSeatCount correct; minFare integer; no internal fields exposed; 400 on missing/invalid params. |

### E-12 — Trip detail and seat availability
| Field | Value |
|---|---|
| ID | STY-12 |
| Title | View published trip detail and seat availability |
| Description | Public caller views trip detail: train, route, times, status, seatCount, availableSeatCount, class summaries, minFare. No passenger or payment data. |
| Related UC | UC-P-06 |
| Related FR | FR-SRCH-2 |
| Priority | Must |
| Acceptance Criteria | AC-SRCH-2.1–2.7 |
| Effort | 3 |
| Dependencies | STY-11 |
| Definition of Done | Detail endpoint returns correct structure; availableSeatCount excludes held/booked; status one of pending_payment/confirmed/expired/failed (not shown to public). |

---

## 4. Booking and Seat Hold

### E-13 — Create booking and hold seats
| Field | Value |
|---|---|
| ID | STY-13 |
| Title | Passenger books 1–6 seats on a published trip |
| Description | Signed-in passenger requests specific coach-scoped seats; API atomically claims seats from AVAILABLE to HELD; booking status pending_payment; holdExpiresAt = createdAt + 10 minutes; 1–6 seats accepted; 0 or 7+ returns 400. |
| Related UC | UC-P-07 |
| Related FR | FR-BOOK-1, FR-BOOK-2, FR-BOOK-6 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-1.1–1.7, AC-BOOK-2.1–2.8, AC-BOOK-6.1–6.6 |
| Effort | 5 |
| Dependencies | STY-11, STY-04 |
| Definition of Done | Booking created with pending_payment status; seats HELD; holdExpiresAt set; PNR generated; no double-booking. |

### E-14 — Idempotent booking creation
| Field | Value |
|---|---|
| ID | STY-14 |
| Title | Replay same booking with same idempotency key is safe |
| Description | Same key+payload returns original booking 200 with Idempotent-Replayed: true; no second booking or hold; missing/invalid key returns 400. |
| Related UC | UC-P-07 |
| Related FR | FR-BOOK-9 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-9.1–9.7 |
| Effort | 3 |
| Dependencies | STY-13 |
| Definition of Done | Idempotency key unique per userId; replay safe; invalid key rejected. |

### E-15 — Hold expiry and release
| Field | Value |
|---|---|
| ID | STY-15 |
| Title | Background worker releases expired holds |
| Description | Worker runs every 60 seconds, acquires JobLock lease, queries pending_payment bookings with holdExpiresAt <= now, conditionally updates to expired and releases seats to AVAILABLE. No oversell; idempotent; batch of 100. |
| Related UC | UC-P-08 (pay flow) |
| Related FR | FR-BOOK-7, FR-BOOK-8 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-7.1–7.9 |
| Effort | 5 |
| Dependencies | STY-13 |
| Definition of Done | Worker process; JobLock; batch processing; confirmed no seat oversell; expired bookings release seats. |

### E-16 — Passenger views own bookings
| Field | Value |
|---|---|
| ID | STY-16 |
| Title | Passenger views their own bookings |
| Description | Any authenticated passenger calls GET /api/v1/bookings; only their bookings returned; paginated; 401 if no session. |
| Related UC | UC-P-10 |
| Related FR | FR-BOOK-8 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-8.1–8.9 |
| Effort | 3 |
| Dependencies | STY-03 |
| Definition of Done | Own-bookings endpoint scopes by passenger; other passengers' bookings not returned; 401 without session. |

### E-17 — Passenger views booking detail and manifest
| Field | Value |
|---|---|
| ID | STY-17 |
| Title | Passenger views booking detail, manifest, and tickets |
| Description | Passenger calls GET /api/v1/bookings/{id}; manifest shows name+phone per seat; NID masked for non-owner/non-admin; tickets show status and seat; operator/admin see full NID. |
| Related UC | UC-P-11 |
| Related FR | FR-BOOK-3, FR-BOOK-8 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-3.1–3.7, AC-BOOK-8.5–8.9 |
| Effort | 3 |
| Dependencies | STY-16 |
| Definition of Done | Detail endpoint returns manifest; NID masked per role; ticket list correct; 403 for unauthorized callers. |

---

## 5. Payment

### E-18 — SSLCommerz hosted checkout initiation
| Field | Value |
|---|---|
| ID | STY-18 |
| Title | Initiate payment via SSLCommerz hosted page |
| Description | API returns hosted checkout URL; amount in BDT from booking total; provider is SSLCommerz only; no card data collected. |
| Related UC | UC-P-08 |
| Related FR | FR-PAY-1, FR-PAY-2, FR-PAY-3 |
| Priority | Must |
| Acceptance Criteria | AC-PAY-1.1–1.4, AC-PAY-2.1–2.5, AC-PAY-3.1–3.4 |
| Effort | 5 |
| Dependencies | STY-13 |
| Definition of Done | Checkout URL returned; amount matches booking total; URL is HTTPS; no card fields stored. |

### E-19 — Verified IPN processes payment
| Field | Value |
|---|---|
| ID | STY-19 |
| Title | SSLCommerz IPN verified; booking confirmed; tickets issued |
| Description | Server-to-server IPN verified with SSLCommerz; booking status changed to confirmed; seats moved from HELD to BOOKED; one ticket per passenger; inventory booked count updated. Duplicate IPN idempotent. |
| Related UC | UC-P-09 |
| Related FR | FR-PAY-4, FR-PAY-5, FR-PAY-7 |
| Priority | Must |
| Acceptance Criteria | AC-PAY-4.1–4.6, AC-PAY-5.1–5.6, AC-PAY-7.1–7.8 |
| Effort | 5 |
| Dependencies | STY-13, STY-18 |
| Definition of Done | IPN verified; booking confirmed; tickets issued; duplicate IPN safe; 200 returned to provider. |

### E-20 — Payment failure and retry
| Field | Value |
|---|---|
| ID | STY-20 |
| Title | Payment failure marks booking failed; retry while held works |
| Description | Verified failure IPN marks booking failed and releases seats. Browser cancellation leaves booking pending_payment until hold expires. Passenger may retry payment while booking is pending_payment and hold valid; each retry creates a new tranId. Confirmed/expired bookings cannot retry. |
| Related UC | UC-P-09 |
| Related FR | FR-PAY-8, FR-PAY-9 |
| Priority | Must |
| Acceptance Criteria | AC-PAY-8.1–8.7, AC-PAY-9.1–9.7 |
| Effort | 5 |
| Dependencies | STY-19 |
| Definition of Done | Failure IPN path; retry-while-held path; confirmed/expired are terminal; no seat oversell. |

### E-21 — Payment status visible to passenger
| Field | Value |
|---|---|
| ID | STY-21 |
| Title | Passenger sees booking status matching one of four approved values |
| Description | Booking status is one of pending_payment, confirmed, expired, failed; UI shows approved label+colour; no internal fields exposed. |
| Related UC | UC-P-11, UC-P-12 |
| Related FR | FR-BOOK-10 |
| Priority | Must |
| Acceptance Criteria | AC-BOOK-10.1–10.6 |
| Effort | 3 |
| Dependencies | STY-19 |
| Definition of Done | Status enum mapped to snake_case; UI uses approved labels; filter by status works. |

---

## 6. Administration

### E-22 — Admin lists and searches users
| Field | Value |
|---|---|
| ID | STY-22 |
| Title | Admin lists and searches users |
| Description | Admin calls GET /admin/users with optional q, role, isActive filters; paginated list returned with user ID, name, email, role, operatorStatus, active state. |
| Related UC | UC-A-01 |
| Related FR | FR-ADM-1 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-1.1–1.10 |
| Effort | 5 |
| Dependencies | STY-04 |
| Definition of Done | List endpoint; filter by role/isActive; pagination; 403 for non-admin. |

### E-23 — Admin changes a user's role
| Field | Value |
|---|---|
| ID | STY-23 |
| Title | Admin changes a user's role (passenger/operator/admin) |
| Description | Admin PATCH /admin/users/{id}/role; safety: no self-demotion of last active admin; role change to operator also sets operatorStatus approved; sessions deleted; audit entry. |
| Related UC | UC-A-02 |
| Related FR | FR-ADM-1, FR-AUTH-9 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-1.1–1.10 |
| Effort | 5 |
| Dependencies | STY-22 |
| Definition of Done | Role change; sessions deleted; 409 on self-demotion of last admin; audit entry. |

### E-24 — Admin activates or deactivates a user account
| Field | Value |
|---|---|
| ID | STY-24 |
| Title | Admin toggles user active state |
| Description | Admin PATCH /admin/users/{id}/status; on deactivation all sessions deleted; on reactivation user can sign in; 403 for non-admin; 404 for unknown user. |
| Related UC | UC-A-03 |
| Related FR | FR-ADM-1, FR-AUTH-9 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-1.1–1.10 |
| Effort | 3 |
| Dependencies | STY-23 |
| Definition of Done | Status toggle; sessions revoked on deactivation; 403 non-admin; 404 unknown. |

### E-25 — Admin reviews operator applications
| Field | Value |
|---|---|
| ID | STY-25 |
| Title | Admin approves or rejects pending operator applications |
| Description | Admin views pending queue; conditional transition pending→approved or pending→rejected; reason recorded; audit entry; approved operator may sign in; rejected operator denied at login. |
| Related UC | UC-A-04 |
| Related FR | FR-ADM-2, FR-AUTH-7 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-2.1–2.11 |
| Effort | 5 |
| Dependencies | STY-23 |
| Definition of Done | Approve/reject flow; status transitions; audit; sign-in works for approved. |

### E-26 — Admin suspends or reactivates an operator
| Field | Value |
|---|---|
| ID | STY-26 |
| Title | Admin suspends or reactivates an approved operator |
| Description | Admin POST /admin/operators/{id}/suspend or /reactivate; approved→suspended or suspended→approved; sessions deleted on suspension; 409 on invalid transitions (e.g., suspending pending); audit entry. |
| Related UC | UC-A-05 |
| Related FR | FR-ADM-2, FR-AUTH-8 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-2.1–2.11 |
| Effort | 5 |
| Dependencies | STY-25 |
| Definition of Done | Suspend/reactivate flow; sessions revoked; 409 invalid; audit. |

### E-27 — Admin manages the station catalog
| Field | Value |
|---|---|
| ID | STY-27 |
| Title | Admin creates, updates, and deactivates stations |
| Description | (Duplicate of STY-06 for clarity in admin context.) Admin manages station codes/names/cities; uniqueness; 409 on duplicate; 400 on invalid; 409 if referenced by active route. |
| Related UC | UC-A-06 |
| Related FR | FR-CAT-1 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-1.1–1.8 |
| Effort | 3 |
| Dependencies | STY-04 |
| Definition of Done | Station CRUD; inactive filtered; audit entries. |

### E-28 — Admin oversees operator resources
| Field | Value |
|---|---|
| ID | STY-28 |
| Title | Admin views and corrects any operator's trains, routes, and trips |
| Description | Admin lists and filters all operators' resources; may update or soft-deactivate any train/route; may edit draft, publish, cancel, or delete draft of any trip; all mutations authorized and audited with admin as actor. |
| Related UC | UC-A-07 |
| Related FR | FR-CAT-8, FR-ADM-4 |
| Priority | Must |
| Acceptance Criteria | AC-CAT-8.1–8.7, AC-ADM-4.1–4.9 |
| Effort | 5 |
| Dependencies | STY-27, STY-07, STY-08 |
| Definition of Done | Admin oversight endpoints; 403 for non-admin; all mutations audited. |

### E-29 — Admin views all bookings
| Field | Value |
|---|---|
| ID | STY-29 |
| Title | Admin finds and inspects any booking |
| Description | Admin calls GET /admin/bookings with optional status, pnr, userId, tripId, date filters; paginated list with user email and trip summary; detail view includes manifest and tickets (admin view). No manual confirm/refund action. |
| Related UC | UC-A-08 |
| Related FR | FR-ADM-3 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-3.1–3.8 |
| Effort | 5 |
| Dependencies | STY-13 |
| Definition of Done | Admin booking list and detail; 403 for non-admin; no manual refund/confirm endpoint. |

### E-30 — Admin views payments and reconciliation flags
| Field | Value |
|---|---|
| ID | STY-30 |
| Title | Admin reviews payment attempts and reconciliation flags |
| Description | Admin calls GET /admin/payments with optional status, needsReview, bookingId, date filters; paginated list includes needsReview flag; late successes visible; failed/cancelled visible; no manual confirm/refund. |
| Related UC | UC-A-09 |
| Related FR | FR-ADM-3, FR-PAY-8 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-3.1–3.8, AC-PAY-8.1–8.7 |
| Effort | 5 |
| Dependencies | STY-29 |
| Definition of Done | Admin payment list and detail; needsReview filter; 403 for non-admin. |

### E-31 — Admin views audit log
| Field | Value |
|---|---|
| ID | STY-31 |
| Title | Admin inspects the append-only audit log |
| Description | Admin calls GET /admin/audit-logs with optional entityType, entityId, actorId, action, date filters; paginated list with actor, action, entity, before/after (redacted); append-only; 403 for non-admin; no edit/delete. |
| Related UC | UC-A-10 |
| Related FR | FR-ADM-4 |
| Priority | Must |
| Acceptance Criteria | AC-ADM-4.1–4.9 |
| Effort | 3 |
| Dependencies | STY-29 |
| Definition of Done | Audit log endpoint; filtering; redaction of secrets; append-only confirmed. |

---

## 7. Testing, Documentation, and Deployment

### E-32 — Unit and integration tests for critical paths
| Field | Value |
|---|---|
| ID | STY-32 |
| Title | Automated tests for booking concurrency, payment verification, hold expiry, role auth, gateway contracts |
| Description | Test suite covers: concurrent bookings (C-1–C-2), confirmation vs expiry race (C-7), duplicate IPN (C-8), late IPN after expiry (C-9), concurrent publish (C-10), cancel vs booking race (C-11), double approval race (C-12), last-admin demotion (C-13), two pending bookings (C-14), two workers (C-15), revocation vs request (C-16), concurrent registration (C-17), concurrent payment retries (C-18). Also gateway-to-service contract tests against OpenAPI. |
| Related FR | All FRs; concurrency matrix C-1–C-18 |
| Priority | Must |
| Acceptance Criteria | AC-NFR-12.1, AC-NFR-13.1 |
| Effort | 8 |
| Dependencies | STY-13 through STY-31 |
| Definition of Done | All critical-path tests pass in CI; contract tests green; coverage report. |

### E-33 — OpenAPI specification kept in sync
| Field | Value |
|---|---|
| ID | STY-33 |
| Title | `docs/openapi.yaml` reflects implemented endpoints and Zod schemas |
| Description | Lint with approved OpenAPI validator; all MVP endpoints documented; every documented operation exists; no route or payload mismatches; accepted warnings only. |
| Related FR | FR-AUTH-6, FR-AUTH-9, FR-CAT-1–8, FR-SRCH-1–4, FR-BOOK-1–11, FR-PAY-1–11, FR-ADM-1–5 |
| Priority | Must |
| Acceptance Criteria | AC-NFR-13.1 |
| Effort | 3 |
| Dependencies | STY-13 through STY-31 |
| Definition of Done | OpenAPI lint passes; mismatches resolved; document updated. |

### E-34 — Documentation kept current
| Field | Value |
|---|---|
| ID | STY-34 |
| Title | `docs/08-use-cases.md`, `docs/09-acceptance-criteria.md`, `docs/10-product-backlog.md` are up to date |
| Description | All use cases have ID/name/actor/goal/preconditions/main flow/alternatives/postconditions. All FRs have at least one AC. All open questions resolved or recorded. Backlog items have DoD checked. |
| Related UC | All |
| Priority | Should |
| Acceptance Criteria | All items in this backlog have DoD checked; no missing ACs; conflicts recorded in §12 of doc 09. |
| Effort | 2 |
| Dependencies | STY-32, STY-33 |
| Definition of Done | All three docs match; git commits; reviewer sign-off. |

### E-35 — CI/CD pipeline for deployment
| Field | Value |
|---|---|
| ID | STY-35 |
| Title | CI/CD pipeline builds, tests, and deploys services |
| Description | GitHub Actions (or equivalent): lint, unit tests, integration tests, OpenAPI lint, type check; deploy each service (gateway, auth, catalog, trip, booking, audit) to separate environments; health checks on /health and /ready. |
| Related FR | All (coverage) |
| Priority | Must |
| Acceptance Criteria | Pipeline runs on every PR; all checks pass on main; services deployable. |
| Effort | 5 |
| Dependencies | STY-32, STY-33 |
| Definition of Done | Pipeline green; services deployable; /health returns 200 ok; /ready returns 503 if DB unavailable. |

### E-36 — Secrets and environment configuration
| Field | Value |
|---|---|
| ID | STY-36 |
| Title | All secrets come from environment variables; no hardcoded credentials |
| Description | Payment SSLCommerz credentials, service tokens, database URLs, JWT secrets from env vars only; startup validation fails fast if missing; no credentials in repo or logs. |
| Related FR | AC-NFR-8.1, AC-X-6, AC-X-12 |
| Priority | Must |
| Acceptance Criteria | AC-NFR-8.1 |
| Effort | 2 |
| Dependencies | None |
| Definition of Done | Env var checklist; startup validation; secret scanning CI step; no credentials in code. |

---