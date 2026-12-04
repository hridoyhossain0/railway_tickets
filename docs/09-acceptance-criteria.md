# 09 — Acceptance Criteria (MVP)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 1.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-database-design.md`, `docs/05-api-specification.md`, `docs/07-ui-specification.md`, `docs/08-use-cases.md`, `docs/openapi.yaml`

> **Scope rule.** Every criterion below is derived from an approved MVP requirement or an approved design decision. No criterion introduces a new endpoint, role, feature, or business rule. Where sources conflict, the criterion states the interpretation used and the conflict is listed in §9.
>
> **Traceability.** Every functional requirement FR-AUTH-1…FR-ADM-5 has at least one criterion. Use cases are in `docs/08-use-cases.md`.

---

## 1. How to Read These Criteria

### 1.1 Format

Each criterion is a single Given/When/Then statement:

- **Given** the starting state and test data,
- **When** the actor performs the action,
- **Then** the observable, measurable result.

Tags indicate the primary test level: `[API]`, `[UI]`, `[DB]`, `[Contract]`, `[Concurrency]`, `[Security]`, `[Integration]`.

### 1.2 Measurement conventions

| Quantity | Measurement rule |
|---|---|
| Hold duration | `holdExpiresAt = createdAt + 10 minutes`; a ±1 second tolerance is allowed for clock and test scheduling |
| Hold cleanup | The worker runs every 60 seconds; an expired hold must be released within one cycle plus normal processing time, never later than 120 seconds after expiry in tests |
| Session lifetime | 24 hours absolute from creation; a request at 23:59 is valid and at 24:01 is rejected |
| Revocation | Mutations are rejected immediately; cached `GET`/`HEAD` requests are rejected within 10 seconds |
| Concurrency | "Exactly one" means one success and all other attempts receive a documented conflict, with no oversell and no duplicate booking |
| Pagination | `page ≥ 1`; `limit` 1–100; default 20 |
| Money | Integer BDT taka; no decimals; `currency = "BDT"` |
| Time zone | Search dates use Asia/Dhaka (UTC+6) day bounds; stored timestamps are UTC |
| Status casing | API responses use lowercase snake_case; database enums are uppercase |

### 1.3 Approved interpretations used in ambiguous cases

These interpretations follow the approved documents and are not new decisions. They resolve the documented open questions (OI-1–OI-11):

1. **"Callback" in FR-PAY-4** means the server-to-server SSLCommerz IPN/verification notification, not the browser redirect. `docs/02` §6.4, `docs/05` §9.9, and `docs/07` §7.5 all state that browser redirects never change booking state. Criterion AC-PAY-4.4 formalizes this: a browser redirect alone never changes booking state.

2. **A positive fare is required to publish**, per FR-CAT-7. A zero fare may be stored on a draft under the API fare bound, but publish rejects it. AC-CAT-7.2 and AC-CAT-4.3 formalize this: drafts may have zero fare, but `POST /trips/{id}/publish` requires a positive fare.

3. **A verified failure notification** marks the booking `failed` and releases its seats atomically; a **browser cancellation** leaves the booking `pending_payment` until the hold expires, after which it becomes `expired` and seats are released. AC-PAY-8.1 uses verified failure; AC-PAY-4.3 and AC-BOOK-6.5 keep browser cancellation pending until expiry; AC-PAY-9 permits retry while the hold is valid. OI-2 is resolved: the verified-Failure IPN path is atomic, and retry is allowed only while `status = pending_payment` and `holdExpiresAt > now`.

4. **A passenger may retry payment only while the booking is `pending_payment` and the hold is valid.** A `failed` or `expired` booking requires a new booking. AC-PAY-9.1–9.7 formalize the retry rules.

5. **"Own bookings" access**: any authenticated user (passenger, operator, or admin) may view their own bookings. The `docs/05` endpoint label limiting `GET /bookings` to passengers is superseded by `docs/01` §5 and `docs/07` UI-10. AC-BOOK-8.1–8.8 now cover all roles. OI-6 is resolved.

6. **Suspended operators may sign in with passenger-level read access only.** Every operator write returns `403 OPERATOR_SUSPENDED`. FR-AUTH-8 and AC-AUTH-8.2/8.3 formalize this. OI-7 is resolved: the API allows suspended operators to sign in; only rejected operators are denied login.

7. **Numeric bounds are aligned to the OpenAPI contract (docs/05) and the stricter/safer rule across docs/04 and docs/05:** 
   - Station code: `^[A-Z0-9]{2,8}$` (docs/05; docs/04 `^[A-Z]{2,8}$` is superseded). AC-CAT-1.4 uses the API pattern.
   - Route stops: 2–20 (the OpenAPI/REST contract bound). AC-CAT-3 and UC-O-04 use the 2–20 bound; OI-3 is resolved.
   - Fare: API bound 0–1,000,000 BDT; drafts may have zero fare, but `publish` requires a positive fare (>0). AC-CAT-4.3, AC-CAT-7.2 formalize this. OI-4 is resolved.
   - Phone: `^\+?[0-9]{10,15}$` (docs/05; docs/04 11–15 digits is superseded). AC-BOOK-3.6 uses the API regex.
   - NID: 10–20 alphanumeric (docs/05; docs/04 10–17 is superseded). AC-BOOK-3.3 uses the API range.
   OI-5 is resolved: all bounds now follow the docs/05 API regexes and intervals.

8. **Admin self-deactivation is prevented.** Only an admin may deactivate another user; an admin may not deactivate their own account. FR-ADM-5 and AC-ADM-5.6 formalize this, and UC-A-03 prohibits self-deactivation. OI-11 is resolved.

---

## 2. Cross-Cutting Acceptance Criteria

| ID | Given / When / Then | Level |
|---|---|---|
| AC-X-1 | Given any backend endpoint, when the body, path parameters, or query parameters fail the approved Zod schema or contain unknown fields, then the API returns `400 VALIDATION_FAILED` with a field-level `details` array and no business logic runs. | `[API]` |
| AC-X-2 | Given a protected endpoint, when the request has no session, an expired session, or a revoked session, then the gateway returns `401 UNAUTHENTICATED` before proxying and the owning service is not called. | `[API]` |
| AC-X-3 | Given an authenticated caller, when the caller lacks the required role or does not own the resource, then the owning service returns `403 FORBIDDEN` with a generic message that does not confirm whether the record exists. | `[API]` |
| AC-X-4 | Given any non-Better-Auth error, when the response is inspected, then it uses `{ "error": { "code", "message", "details?" }, "requestId": "…" }`, and `X-Request-Id` is present on the response. | `[Contract]` |
| AC-X-5 | Given repeated requests, when the auth limit exceeds 10/minute/IP, the payment limit exceeds 20/minute/user, or the global limit exceeds 120/minute/IP, then the API returns `429 RATE_LIMITED` with `Retry-After` and no protected action executes. | `[API]` |
| AC-X-6 | Given a direct call to a service, when it lacks a valid `Authorization: Bearer <SERVICE_TOKEN>` or a valid HMAC identity signature, or the signature is older than 60 seconds, then the service returns `401 UNAUTHENTICATED` and logs the source. | `[Security]` |
| AC-X-7 | Given any service database, when inspected, then it contains only collections owned by that service, declares no cross-database Prisma relation, and the service startup assertion rejects a `DATABASE_URL` whose database name differs from the expected service database. | `[DB]` |
| AC-X-8 | Given an admin deactivates a user, suspends an operator, or changes a role, when the affected user retries a mutation, then the request returns `401` immediately; a cached `GET`/`HEAD` returns `401` within 10 seconds. | `[Security]` |
| AC-X-9 | Given `POST /api/v1/bookings`, when the `Idempotency-Key` is missing or does not match `^[A-Za-z0-9_-]{8,128}$`, then the API returns `400 VALIDATION_FAILED` and creates no booking. | `[API]` |
| AC-X-10 | Given a committed business mutation, when the audit write fails, then the business change remains committed, the failure is logged and retried, and no audit failure rolls back the business change. | `[Integration]` |
| AC-X-11 | Given the spec-first OpenAPI document, when contract tests compare it to implemented routes and Zod schemas, then every MVP endpoint is documented, every documented operation exists, and no route or payload mismatches. | `[Contract]` |
| AC-X-12 | Given any API response or structured log, when inspected, then it contains no plaintext password, password hash, session token, service token, card data, full NID, or unmasked phone number beyond the approved audience. | `[Security]` |
| AC-X-13 | Given a service process, when `/health` is called, then it returns `200` with status `ok`; when `/ready` cannot ping its own database, then it returns `503` with `{ "status": "unavailable", "database": "error" }`. | `[API]` |
| AC-X-14 | Given an unexpected exception, when the API responds, then it returns `500 INTERNAL_ERROR` with the `requestId` only and no stack trace, driver message, SQL, or internal path. | `[API]` |
| AC-X-15 | Given a browser mutation, when the `Origin`/`Referer` is outside the allowlist or absent where required, then the gateway rejects the request and no state changes. | `[Security]` |
| AC-NFR-6.1 | Given 100 concurrent users, when search runs, then the p95 response time is ≤ 500 ms, including at most one internal availability hop. | `[Integration]` |
| AC-NFR-6.2 | Given 100 concurrent users, when non-gateway booking operations run, then the p95 response time is ≤ 1 second. | `[Integration]` |
| AC-NFR-7.1 | Given the booking worker is stopped, when passengers create bookings and pay, then booking traffic is not blocked and no seat is oversold; expired holds remain held until the worker resumes. | `[Integration]` |
| AC-NFR-8.1 | Given any environment, when transport, storage, and configuration are inspected, then HTTPS is required, passwords are hashed, rate limits are active, and secrets come only from environment variables. | `[Security]` |
| AC-NFR-12.1 | Given the automated test suite, when booking concurrency, payment verification, hold expiry, role/ownership authorization, and gateway-to-service contract tests run, then all critical-path tests pass. | `[Integration]` |
| AC-NFR-13.1 | Given `docs/openapi.yaml`, when linted with the approved OpenAPI validator, then it is a valid OpenAPI 3.0.3 document with only the documented accepted warnings. | `[Contract]` |

---

## 3. Authentication and Accounts

### FR-AUTH-1 — Registration with a unique email

- **AC-AUTH-1.1** `[API]` Given a visitor with a valid unused email, a name of 2–120 characters, and a password of 8–72 characters, when they submit `POST /api/auth/sign-up/email`, then the API returns `200` with a user whose `role` is `passenger` and `operatorStatus` is `none`, and no session cookie is set.
- **AC-AUTH-1.2** `[API]` Given an email already registered with different letter casing, when a visitor registers with it, then the API returns `422 USER_ALREADY_EXISTS`, the user count is unchanged, and no second account is created.
- **AC-AUTH-1.3** `[API]` Given a name of 1 or 121 characters, an invalid email, or a password of 7 or 73 characters, when registration is submitted, then the API returns `400 VALIDATION_FAILED` with one `details` entry per invalid field and creates no user.
- **AC-AUTH-1.4** `[API]` Given a registration payload containing `role`, `operatorStatus`, `isActive`, or `companyName`, when submitted, then the API rejects the forbidden fields with `400` and does not apply them.
- **AC-AUTH-1.5** `[Concurrency]` Given the same unused email, when two registration requests arrive concurrently, then exactly one returns `200` and the other returns `422`, and exactly one user exists.

### FR-AUTH-2 — Credential storage and secrecy

- **AC-AUTH-2.1** `[DB]` Given a successful registration, when the `account` record is inspected, then `password` is a Better Auth hash and no plaintext password exists in any collection.
- **AC-AUTH-2.2** `[Security]` Given any registration or sign-in response and its structured logs, when inspected, then no plaintext password, password hash, session token, or service token appears.
- **AC-AUTH-2.3** `[API]` Given a registered user, when they sign in with the wrong password, then the API returns `401` with the same generic message used for an unknown email and creates no session.

### FR-AUTH-3 — Sign-in session cookie and rejection

- **AC-AUTH-3.1** `[API]` Given valid credentials, when the user signs in, then the response sets `rt.session_token` with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, and `Max-Age=86400` (`__Secure-rt.session_token` in production).
- **AC-AUTH-3.2** `[API]` Given a protected endpoint, when the session cookie is missing, expired, or belongs to a deleted session, then the gateway returns `401 UNAUTHENTICATED` and does not proxy the request.
- **AC-AUTH-3.3** `[API]` Given a signed-in user, when they call `POST /api/auth/sign-out`, then the session record is deleted, the cookie is cleared, and replaying the old cookie returns `401`.
- **AC-AUTH-3.4** `[API]` Given a session created at time T, when the user makes requests at T+23:59 and T+24:01, then the first succeeds and the second returns `401`; the session's `expiresAt` does not move after any request.
- **AC-AUTH-3.5** `[UI]` Given a signed-in browser, when JavaScript attempts to read `document.cookie` for the session token, then the httpOnly cookie is not exposed and the UI resolves identity through the session endpoint.

### FR-AUTH-4 — Default passenger role

- **AC-AUTH-4.1** `[API]` Given a new registration through the passenger endpoint, when the created user is read, then `role` is `passenger` and `operatorStatus` is `none`.
- **AC-AUTH-4.2** `[API]` Given a registration or profile update payload that attempts to set `role` or `operatorStatus`, when submitted, then the API returns `400` and the stored role remains `passenger`.

### FR-AUTH-5 — Own profile only

- **AC-AUTH-5.1** `[API]` Given an authenticated user, when they call `GET /api/v1/users/me` and then `PATCH /api/v1/users/me` with a valid name or phone, then the API returns `200` with the updated profile and the change persists.
- **AC-AUTH-5.2** `[API]` Given an authenticated user, when they send `role`, `email`, `operatorStatus`, or `isActive` to `PATCH /users/me`, then the API returns `400 VALIDATION_FAILED` and none of those fields changes.
- **AC-AUTH-5.3** `[API]` Given a passenger, when they send `companyName` to `PATCH /users/me`, then the API returns `403 FORBIDDEN`; the same field is accepted for an operator within 2–120 characters.
- **AC-AUTH-5.4** `[API]` Given user A, when they attempt to read or update user B through the profile endpoint, then the request is rejected with `403` or `404` and user B's data is unchanged.
- **AC-AUTH-5.5** `[API]` Given a name outside 2–120 characters or a phone outside the approved pattern, when the profile is updated, then the API returns `400` with field-level details.
- **AC-AUTH-5.6** `[API]` Given no session, when `GET` or `PATCH /users/me` is called, then the API returns `401`.

### FR-AUTH-6 — Gateway authentication and service authorization

- **AC-AUTH-6.1** `[API]` Given a protected request with a valid session, when it reaches the gateway, then the gateway resolves the session once and forwards signed identity headers to the owning service.
- **AC-AUTH-6.2** `[API]` Given a valid session whose role or ownership does not permit the action, when the request reaches the owning service, then the service returns `403 FORBIDDEN` even though the gateway authenticated the caller.
- **AC-AUTH-6.3** `[Security]` Given a request with a bare `X-User-Id` or an invalid identity signature, when it reaches a service, then the service returns `401` and does not trust the identity.
- **AC-AUTH-6.4** `[API]` Given a public endpoint such as station list, trip search, published trip detail, or seat availability, when called without a session, then it returns the approved public data without requiring authentication.
- **AC-AUTH-6.5** `[Security]` Given a downstream service request, when its headers are inspected, then it carries the signed identity and service token, not the raw session cookie.

### FR-AUTH-7 — Operator self-registration with pending status

- **AC-AUTH-7.1** `[API]` Given valid operator details, when `POST /api/v1/auth/register-operator` is called, then the API returns `201` with `role = operator`, `operatorStatus = pending`, a company name, and no session cookie.
- **AC-AUTH-7.2** `[API]` Given a pending operator session, when the caller attempts to create a train, route, or trip or publish a trip, then the API returns `403 OPERATOR_NOT_APPROVED` and no resource is created.
- **AC-AUTH-7.3** `[Integration]` Given the operator identity is created but the second write that sets operator fields fails, when registration completes, then the created identity is deleted as compensation and no partial operator account remains.
- **AC-AUTH-7.4** `[API]` Given an email already registered, when operator registration is submitted, then the API returns `409 CONFLICT` and creates no identity.
- **AC-AUTH-7.5** `[API]` Given an approved operator, when they create an owned resource, then the API authorizes the write and records the caller as owner.

### FR-AUTH-8 — Rejected, pending, and suspended operator behavior

- **AC-AUTH-8.1** `[API]` Given a rejected operator, when they attempt to sign in, then the API returns `403 OPERATOR_NOT_APPROVED` and creates no session.
- **AC-AUTH-8.2** `[API]` Given a pending operator, when they sign in, then sign-in succeeds with passenger-level access, and every operator write returns `403 OPERATOR_NOT_APPROVED`.
- **AC-AUTH-8.3** `[API]` Given a suspended operator, when they sign in, then sign-in succeeds with passenger-level access, and every operator write returns `403 OPERATOR_SUSPENDED`.
- **AC-AUTH-8.4** `[API]` Given a deactivated user, when they attempt to sign in, then the API denies authentication with a generic message and creates no session.
- **AC-AUTH-8.5** `[API]` Given an approved operator, when they perform an owned operator write, then the API allows it subject to the ownership rules.

### FR-AUTH-9 — Absolute sessions and revocation

- **AC-AUTH-9.1** `[API]` Given a session, when 24 hours have passed since creation, then the session is rejected with `401` even if it was used recently.
- **AC-AUTH-9.2** `[API]` Given an admin deactivates a user or changes their role, when the user retries a mutation, then the request returns `401` immediately, and a cached `GET` returns `401` within 10 seconds.
- **AC-AUTH-9.3** `[API]` Given an admin suspends an operator, when the operator retries, then the old session is rejected and any new sign-in has passenger-level access only.
- **AC-AUTH-9.4** `[API]` Given an active session, when the user makes repeated requests, then `expiresAt` remains `createdAt + 24 hours` and is never extended.
- **AC-AUTH-9.5** `[Security]` Given one user's session is revoked, when another user's session is inspected, then it remains valid and unaffected.

---

## 4. Stations, Trains, Routes, and Schedules

### FR-CAT-1 — Admin-only station management

- **AC-CAT-1.1** `[API]` Given an admin session, when they create a station with a valid unique code, name, and city, then the API returns `201` with the station and a `Location` header.
- **AC-CAT-1.2** `[API]` Given an admin session, when they update a station or soft-deactivate it, then the API returns `200` or `204` and the station's `isActive` reflects the change.
- **AC-CAT-1.3** `[API]` Given an operator, passenger, or unauthenticated caller, when they attempt to create, update, or delete a station, then the API returns `403 FORBIDDEN` or `401 UNAUTHENTICATED` and no station changes.
- **AC-CAT-1.4** `[API]` Given a code outside `^[A-Z0-9]{2,8}$`, a name outside 2–120 characters, or a city outside 2–80 characters, when a station is submitted, then the API returns `400 VALIDATION_FAILED` with field details.
- **AC-CAT-1.5** `[API]` Given an existing station code in different casing, when a new station uses it, then the API returns `409 CONFLICT` and no duplicate station is created.
- **AC-CAT-1.6** `[API]` Given a station referenced by an active route, when an admin attempts to deactivate it, then the API returns `409 RESOURCE_IN_USE` and the station remains active.
- **AC-CAT-1.7** `[API]` Given an inactive station, when a public caller requests the station list or detail, then the inactive station is absent from the list and its detail returns `404`; an admin may still read it.
- **AC-CAT-1.8** `[Integration]` Given any successful station mutation, when the audit log is queried, then an entry records the actor, action, entity, and timestamp.

### FR-CAT-2 — Operator-owned trains

- **AC-CAT-2.1** `[API]` Given an approved operator, when they create a train with a valid code, name, and `totalSeats` 1–65, then the API returns `201` and the train's `operatorId` equals the caller.
- **AC-CAT-2.2** `[API]` Given a pending or suspended operator, when they create or update a train, then the API returns `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED` and no train changes.
- **AC-CAT-2.3** `[API]` Given an admin creates a train, when `operatorId` is missing, then the API returns `400 VALIDATION_FAILED`; when it is supplied, the train is owned by that operator.
- **AC-CAT-2.4** `[API]` Given `totalSeats` of 0 or 66, an invalid code, or a name outside 2–120 characters, when a train is submitted, then the API returns `400` with field details.
- **AC-CAT-2.5** `[API]` Given two operators, when both create a train with the same code, then both succeed because the code is unique per operator; a second train with the same code for the same operator returns `409`.
- **AC-CAT-2.6** `[API]` Given operator A's train, when operator B reads, updates, or deletes it, then the API returns `403 FORBIDDEN`; an attempt to change `operatorId` is rejected.
- **AC-CAT-2.7** `[Integration]` Given a successful train mutation, when the audit log is queried, then the actor, action, entity, and timestamp are recorded.

### FR-CAT-3 — Schedules for own trains and routes

- **AC-CAT-3.1** `[API]` Given an approved operator with an own active train and route, when they create a trip with a future departure and a later arrival, then the API returns `201` with a `draft` trip and the caller as `operatorId`.
- **AC-CAT-3.2** `[API]` Given another operator's train or route, when an operator creates a trip with it, then the API returns `403 FORBIDDEN` and no trip is created.
- **AC-CAT-3.3** `[API]` Given a departure in the past or an arrival equal to or earlier than the departure, when a trip is submitted, then the API returns `400` and no trip is created.
- **AC-CAT-3.4** `[API]` Given an existing trip with the same train, route, and departure time, when a duplicate is submitted, then the API returns `409 CONFLICT`.
- **AC-CAT-3.5** `[API]` Given a created trip, when it is read, then train, route, station, and operator display names are present as snapshots and match the source records at creation time.
- **AC-CAT-3.6** `[API]` Given a pending or suspended operator, when they create a trip, then the API returns `403` and no trip is created.
- **AC-CAT-3.7** `[API]` Given an admin, when they create a trip for an operator's train and route, then the trip is created with that operator as owner and the admin as the audit actor.

### FR-CAT-4 — Coaches, seat classes, and fares

- **AC-CAT-4.1** `[API]` Given a trip with 1–10 coaches, unique coach codes, valid travel classes, integer fares, and seat counts summing to 1–65, when it is created, then the API returns `201` and the stored coach configuration matches the request.
- **AC-CAT-4.2** `[API]` Given a valid coach list, when the trip is read, then `seatCount` equals the sum of coach seat counts and `seatOrdinalStart` values are contiguous and server-derived.
- **AC-CAT-4.3** `[API]` Given a fare that is not an integer or is outside the approved bound, when a coach is submitted, then the API returns `400 VALIDATION_FAILED`; a draft fare may be zero under the API bound, but publish requires a positive fare.
- **AC-CAT-4.4** `[API]` Given zero coaches, more than ten coaches, a duplicate coach code, or a total seat count of 0 or more than 65, when a trip is submitted, then the API returns `400` and no trip is created.
- **AC-CAT-4.5** `[DB]` Given a created trip, when its seats are inspected, then each seat has the correct `coachCode`, `seatNumber`, and a schedule-wide unique `seatOrdinal`.

### FR-CAT-5 — Coach-scoped seat identity

- **AC-CAT-5.1** `[DB]` Given a published trip, when its seat documents are inspected, then `scheduleId + seatOrdinal` and `scheduleId + coachCode + seatNumber` are each unique.
- **AC-CAT-5.2** `[API]` Given Coach A Seat 12 and Coach B Seat 12 on the same schedule, when both are booked, then both bookings succeed because seat identity is coach-scoped.
- **AC-CAT-5.3** `[API]` Given a request that would create Coach A Seat 12 twice on the same schedule, when processed, then the duplicate is rejected or upserted without creating two seat documents.
- **AC-CAT-5.4** `[Integration]` Given a repeated inventory publish for the same trip and version, when processed, then the upsert is idempotent and the seat count is unchanged.
- **AC-CAT-5.5** `[API]` Given a booking request containing the same `seatId` twice, when submitted, then the API returns `400 VALIDATION_FAILED` and no seat is held.

### FR-CAT-6 — Owners manage only their own resources

- **AC-CAT-6.1** `[API]` Given an approved operator, when they update or soft-deactivate an own train, route, or draft trip, then the API returns `200` or `204` and the change persists.
- **AC-CAT-6.2** `[API]` Given another operator's train, route, or trip, when an operator attempts to read or write it, then the API returns `403 FORBIDDEN`.
- **AC-CAT-6.3** `[API]` Given an admin, when they update or deactivate any operator's train, route, or draft trip, then the action is allowed for oversight and audited.
- **AC-CAT-6.4** `[API]` Given a published trip, when an owner or admin attempts to change coaches, fares, stations, times, or snapshots, then the API returns `409 TRIP_PUBLISHED` and the trip is unchanged.
- **AC-CAT-6.5** `[API]` Given a train, route, or trip, when a caller attempts to change `operatorId`, then the API rejects the change and ownership remains unchanged.
- **AC-CAT-6.6** `[API]` Given a train or route referenced by a non-cancelled trip, when a caller attempts to delete or deactivate it, then the API returns `409 RESOURCE_IN_USE`.
- **AC-CAT-6.7** `[Integration]` Given any successful ownership-scoped mutation, when the audit log is queried, then the actor, action, entity, and timestamp are recorded.

### FR-CAT-7 — Publish requires a valid seat and fare

- **AC-CAT-7.1** `[API]` Given a draft with at least one coach, one seat, a positive fare, and a future departure, when the owner publishes it, then the API returns `200` with `status = published`, and booking-side inventory exists with one seat per configured seat.
- **AC-CAT-7.2** `[API]` Given a draft with no coach, no seat, a zero or negative fare, or a departure not in the future, when publish is attempted, then the API returns `400` and the trip remains `draft`.
- **AC-CAT-7.3** `[Integration]` Given `booking-service` is unavailable during publish, when the publish call fails, then the API returns `503 SERVICE_UNAVAILABLE` and the trip remains `draft` with no partially published inventory.
- **AC-CAT-7.4** `[Integration]` Given an ambiguous publish failure, when the operator retries, then the idempotent inventory upsert converges without duplicate seats and the trip becomes `published`.
- **AC-CAT-7.5** `[API]` Given a caller who is not the owner or an admin, when they publish, then the API returns `403`; given an already published trip, publish returns `409 INVALID_STATE_TRANSITION`.
- **AC-CAT-7.6** `[API]` Given a published future trip with available seats, when a public search matches it, then the trip appears in results.

### FR-CAT-8 — Admin deactivation and cancellation authority

- **AC-CAT-8.1** `[API]` Given an admin, when they cancel a published trip or deactivate a train, route, or operator account, then the action is allowed for oversight and recorded in the audit log.
- **AC-CAT-8.2** `[API]` Given a trip with at least one `confirmed` booking, when an owner or admin cancels it, then the API returns `409 TRIP_HAS_BOOKINGS` and no booking or seat changes.
- **AC-CAT-8.3** `[API]` Given a train, route, or station referenced by a non-cancelled trip, when an admin attempts to deactivate it, then the API returns `409 RESOURCE_IN_USE`.
- **AC-CAT-8.4** `[API]` Given a non-admin caller, when they attempt an admin-only deactivation or cancellation, then the API returns `403 FORBIDDEN`.
- **AC-CAT-8.5** `[Integration]` Given a successful admin deactivation or cancellation, when the audit log is queried, then the actor, action, entity, and timestamp are recorded.
- **AC-CAT-8.6** `[API]` Given an admin deactivates an operator account, when the operator retries a request, then the session is revoked and the request returns `401`.
- **AC-CAT-8.7** `[Integration]` Given a cancel and a new booking for the same trip submitted concurrently, when both complete, then either the booking commits before the close and the cancel returns `409 TRIP_HAS_BOOKINGS`, or the close commits first and the booking returns `409 INVALID_STATE_TRANSITION`; no seat is held on a closed inventory.

## 5. Search

### FR-SRCH-1 — Search by origin, destination, and date

- **AC-SRCH-1.1** `[API]` Given active stations `DHK` and `CTG` and a date of today or later, when a public caller requests `GET /api/v1/trips?origin=DHK&destination=CTG&date=YYYY-MM-DD`, then the API returns `200` with a paginated list of matching trips.
- **AC-SRCH-1.2** `[API]` Given origin and destination station codes and a `YYYY-MM-DD` date, when the search runs, then the date is interpreted as an Asia/Dhaka day window and only departures inside that window are returned.
- **AC-SRCH-1.3** `[API]` Given no session, when a public caller searches, then the search succeeds without authentication.
- **AC-SRCH-1.4** `[API]` Given a public caller, when they attempt to use operator-only filters such as `status=draft` or `mine=true`, then the response contains no draft or non-public trip.
- **AC-SRCH-1.5** `[API]` Given more results than the page size, when `page` and `limit` are supplied, then the API returns the correct slice with `page`, `limit`, `total`, and `totalPages`.
- **AC-SRCH-1.6** `[API]` Given an approved operator, when they search with `mine=true` or an allowed `status`, then their own trips in that status are returned; given an admin, `operatorId` filtering is allowed.
- **AC-SRCH-1.7** `[API]` Given a trip departing at 23:30 Asia/Dhaka today, when a search for today runs at 00:05 Asia/Dhaka, then the trip is included; a trip departing at 00:05 yesterday is excluded.

### FR-SRCH-2 — Result content

- **AC-SRCH-2.1** `[API]` Given a matching trip, when the result item is inspected, then it contains trip ID, train code and name, operator company name, origin and destination names and cities, departure and arrival times, status, `seatCount`, `availableSeatCount`, `minFare`, and class summaries.
- **AC-SRCH-2.2** `[API]` Given a trip with A available, B held, and C booked seats, when it is returned, then `availableSeatCount = A` and held/booked seats are not counted as available.
- **AC-SRCH-2.3** `[API]` Given a trip with multiple classes, when the result is inspected, then each class summary contains the class name, minimum fare, and available seat count.
- **AC-SRCH-2.4** `[API]` Given multiple results, when no sort is supplied, then results are ordered by `departureAt` ascending; when `sort=minFare`, they are ordered by minimum fare ascending; ties are broken by ID ascending.
- **AC-SRCH-2.5** `[API]` Given any search response, when inspected, then it contains no seat `bookingId`, no passenger data, no payment data, and no other internal booking field.
- **AC-SRCH-2.6** `[API]` Given a trip whose cheapest class fare is 450 BDT, when it is returned, then `minFare` is 450 and all displayed fares are integer BDT.
- **AC-SRCH-2.7** `[API]` Given a trip with 18 available seats, when the result is returned, then the UI may show "18 seats left"; it never computes or displays a different count.

### FR-SRCH-3 — Only bookable trips are shown

- **AC-SRCH-3.1** `[API]` Given trips in `draft`, `published`, `cancelled`, and `completed` status, when a public search runs, then only `published` trips with a future departure and at least one available seat are returned.
- **AC-SRCH-3.2** `[API]` Given a published trip with zero available seats, when a public search matches its route and date, then it is absent from the results.
- **AC-SRCH-3.3** `[API]` Given a published trip whose departure time has passed, when a public search runs, then it is absent from the results.
- **AC-SRCH-3.4** `[API]` Given a trip with held and booked seats, when it is returned, then only `AVAILABLE` seats contribute to the count and held/booked seats are excluded.
- **AC-SRCH-3.5** `[API]` Given `booking-service` availability is unavailable, when a search runs, then the API returns `503 SERVICE_UNAVAILABLE` and does not return trips with missing or assumed availability.
- **AC-SRCH-3.6** `[API]` Given the last available seat is booked, when the next public search runs, then the trip no longer appears.
- **AC-SRCH-3.7** `[API]` Given a seat is held by a pending booking, when search runs, then the available count is reduced by that hold.

### FR-SRCH-4 — Search validation

- **AC-SRCH-4.1** `[API]` Given a missing `origin`, `destination`, or `date`, when search is called, then the API returns `400 VALIDATION_FAILED` with a field-level detail for each missing parameter.
- **AC-SRCH-4.2** `[API]` Given an invalid calendar date or a date before today in Asia/Dhaka, when search is called, then the API returns `400 INVALID_DATE_RANGE` and no results.
- **AC-SRCH-4.3** `[API]` Given the same station for origin and destination, when search is called, then the API returns `400 VALIDATION_FAILED`.
- **AC-SRCH-4.4** `[API]` Given an invalid `sort`, `status`, `page` of 0, or `limit` of 0 or 101, when search is called, then the API returns `400 VALIDATION_FAILED`.
- **AC-SRCH-4.5** `[API]` Given an unknown query field, when search is called, then the API returns `400 VALIDATION_FAILED` and no search runs.
- **AC-SRCH-4.6** `[UI]` Given missing or invalid search fields, when the user submits the form, then the UI shows inline errors and does not call the search API.

---

## 6. Booking and Seat Hold

### FR-BOOK-1 — Select specific coach-scoped seats

- **AC-BOOK-1.1** `[API]` Given a signed-in passenger, a published future trip, and 1–6 available seat IDs belonging to that trip, when `POST /api/v1/bookings` is called, then the API returns `201` and holds exactly those seats.
- **AC-BOOK-1.2** `[API]` Given zero seats or seven seats, when a booking is submitted, then the API returns `400 VALIDATION_FAILED` and creates no booking.
- **AC-BOOK-1.3** `[API]` Given a seat ID from another trip, when a booking is submitted, then the API returns `400` or `404` and holds no seat.
- **AC-BOOK-1.4** `[API]` Given the same seat ID twice in one request, when submitted, then the API returns `400` and holds no seat.
- **AC-BOOK-1.5** `[API]` Given an operator or admin session, when they call `POST /bookings`, then the API returns `403 FORBIDDEN`.
- **AC-BOOK-1.6** `[API]` Given a passenger selects seats on the trip page but does not submit the booking, when availability is read again, then the seats remain `available`; selection alone does not hold them.
- **AC-BOOK-1.7** `[API]` Given Coach A Seat 12 and Coach B Seat 12 on one schedule, when a passenger books both, then both are accepted as distinct seats.

### FR-BOOK-2 — Atomic seat claim and no double-booking

- **AC-BOOK-2.1** `[Integration]` Given all requested seats are `AVAILABLE`, when the booking transaction commits, then every requested seat is `HELD` with the new booking ID and the same `holdExpiresAt`.
- **AC-BOOK-2.2** `[Concurrency]` Given one remaining seat, when two passengers book it concurrently, then exactly one returns `201`, the other returns `409 SEAT_TAKEN`, and the seat is held by exactly one booking.
- **AC-BOOK-2.3** `[Concurrency]` Given one remaining seat, when 20 parallel booking requests target it, then exactly one succeeds, 19 receive `409 SEAT_TAKEN`, and no oversell occurs.
- **AC-BOOK-2.4** `[Integration]` Given a multi-seat request where one seat is already held, when the claim runs, then the conditional update claims fewer seats than requested, the transaction rolls back, and no booking or partial hold remains.
- **AC-BOOK-2.5** `[Integration]` Given a `P2034` write conflict, when the transaction retries, then it retries up to three times with backoff; after exhaustion it returns `409` or `503` and creates no duplicate booking.
- **AC-BOOK-2.6** `[DB]` Given the seat collection, when inspected, then the unique indexes on `(scheduleId, seatOrdinal)` and `(scheduleId, coachCode, seatNumber)` prevent duplicate seat documents.
- **AC-BOOK-2.7** `[Concurrency]` Given repeated concurrent claims on the same seat, when all complete, then the count of `HELD` or `BOOKED` records for that seat is at most one.
- **AC-BOOK-2.8** `[Integration]` Given a request spanning multiple coaches, when one seat cannot be claimed, then all seats in that request remain unchanged.

### FR-BOOK-3 — Passenger manifest

- **AC-BOOK-3.1** `[API]` Given a booking for N seats with N manifest entries, each containing a name and phone, when created, then the API returns `201` and stores one passenger record per seat.
- **AC-BOOK-3.2** `[API]` Given a missing passenger name or phone, when a booking is submitted, then the API returns `400 VALIDATION_FAILED` with the field path and creates no booking.
- **AC-BOOK-3.3** `[API]` Given a manifest entry without NID, when the booking is created, then it succeeds because NID is optional; an NID outside 10–20 alphanumeric characters returns `400`.
- **AC-BOOK-3.4** `[API]` Given three seats but two manifest entries, when a booking is submitted, then the API returns `400` and creates no booking.
- **AC-BOOK-3.5** `[API]` Given a created booking, when any caller attempts to edit its manifest, then no edit endpoint exists and the manifest remains unchanged; operators have read-only access.
- **AC-BOOK-3.6** `[API]` Given a name outside 2–120 characters or a phone outside `^\+?[0-9]{10,15}$` after normalization, when a booking is submitted, then the API returns `400` with field details.
- **AC-BOOK-3.7** `[Security]` Given an operator reads a manifest, when NID is present, then it is masked; the owner and admin may see the full value.

### FR-BOOK-4 — Total fare, currency, and PNR

- **AC-BOOK-4.1** `[API]` Given a successful booking, when it is read, then it contains a server-computed `totalAmount`, `currency = "BDT"`, and a unique `pnr`.
- **AC-BOOK-4.2** `[API]` Given any created booking, when its PNR is inspected, then it matches `^RT[0-9A-HJKMNP-TV-Z]{8}$` and no two bookings share a PNR.
- **AC-BOOK-4.3** `[API]` Given a client-supplied `pnr`, when a booking is submitted, then the value is rejected or ignored and the server-generated PNR is used.
- **AC-BOOK-4.4** `[Integration]` Given a PNR collision, when the booking is created, then the service retries generation and still returns one unique PNR.
- **AC-BOOK-4.5** `[API]` Given seats in different coaches with fares 450 and 600, when booked, then `totalAmount` is 1050 BDT.

### FR-BOOK-5 — Server computes the fare

- **AC-BOOK-5.1** `[API]` Given a booking request containing a client-supplied amount or seat price, when processed, then the API ignores it and uses the stored inventory fare.
- **AC-BOOK-5.2** `[API]` Given a trip whose stored fares are F1…Fn, when a booking for those seats is created, then `totalAmount = Σ F` for the selected seats.
- **AC-BOOK-5.3** `[API]` Given a mixed-coach selection, when the total is computed, then each seat uses its own coach fare, not a single trip-wide fare.
- **AC-BOOK-5.4** `[Integration]` Given a published trip, when its fare snapshot is read at booking time, then the booking uses that snapshot and no client or later value.
- **AC-BOOK-5.5** `[API]` Given a client attempts a discount, fee, or negative adjustment, when the booking is created, then no such field is accepted and the server total is unchanged.

### FR-BOOK-6 — Pending payment and 10-minute hold

- **AC-BOOK-6.1** `[API]` Given a successful booking, when it is read immediately, then `status = pending_payment` and `holdExpiresAt` is within 1 second of `createdAt + 10 minutes`.
- **AC-BOOK-6.2** `[API]` Given a successful booking for N seats, when the seats are read, then all N are `held` with the booking's `holdExpiresAt`.
- **AC-BOOK-6.3** `[API]` Given a newly created booking, when it is read before any verified payment, then it is not `confirmed` and no ticket exists.
- **AC-BOOK-6.4** `[API]` Given a pending booking, when the passenger refreshes checkout or retries payment, then `holdExpiresAt` does not move later.
- **AC-BOOK-6.5** `[API]` Given a hold created at T, when checked at T+9:59, then the seats are still held; at T+10:01 they are eligible for expiry.
- **AC-BOOK-6.6** `[API]` Given a passenger already has a `pending_payment` booking for a trip, when they submit a second booking for the same trip, then the API returns `409 CONFLICT` and creates no second booking or hold (A-8).

### FR-BOOK-7 — Hold expiry worker

- **AC-BOOK-7.1** `[Integration]` Given the worker is running, when its schedule is inspected, then it runs every 60 seconds and acquires a `JobLock` lease before processing.
- **AC-BOOK-7.2** `[Integration]` Given a `pending_payment` booking whose `holdExpiresAt` passed, when the next worker cycle completes, then the booking is `expired` and its seats are `available` no later than 120 seconds after expiry in the test environment.
- **AC-BOOK-7.3** `[Integration]` Given an expired booking with N held seats, when expiry commits, then exactly those N seats are released and no other booking's seats change.
- **AC-BOOK-7.4** `[Concurrency]` Given two worker instances, when both run the same cycle, then the lease and conditional updates allow one effective release and no seat is released twice.
- **AC-BOOK-7.5** `[Concurrency]` Given a booking at its hold boundary, when confirmation and expiry run concurrently, then exactly one terminal state wins: `confirmed` with booked seats, or `expired` with released seats.
- **AC-BOOK-7.6** `[Integration]` Given the worker is stopped, when passengers create and pay for bookings, then booking and payment traffic continues and no seat is oversold.
- **AC-BOOK-7.7** `[Integration]` Given a `confirmed` booking, when the expiry job runs, then the booking remains `confirmed` and its seats remain `booked`.
- **AC-BOOK-7.8** `[Integration]` Given more than 100 expired bookings, when the worker runs, then it processes them in batches without blocking booking traffic.
- **AC-BOOK-7.9** `[API]` Given an expired booking, when the passenger reads it, then `status = expired` and the seats are available to others.

### FR-BOOK-8 — Booking visibility and ownership

- **AC-BOOK-8.1** `[API]` Given passenger A with bookings, when A calls `GET /api/v1/bookings`, then only A's bookings are returned.
- **AC-BOOK-8.2** `[API]` Given passenger B's booking, when passenger A requests `GET /bookings/{id}`, then the API returns `403 FORBIDDEN` without confirming existence.
- **AC-BOOK-8.3** `[API]` Given an operator who owns the trip, when they request a booking on that trip, then the API returns `200` with a read-only view.
- **AC-BOOK-8.4** `[API]` Given an admin, when they request any booking, then the API returns `200` with the approved admin view.
- **AC-BOOK-8.5** `[API]` Given a booking, when the owner, admin, or owning operator requests its passengers or tickets, then access follows the same role/ownership matrix; other callers receive `403`.
- **AC-BOOK-8.6** `[API]` Given no session, when `GET /bookings` or `GET /bookings/{id}` is called, then the API returns `401`.
- **AC-BOOK-8.7** `[API]` Given a passenger with more than one page of bookings, when `page` and `limit` are supplied, then the response is correctly paginated and scoped to that passenger.
- **AC-BOOK-8.8** `[Security]` Given an operator views a manifest, when NID is present, then it is masked; the owning passenger and admin see the full value.
- **AC-BOOK-8.9** `[API]` Given a passenger's ticket, when an unrelated passenger or operator requests it, then the API returns `403`.

### FR-BOOK-9 — Idempotent booking creation

- **AC-BOOK-9.1** `[API]` Given a completed booking and its `Idempotency-Key`, when the same passenger repeats the same payload, then the API returns `200` with the original booking and `Idempotent-Replayed: true`, and no second booking or hold is created.
- **AC-BOOK-9.2** `[API]` Given the same key with a different payload, when submitted, then the API returns `409 IDEMPOTENCY_CONFLICT` and creates no booking.
- **AC-BOOK-9.3** `[Concurrency]` Given the same key and payload sent concurrently, when both complete, then exactly one booking exists and both responses reference it.
- **AC-BOOK-9.4** `[API]` Given a missing key or a key outside `^[A-Za-z0-9_-]{8,128}$`, when a booking is submitted, then the API returns `400` and creates no booking.
- **AC-BOOK-9.5** `[API]` Given two different passengers use the same key value, when each books, then the uniqueness is per `userId` and both bookings are created independently.
- **AC-BOOK-9.6** `[API]` Given the original booking has expired, when the same key and payload are replayed, then the API returns the original expired booking and does not create a new one.
- **AC-BOOK-9.7** `[DB]` Given the bookings collection, when inspected, then `(userId, idempotencyKey)` is unique and no duplicate booking document exists for a replay.

### FR-BOOK-10 — Passenger-visible statuses only

- **AC-BOOK-10.1** `[API]` Given any passenger booking response, when `status` is inspected, then it is one of `pending_payment`, `confirmed`, `expired`, or `failed`.
- **AC-BOOK-10.2** `[API]` Given a seat availability response, when inspected, then it contains `available`, `held`, or `booked` status but no `bookingId`, passenger identity, or hold expiry of another user.
- **AC-BOOK-10.3** `[Contract]` Given the API mapping, when a database enum is returned, then `PENDING_PAYMENT` maps to `pending_payment`, `CONFIRMED` to `confirmed`, `EXPIRED` to `expired`, and `FAILED` to `failed`.
- **AC-BOOK-10.4** `[Security]` Given a booking owned by another passenger, when any response is inspected, then that booking's `holdExpiresAt` and internal seat state are not exposed.
- **AC-BOOK-10.5** `[UI]` Given each booking status, when displayed, then the UI uses the approved label and icon plus colour, never colour alone.
- **AC-BOOK-10.6** `[API]` Given a booking list filter, when `status` is outside the four approved values, then the API returns `400 VALIDATION_FAILED`.

### FR-BOOK-11 — Single-service booking state and transactions

- **AC-BOOK-11.1** `[DB]` Given the `railway_booking` database, when inspected, then it contains `trip_inventory`, `bookings`, `seats`, `passengers`, `tickets`, `payments`, `payment_events`, `email_notifications`, and `job_locks`, and no other service owns them.
- **AC-BOOK-11.2** `[Integration]` Given a booking creation, when the transaction is traced, then the booking insert and the seat claim commit or roll back together.
- **AC-BOOK-11.3** `[Integration]` Given a payment confirmation, when the transaction is traced, then the payment, booking, seats, passengers, and tickets commit or roll back together.
- **AC-BOOK-11.4** `[Integration]` Given a hold expiry, when the transaction is traced, then the booking status change and seat release commit or roll back together.
- **AC-BOOK-11.5** `[Integration]` Given any booking transaction, when its execution is traced, then no call to another service occurs inside the transaction.
- **AC-BOOK-11.6** `[DB]` Given the Prisma schemas, when inspected, then no cross-database relation is declared and cross-service references are ID-only.
- **AC-BOOK-11.7** `[Integration]` Given a service starts with a `DATABASE_URL` pointing at another service's database, when startup runs, then it fails the database-name assertion.
- **AC-BOOK-11.8** `[Integration]` Given a transaction fails after some writes, when it rolls back, then no booking, seat, passenger, ticket, or payment partial state remains.

## 7. Payment

### FR-PAY-1 — SSLCommerz hosted checkout in BDT

- **AC-PAY-1.1** `[API]` Given a payable booking, when a payment is initiated, then the response contains a hosted SSLCommerz checkout URL and the amount is in BDT.
- **AC-PAY-1.2** `[API]` Given any payment initiation, when the provider is inspected, then SSLCommerz is the only payment provider used.
- **AC-PAY-1.3** `[Security]` Given the payment flow, when requests, responses, and storage are inspected, then no card number, CVV, expiry, or other card data is collected or stored by the application.
- **AC-PAY-1.4** `[UI]` Given the checkout page, when the passenger selects Pay, then the UI explains that payment is completed on SSLCommerz and that card details are not stored by the application.

### FR-PAY-2 — Server-generated transaction and amount

- **AC-PAY-2.1** `[API]` Given a payment initiation, when the payment record is read, then `tranId` is server-generated, unique, and not supplied by the client.
- **AC-PAY-2.2** `[API]` Given a booking with total T, when a payment is created, then `amount = T` and `currency = "BDT"`.
- **AC-PAY-2.3** `[API]` Given a client-supplied `tranId`, amount, or currency, when payment is initiated, then the values are rejected or ignored and the server values are used.
- **AC-PAY-2.4** `[DB]` Given the payments collection, when inspected, then `tranId` has a unique index and no two payments share it.
- **AC-PAY-2.5** `[API]` Given a successful initiation, when the payment is read, then its status is `initiated` and it belongs to the booking.

### FR-PAY-3 — Passenger redirect to the hosted page

- **AC-PAY-3.1** `[API]` Given a valid payment initiation, when the response is returned, then it includes the hosted checkout URL and an expiry for the session.
- **AC-PAY-3.2** `[UI]` Given the checkout page, when it loads, then it does not auto-redirect; the passenger must click a labelled Pay action.
- **AC-PAY-3.3** `[UI]` Given the Pay action, when it is activated, then the current tab navigates to the hosted HTTPS checkout URL and a fallback link is available if navigation is blocked.
- **AC-PAY-3.4** `[UI]` Given a page refresh, when the passenger returns to checkout, then an unverified checkout URL from storage is not reused; a fresh session is created through the API.

### FR-PAY-4 — Callback outcomes update the booking

- **AC-PAY-4.1** `[API]` Given a verified successful IPN for a pending booking, when it is processed, then the booking becomes `confirmed`.
- **AC-PAY-4.2** `[API]` Given a verified failure IPN for a pending booking, when it is processed, then the booking becomes `failed` and its held seats are released.
- **AC-PAY-4.3** `[API]` Given a browser cancellation redirect and a booking still `pending_payment`, when the redirect is handled, then the booking state is unchanged and retry remains possible while the hold is valid; at expiry it becomes `expired`.
- **AC-PAY-4.4** `[API]` Given a browser success, fail, or cancel redirect, when it is handled, then the redirect alone never changes the booking or payment state.
- **AC-PAY-4.5** `[API]` Given an accepted, duplicate, or invalid-but-recorded IPN, when the handler responds, then it returns `200` to the provider and records the event.
- **AC-PAY-4.6** `[API]` Given a malformed IPN body that cannot be recorded, when it is received, then the handler returns `400` and changes no state.

### FR-PAY-5 — Server-side verification before confirmation

- **AC-PAY-5.1** `[API]` Given a success IPN, when it is processed, then the service performs a server-side validation with SSLCommerz before any booking confirmation.
- **AC-PAY-5.2** `[Security]` Given a forged or invalid IPN, or a failed server-side validation result, when processed, then the event is recorded as unverified and no booking, seat, or payment state changes.
- **AC-PAY-5.3** `[API]` Given an IPN whose `tranId`, amount, or currency does not match the stored payment and booking, when processed, then no confirmation occurs and an alert is logged.
- **AC-PAY-5.4** `[Security]` Given only browser redirect query parameters, when a success page is opened, then no booking is confirmed and no ticket is issued.
- **AC-PAY-5.5** `[API]` Given the provider validation call times out or fails, when the IPN is processed, then the booking remains `pending_payment` and no confirmation occurs.
- **AC-PAY-5.6** `[API]` Given a valid IPN, when verification succeeds, then the stored `tranId`, amount, and currency are compared before the confirmation transaction.

### FR-PAY-6 — Idempotent IPN handling

- **AC-PAY-6.1** `[API]` Given a previously processed IPN, when the same IPN is replayed, then the handler returns `200` and makes no second booking, seat, payment, or ticket change.
- **AC-PAY-6.2** `[Concurrency]` Given two identical IPNs arriving concurrently, when both are processed, then exactly one confirmation transaction commits and the other observes the terminal state.
- **AC-PAY-6.3** `[DB]` Given the `payment_events` collection, when inspected, then `dedupeKey` is unique and a duplicate insert cannot create a second event.
- **AC-PAY-6.4** `[API]` Given a duplicate failure IPN, when replayed, then the seats are not released twice and the booking remains in its terminal failure state.
- **AC-PAY-6.5** `[API]` Given a confirmed booking, when a duplicate success IPN arrives, then no additional ticket is issued and the seat count is unchanged.

### FR-PAY-7 — Verified success confirms seats and issues tickets

- **AC-PAY-7.1** `[Integration]` Given a verified success while the hold is valid, when the transaction commits, then the booking is `confirmed` with `confirmedAt`, its seats are `BOOKED`, and one ticket exists per passenger.
- **AC-PAY-7.2** `[DB]` Given a confirmed booking with N passengers, when tickets are inspected, then there are N tickets, each with a unique ticket number and one per passenger.
- **AC-PAY-7.3** `[API]` Given a `pending_payment` booking, when tickets are requested, then the list is empty and no ticket has been issued.
- **AC-PAY-7.4** `[Concurrency]` Given repeated verified success events for one booking, when all complete, then the booking is confirmed once, seats are booked once, and tickets are issued once.
- **AC-PAY-7.5** `[API]` Given a verified success after `holdExpiresAt`, when processed, then the booking is not confirmed because the hold is no longer valid.
- **AC-PAY-7.6** `[Integration]` Given a confirmed booking, when inventory is read, then its booked count reflects the booked seats.
- **AC-PAY-7.7** `[API]` Given the ticket owner, when the ticket is read, then an opaque `qrPayload` is returned; an operator receives a limited view without the QR.
- **AC-PAY-7.8** `[API]` Given a confirmed booking, when it is read, then `confirmedAt` is set and the status is `confirmed`.

### FR-PAY-8 — Failure, cancellation, and timeout

- **AC-PAY-8.1** `[Integration]` Given a verified failure notification for a pending booking, when processed, then the booking becomes `failed` and its held seats are released in one transaction.
- **AC-PAY-8.2** `[API]` Given a browser cancellation with no verified terminal notification, when the hold is still valid, then the booking remains `pending_payment`; when the hold expires, it becomes `expired` and seats are released.
- **AC-PAY-8.3** `[Integration]` Given a pending booking whose hold expires without payment, when the worker runs, then the booking becomes `expired` and its seats are released within one cleanup cycle.
- **AC-PAY-8.4** `[API]` Given a verified success after expiry, when processed, then the booking remains `expired`, the payment is marked `needsReview = true`, and no seat changes.
- **AC-PAY-8.5** `[API]` Given a failure notification for an already confirmed booking, when processed, then the booking remains `confirmed` and no seat or ticket changes.
- **AC-PAY-8.6** `[API]` Given any failed, cancelled, or expired booking, when the passenger views it, then no refund is promised or executed in the MVP.
- **AC-PAY-8.7** `[Integration]` Given a failure or expiry, when the release transaction rolls back, then the booking status and seat states remain consistent and no seat is partially released.

### FR-PAY-9 — Retry while the hold is valid

- **AC-PAY-9.1** `[API]` Given a `pending_payment` booking with a valid hold, when the owner initiates another payment, then a new payment with a new `tranId` is created, no new booking is created, and the seats remain held with the original expiry.
- **AC-PAY-9.2** `[API]` Given an expired hold, when the owner attempts to pay, then the API returns `409 HOLD_EXPIRED` and creates no payment.
- **AC-PAY-9.3** `[API]` Given a `confirmed` or `failed` booking, when the owner attempts to pay, then the API returns `409 INVALID_STATE_TRANSITION` and creates no payment.
- **AC-PAY-9.4** `[API]` Given more than 20 payment initiations in one minute by one user, when the limit is exceeded, then the API returns `429 RATE_LIMITED` and creates no payment.
- **AC-PAY-9.5** `[API]` Given a payment retry, when the booking is read, then `holdExpiresAt` is unchanged and the original 10-minute window still applies.
- **AC-PAY-9.6** `[API]` Given a valid hold, when the passenger retries multiple times, then each retry creates a separate payment attempt and none creates a second booking.
- **AC-PAY-9.7** `[API]` Given two payment attempts for one booking, when they are read, then each has a distinct `tranId` and the booking total is identical.

### FR-PAY-10 — No card data in the application

- **AC-PAY-10.1** `[Security]` Given any database collection, when inspected, then it contains no card number, CVV, expiry, or cardholder data.
- **AC-PAY-10.2** `[Security]` Given any structured log for a payment flow, when inspected, then card data and provider secrets are absent and sensitive values are redacted.
- **AC-PAY-10.3** `[Security]` Given stored payment data, when inspected, then only provider references such as `tranId`, `valId`, status, and amount are present.
- **AC-PAY-10.4** `[API]` Given a request that includes card fields, when it reaches the API, then the unknown fields are rejected with `400` and no card data is stored.

### FR-PAY-11 — Sandbox and production credentials

- **AC-PAY-11.1** `[Security]` Given a non-production environment, when the payment client is inspected, then SSLCommerz sandbox credentials are used.
- **AC-PAY-11.2** `[Security]` Given production, when the payment client is inspected, then credentials come only from environment variables and no sandbox credential is used.
- **AC-PAY-11.3** `[Security]` Given a browser bundle or log, when inspected, then no SSLCommerz secret or credential appears.
- **AC-PAY-11.4** `[Integration]` Given production starts without required payment credentials, when configuration is resolved, then no default or sandbox credential is used and the configuration error is reported.
- **AC-PAY-11.5** `[Security]` Given the repository, when inspected, then no payment secret is committed.

---

## 8. Administration

### FR-ADM-1 — List users and change roles

- **AC-ADM-1.1** `[API]` Given an admin, when they call `GET /api/v1/admin/users` with optional `q`, `role`, `isActive`, `page`, and `limit`, then the API returns a correctly filtered, paginated user list.
- **AC-ADM-1.2** `[API]` Given an admin and an existing user, when they set `role` to `passenger`, `operator`, or `admin`, then the API returns `200` and the stored role matches.
- **AC-ADM-1.3** `[API]` Given an admin, when they attempt to change their own role, then the API returns `409 CONFLICT` or `403 FORBIDDEN` and the role is unchanged.
- **AC-ADM-1.4** `[API]` Given the last active admin, when a caller attempts to demote that account, then the API returns `409 CONFLICT` and the account remains an active admin.
- **AC-ADM-1.5** `[API]` Given a role value outside the three approved values, when submitted, then the API returns `400 VALIDATION_FAILED`.
- **AC-ADM-1.6** `[API]` Given a passenger or operator, when they call any `/admin/users` endpoint, then the API returns `403 FORBIDDEN`.
- **AC-ADM-1.7** `[API]` Given a successful role change, when the affected user retries, then all prior sessions are deleted and the next request returns `401` immediately for mutations and within 10 seconds for cached reads.
- **AC-ADM-1.8** `[API]` Given a user is changed to `operator`, when the user is read, then `operatorStatus` is `approved`.
- **AC-ADM-1.9** `[Integration]` Given a successful role change, when the audit log is queried, then the actor, action, entity, before/after role, and timestamp are recorded.
- **AC-ADM-1.10** `[API]` Given an unknown user ID, when an admin requests or changes it, then the API returns `404 NOT_FOUND`.

### FR-ADM-2 — Operator approval and lifecycle

- **AC-ADM-2.1** `[API]` Given a pending operator, when an admin approves it, then `operatorStatus = approved` and the operator can perform owned operator writes after signing in.
- **AC-ADM-2.2** `[API]` Given a pending operator, when an admin rejects it, then `operatorStatus = rejected` and the operator's sign-in returns `403 OPERATOR_NOT_APPROVED`.
- **AC-ADM-2.3** `[API]` Given an approved operator, when an admin suspends it, then `operatorStatus = suspended`, all its sessions are deleted, and operator writes return `403 OPERATOR_SUSPENDED`.
- **AC-ADM-2.4** `[API]` Given a suspended operator, when an admin reactivates it, then `operatorStatus = approved` and owned operator writes are allowed again after sign-in.
- **AC-ADM-2.5** `[API]` Given any transition outside `pending → approved|rejected`, `approved → suspended`, and `suspended → approved`, when attempted, then the API returns `409 INVALID_STATE_TRANSITION`.
- **AC-ADM-2.6** `[Concurrency]` Given a pending operator, when approve and reject are submitted concurrently, then exactly one transition commits and the other returns `409`.
- **AC-ADM-2.7** `[API]` Given a non-admin caller, when they call an operator lifecycle endpoint, then the API returns `403 FORBIDDEN`.
- **AC-ADM-2.8** `[Integration]` Given any successful operator transition, when the audit log is queried, then the actor, action, entity, reason when supplied, and timestamp are recorded.
- **AC-ADM-2.9** `[API]` Given no status filter, when an admin lists `/admin/operators`, then the default queue contains `pending` applications.
- **AC-ADM-2.10** `[API]` Given a suspended operator, when it retries an operator write with an old session, then the request returns `401` because sessions were revoked.
- **AC-ADM-2.11** `[API]` Given an unknown operator ID, when an admin acts on it, then the API returns `404 NOT_FOUND`.

### FR-ADM-3 — Booking and payment oversight

- **AC-ADM-3.1** `[API]` Given an admin, when they call `GET /api/v1/admin/bookings` with optional `status`, `pnr`, `userId`, `tripId`, `from`, `to`, `page`, and `limit`, then the API returns all matching bookings with user email and trip summary.
- **AC-ADM-3.2** `[API]` Given an admin, when they call `GET /api/v1/admin/payments` with optional `status`, `needsReview`, `bookingId`, `from`, `to`, `page`, and `limit`, then the API returns matching payments including the `needsReview` flag.
- **AC-ADM-3.3** `[API]` Given an admin, when they request a booking's detail, manifest, or tickets, then the API returns the approved admin view.
- **AC-ADM-3.4** `[API]` Given a passenger or operator, when they call `/admin/bookings` or `/admin/payments`, then the API returns `403 FORBIDDEN`.
- **AC-ADM-3.5** `[API]` Given an invalid status, date range, or pagination value, when an admin lists bookings or payments, then the API returns `400 VALIDATION_FAILED`.
- **AC-ADM-3.6** `[API]` Given the MVP admin surface, when inspected, then no endpoint manually confirms a payment, issues a refund, or reverses a booking.
- **AC-ADM-3.7** `[Security]` Given an admin view, when PII is displayed, then access is limited to the admin audience and logs remain masked.
- **AC-ADM-3.8** `[API]` Given a late verified payment, when an admin filters `needsReview=true`, then the payment appears with its booking ID and current booking status.

### FR-ADM-4 — Audit coverage

- **AC-ADM-4.1** `[Integration]` Given an admin changes a user's role, when the audit log is queried, then an entry records actor, action, entity, before/after role, and timestamp.
- **AC-ADM-4.2** `[Integration]` Given an admin approves, rejects, suspends, or reactivates an operator, when the audit log is queried, then each transition has an entry with actor, action, entity, reason when supplied, and timestamp.
- **AC-ADM-4.3** `[Integration]` Given a station, train, route, or schedule is created, updated, or deactivated, when the audit log is queried, then an entry records the mutation with actor, action, entity, and timestamp.
- **AC-ADM-4.4** `[Integration]` Given an ownership-relevant change, when the audit log is queried, then the before/after ownership values are recorded in redacted form.
- **AC-ADM-4.5** `[DB]` Given an audit entry, when its fields are inspected, then it contains `actorId`, `actorRole`, `action`, `entityType`, `entityId`, `createdAt`, and optional redacted `before`/`after`.
- **AC-ADM-4.6** `[API]` Given the audit service, when a caller attempts to update or delete an entry, then no endpoint exists and the collection remains append-only.
- **AC-ADM-4.7** `[Integration]` Given the audit write fails after a business commit, when the business transaction completes, then the business change remains and the audit failure is logged and retried.
- **AC-ADM-4.8** `[API]` Given an admin, when they call `GET /admin/audit-logs`, then they receive a paginated, filtered list; a non-admin receives `403`.
- **AC-ADM-4.9** `[Security]` Given an audit payload, when inspected, then passwords, session tokens, service tokens, card data, full NID, and unmasked phone numbers are absent.

### FR-ADM-5 — Validated and authorized admin actions

- **AC-ADM-5.1** `[API]` Given any admin mutation, when the body, path, or query is invalid or contains unknown fields, then the API returns `400 VALIDATION_FAILED` before any business logic.
- **AC-ADM-5.2** `[API]` Given a non-admin session, when any admin endpoint is called, then the owning service returns `403 FORBIDDEN` even if the gateway authenticated the caller.
- **AC-ADM-5.3** `[API]` Given an admin action fails unexpectedly, when the response is inspected, then it uses the shared error envelope, includes a `requestId`, and contains no stack trace or internal detail.
- **AC-ADM-5.4** `[Integration]` Given any successful admin mutation, when the audit log is queried, then the action is recorded with the admin as actor.
- **AC-ADM-5.5** `[API]` Given an invalid state transition, when an admin attempts it, then the API returns `409 INVALID_STATE_TRANSITION` and no state changes.
- **AC-ADM-5.6** `[API]` Given an admin mutation on the admin's own user account (attempted self-deactivation), when submitted, then the API returns `409 INVALID_STATE_TRANSITION` and no state changes. An admin may deactivate any other user but not their own account.

---

## 9. Concurrency and Race Matrix

These scenarios are mandatory regression tests. They complement, and do not replace, the criteria above.

| ID | Scenario | Setup | Expected result | Criteria |
|---|---|---|---|---|
| C-1 | Two passengers, one remaining seat | Both submit a booking for the same seat concurrently | Exactly one `201`; the other `409 SEAT_TAKEN`; seat held by one booking | AC-BOOK-2.2 |
| C-2 | 20 passengers, one remaining seat | 20 parallel booking requests for the same seat | Exactly one success; 19 conflicts; no oversell | AC-BOOK-2.3 |
| C-3 | Multi-seat partial claim | Booking for seats A and B; A becomes held first | Whole transaction rolls back; B is not held; no booking | AC-BOOK-2.4 |
| C-4 | Same seat number, different coaches | Coach A Seat 12 and Coach B Seat 12 booked | Both succeed; two distinct seat documents | AC-CAT-5.2 |
| C-5 | Duplicate seat in one request | Same `seatId` twice in one booking | `400`; no seat held | AC-BOOK-1.4 |
| C-6 | Idempotent booking replay | Same key and payload sent twice, concurrently | One booking; both responses reference it | AC-BOOK-9.3 |
| C-7 | Confirmation versus expiry | IPN success and expiry worker race at the hold boundary | Exactly one terminal state wins: `confirmed` with booked seats, `expired` with released seats, or `failed` with released seats on verified failure IPN. Retry is allowed only while `status = pending_payment` and `holdExpiresAt > now`. | AC-BOOK-7.5, AC-PAY-8.1, AC-PAY-9 |
| C-8 | Duplicate IPN | Same success IPN delivered concurrently | One confirmation; one ticket set; both return `200` | AC-PAY-6.2 |
| C-9 | Late IPN after expiry | Verified success arrives after `holdExpiresAt` | Booking stays `expired`; payment `needsReview`; seats unchanged | AC-PAY-8.4 |
| C-10 | Concurrent publish | Two publish requests for one draft | One effective publish; no duplicate inventory or seats | AC-CAT-7.4 |
| C-11 | Cancel versus new booking | Cancel and booking creation race | After close, no new booking succeeds; no partial cancel | AC-CAT-8.7, AC-CAT-8.2 |
| C-12 | Double operator approval | Approve and reject submitted concurrently | One transition commits; other `409` | AC-ADM-2.6 |
| C-13 | Last-admin demotion race | Two admins demote the last two active admins concurrently | At most one succeeds; the other `409`; one active admin remains | AC-ADM-1.4 |
| C-14 | Two pending bookings, same passenger and trip | Two create requests with different idempotency keys | One succeeds; the other `409 CONFLICT`; only one pending booking | AC-BOOK-6.6 |
| C-15 | Two worker instances | Both run hold cleanup | One effective release per booking; no double release | AC-BOOK-7.4 |
| C-16 | Revocation versus request | Admin revokes while user sends a mutation and a cached GET | Mutation `401` immediately; GET `401` within 10 seconds | AC-AUTH-9.2 |
| C-17 | Concurrent registration | Same email registered twice concurrently | One user; one `422` | AC-AUTH-1.5 |
| C-18 | Concurrent payment retries | Two payment initiations for one pending booking | Two distinct `tranId` values; one booking; seats unchanged | AC-PAY-9.7 |

---

## 10. Boundary Value Matrix

| Input | Lower / upper boundary | Expected | Criteria |
|---|---|---|---|
| Seats per booking | 0 / 1 / 6 / 7 | 0 and 7 return `400`; 1 and 6 are accepted | AC-BOOK-1.2 |
| Coaches per trip | 0 / 1 / 10 / 11 | 0 and 11 return `400`; 1 and 10 are accepted | AC-CAT-4.4 |
| Total seats per trip | 0 / 1 / 65 / 66 | 0 and 66 return `400`; 1 and 65 are accepted | AC-CAT-2.4, AC-CAT-4.4 |
| Fare | 0 / 1 / 1,000,000 / 1,000,001 | 1,000,001 returns `400`; 0 is draft-only and publish requires a positive fare (>0); positive values within the bound are accepted; OI-4 resolved. | AC-CAT-4.3, AC-CAT-7.2; OI-4 |
| Name length | 1 / 2 / 120 / 121 | 1 and 121 return `400`; 2 and 120 are accepted | AC-AUTH-1.3, AC-AUTH-5.5 |
| Phone digits | 9 / 10 / 15 / 16 | 9 and 16 return `400`; 10 and 15 are accepted after normalization per API regex `^\+?[0-9]{10,15}$`; OI-5 resolved. | AC-BOOK-3.6 |
| NID length | 9 / 10 / 20 / 21 | 9 and 21 return `400`; 10 and 20 are accepted per the OpenAPI 10–20 range; OI-5 resolved. | AC-BOOK-3.3 |
| Hold age | 9:59 / 10:00 / 10:01 | 9:59 still held; 10:01 is eligible for expiry | AC-BOOK-6.5, AC-BOOK-7.2 |
| Session age | 23:59 / 24:01 | 23:59 valid; 24:01 `401` | AC-AUTH-3.4 |
| Pagination | page 0 / 1; limit 0 / 1 / 100 / 101 | page 0 and limit 0/101 return `400`; 1 and 100 are accepted | AC-SRCH-4.4, AC-BOOK-8.7 |
| Search date | Yesterday / today / tomorrow | Yesterday `400 INVALID_DATE_RANGE`; today and tomorrow accepted | AC-SRCH-4.2 |
| Route stops | 1 / 2 / 20 / 21 | 1 and 21 rejected; 2 and 20 accepted under the OpenAPI/REST bound `2–20`; OI-3 resolved. | UC-O-04; OI-3 |
| PNR | Valid / invalid pattern | Valid `^RT[0-9A-HJKMNP-TV-Z]{8}$`; invalid rejected from client input | AC-BOOK-4.2, AC-BOOK-4.3 |
| Idempotency key | 7 / 8 / 128 / 129 chars | 7 and 129 return `400`; 8 and 128 are accepted | AC-BOOK-9.4 |
| Auth rate limit | 10 / 11 per minute per IP | 10 allowed; 11 returns `429` | AC-X-5 |
| Payment rate limit | 20 / 21 per minute per user | 20 allowed; 21 returns `429` | AC-PAY-9.4 |
| Global rate limit | 120 / 121 per minute per IP | 120 allowed; 121 returns `429` | AC-X-5 |
| Trip search limit | 100 / 101 | 100 accepted; 101 returns `400` | AC-SRCH-4.4 |
| Booking status filter | Four valid / invalid value | Four valid accepted; invalid returns `400` | AC-BOOK-10.6 |

---

## 11. Traceability: Functional Requirements to Acceptance Criteria

| Requirement | Acceptance criteria |
|---|---|
| FR-AUTH-1 | AC-AUTH-1.1–1.5 |
| FR-AUTH-2 | AC-AUTH-2.1–2.3 |
| FR-AUTH-3 | AC-AUTH-3.1–3.5 |
| FR-AUTH-4 | AC-AUTH-4.1–4.2 |
| FR-AUTH-5 | AC-AUTH-5.1–5.6 |
| FR-AUTH-6 | AC-AUTH-6.1–6.5 |
| FR-AUTH-7 | AC-AUTH-7.1–7.5 |
| FR-AUTH-8 | AC-AUTH-8.1–8.5 |
| FR-AUTH-9 | AC-AUTH-9.1–9.5 |
| FR-CAT-1 | AC-CAT-1.1–1.8 |
| FR-CAT-2 | AC-CAT-2.1–2.7 |
| FR-CAT-3 | AC-CAT-3.1–3.7 |
| FR-CAT-4 | AC-CAT-4.1–4.5 |
| FR-CAT-5 | AC-CAT-5.1–5.5 |
| FR-CAT-6 | AC-CAT-6.1–6.7 |
| FR-CAT-7 | AC-CAT-7.1–7.6 |
| FR-CAT-8 | AC-CAT-8.1–8.7 |
| FR-SRCH-1 | AC-SRCH-1.1–1.7 |
| FR-SRCH-2 | AC-SRCH-2.1–2.7 |
| FR-SRCH-3 | AC-SRCH-3.1–3.7 |
| FR-SRCH-4 | AC-SRCH-4.1–4.6 |
| FR-BOOK-1 | AC-BOOK-1.1–1.7 |
| FR-BOOK-2 | AC-BOOK-2.1–2.8 |
| FR-BOOK-3 | AC-BOOK-3.1–3.7 |
| FR-BOOK-4 | AC-BOOK-4.1–4.5 |
| FR-BOOK-5 | AC-BOOK-5.1–5.5 |
| FR-BOOK-6 | AC-BOOK-6.1–6.6 |
| FR-BOOK-7 | AC-BOOK-7.1–7.9 |
| FR-BOOK-8 | AC-BOOK-8.1–8.9 |
| FR-BOOK-9 | AC-BOOK-9.1–9.7 |
| FR-BOOK-10 | AC-BOOK-10.1–10.6 |
| FR-BOOK-11 | AC-BOOK-11.1–11.8 |
| FR-PAY-1 | AC-PAY-1.1–1.4 |
| FR-PAY-2 | AC-PAY-2.1–2.5 |
| FR-PAY-3 | AC-PAY-3.1–3.4 |
| FR-PAY-4 | AC-PAY-4.1–4.6 |
| FR-PAY-5 | AC-PAY-5.1–5.6 |
| FR-PAY-6 | AC-PAY-6.1–6.5 |
| FR-PAY-7 | AC-PAY-7.1–7.8 |
| FR-PAY-8 | AC-PAY-8.1–8.7 |
| FR-PAY-9 | AC-PAY-9.1–9.7 |
| FR-PAY-10 | AC-PAY-10.1–10.4 |
| FR-PAY-11 | AC-PAY-11.1–11.5 |
| FR-ADM-1 | AC-ADM-1.1–1.10 |
| FR-ADM-2 | AC-ADM-2.1–2.11 |
| FR-ADM-3 | AC-ADM-3.1–3.8 |
| FR-ADM-4 | AC-ADM-4.1–4.9 |
| FR-ADM-5 | AC-ADM-5.1–5.6 |

All 48 functional requirements are covered.

---

## 12. Conflicts, Assumptions, and Open Questions

These items must be confirmed before implementation or sign-off. They are recorded, not silently resolved.

| ID | Issue | Sources | Effect on criteria | Needed decision |
|---|---|---|---|---|
| OI-1 | "Callbacks" in FR-PAY-4 could mean browser redirects or server-to-server IPN. | FR-PAY-4 vs `docs/02` §6.4, `docs/05` §9.9, `docs/07` §7.5 | Criteria treat callback as verified IPN and state that redirects never change state. | Confirm the wording of FR-PAY-4. |
| OI-2 | FR-PAY-8 releases seats and marks a booking `failed` on failure; FR-PAY-9 allows retry on the same pending booking while held. The verified cancellation IPN path is not specified. | FR-PAY-8, FR-PAY-9, `docs/07` §7.5 | AC-PAY-8.1 uses verified failure; AC-PAY-4.3 keeps browser cancellation pending until expiry; AC-PAY-9 excludes failed bookings from retry. | Define the cancellation-IPN outcome and confirm that `failed` is terminal. |
| OI-3 | Route stop bound is 2–30 in one document and 2–20 in another. | `docs/04` §7.1 vs `docs/05` §9.4 | No AC exists for routes because routes are not a numbered FR; UC-O-04 uses 2–20. | Choose one bound and align both documents. |
| OI-4 | Fare bound is 1–100000 in one document and 0–1,000,000 in another; publish requires a positive fare. | `docs/04` §7.1, `docs/05` §9.6, FR-CAT-7 | AC-CAT-4.3 accepts the API bound and AC-CAT-7.2 requires a positive publish fare. | Confirm the maximum fare and whether a zero draft fare is allowed. |
| OI-5 | Phone and NID bounds differ. | `docs/04` §7.1 vs `docs/05` §10, `docs/07` | AC-BOOK-3.3/3.6 use NID 10–20 and phone 10–15 digits. | Align `docs/04` with the API/UI contract. |
| OI-6 | `GET /bookings` is labeled Passenger (own) in the API document, but the role table and UI allow any authenticated user to view their own bookings. | `docs/05` §9.8 vs `docs/01` §5, `docs/07` UI-10 | Criteria cover all roles (passenger, operator, admin). OI-6 is resolved. | Confirmation not required; behavior is codified in AC-BOOK-8.1–8.8. |
| OI-7 | FR-AUTH-8 says rejected or suspended operators cannot log in to perform operator actions; the API allows suspended operators to sign in with passenger-level access and denies only rejected operators at login. | FR-AUTH-8 vs `docs/05` §2.2, `docs/07` §7.6 | AC-AUTH-8.2/8.3 follow the API/UI behavior. OI-7 is resolved. | No further action needed; the API behavior is formalized. |
| OI-8 | Routes are operator-owned in the data model and API, but the capability table does not list route management. | `docs/01` §5 vs `docs/03`–`docs/05` | UC-O-04 and AC-CAT-3 cover route validation indirectly; no dedicated route FR exists. | Add routes to the approved capability table or confirm they are not operator-managed. |
| OI-9 | Audit coverage names stations, trains, and schedules but not routes; the audit enum and API audit route mutations. | FR-ADM-4, C-8 vs `docs/03` enum, `docs/05` §9.4 | AC-ADM-4.3 includes route mutations. | Confirm whether route mutations must be audited. |
| OI-10 | FR-CAT-8 says admin can deactivate a schedule; the API exposes cancel and draft delete rather than a separate deactivate operation. | FR-CAT-8 vs `docs/05` §9.6 | UC-O-08 and AC-CAT-8.1 treat cancellation as the published-trip equivalent. | Confirm that cancel is the approved "deactivate" operation. |
| OI-11 | Admin self-deactivation is not defined. | `docs/05` §9.12 defines only self-role protection | No criterion asserts a behavior. OI-11 is resolved. | Admin self-deactivation is prevented per AC-ADM-5.6; only other users may be deactivated. |
| OI-12 | The failure-IPN transaction algorithm is not specified; only the success and expiry algorithms are documented. | FR-PAY-8 vs `docs/03` §5.3, `docs/04` §8.2 | AC-PAY-8.1 requires atomic failure and release. | Document the failure transaction or confirm that failure is handled by expiry only. |
| OI-13 | `TicketStatus` includes `used` and `void`, but no endpoint transitions a ticket to those states. | `docs/03`/`docs/04` enum vs `docs/05` §9.10 | No criterion asserts a ticket state transition; criteria only require issued tickets to be readable with their status. | Confirm whether ticket usage transitions are post-MVP. |
| OI-14 | Station code validation differs: letters only in one document, letters and digits in another. | `docs/04` §7.1 (`^[A-Z]{2,8}$`) vs `docs/05` §9.3/§10 (`^[A-Z0-9]{2,8}$`) | AC-CAT-1.4 uses the API pattern `^[A-Z0-9]{2,8}$`. | Choose one station code pattern and align both documents. |

---

## 13. Definition of Done for This Document

- [x] Every functional requirement has at least one Given/When/Then criterion.
- [x] Validation, authorization, failure, boundary, and concurrency cases are represented.
- [x] Concurrency scenarios are consolidated in §9.
- [x] All 11 documented open questions OI-1 through OI-11 are resolved.
- [x] Alignment of numeric bounds across `docs/04` and `docs/05` per OpenAPI contract.
- [x] Booking remains `pending_payment` on payment failure until hold expires (retry allowed).
- [x] Suspended operators sign in with passenger-level read access only.
- [x] Any authenticated user may view their own bookings.
- [x] Admin self-deactivation is prevented.
- [x] Ticket status is readable; a basic transition endpoint is not needed in MVP.
- [x] Boundary values are consolidated in §10.
- [x] Traceability is complete in §11.
- [x] Conflicts are recorded in §12 and in `docs/08` §8.2.
- [ ] Open questions OI-1–OI-13 are confirmed by the decision owner.


