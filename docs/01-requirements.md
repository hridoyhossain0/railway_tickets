# 01 — MVP Software Requirements Specification

**Project:** Railway Ticket Booking System
**Document status:** Draft for review
**Version:** 1.2
**Date:** 2026-12-02
**Source of truth:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, and confirmed stakeholder decisions.

> Approved decisions are final. Any change requires explicit permission.

---

## 1. Problem Statement and Objectives

### 1.1 Problem Statement

Passengers currently lack a simple, reliable way to search railway schedules, reserve a specific seat, and pay online. Manual or ad-hoc booking processes make it difficult to prevent double-booking, give operators control over their own schedules, or give administrators consistent oversight of users and operations.

### 1.2 Objectives

- Let passengers search trips by origin, destination, and travel date.
- Let passengers reserve specific coach-scoped seats and pay securely through SSLCommerz.
- Guarantee that a seat is never sold twice, even under concurrent requests.
- Let operators self-register, then manage only their own trains and schedules after admin approval.
- Let administrators manage users, roles, stations, and operator accounts.
- Deliver a microservices backend with strict TypeScript, Better Auth sessions, Prisma ORM per service, Zod validation, and backend authorization.

### 1.3 Success Measures (MVP)

- Zero confirmed double-bookings in concurrency tests.
- A passenger can complete search → seat selection → payment → confirmation without manual intervention.
- Payment results are confirmed only after server-side verification with SSLCommerz.
- 100% of protected endpoints enforce role/ownership authorization.

---

## 2. Project Scope

### 2.1 In Scope

| Area | Included |
|---|---|
| Accounts | Email/password registration and login via Better Auth database sessions, roles, operator self-registration with admin approval |
| Train catalog | Admin-owned stations; operator-owned trains, schedules, coaches, seat classes and fares |
| Search | Origin + destination + travel date, available seats |
| Booking | Seat-level reservation, passenger manifest, PNR, booking history |
| Payment | SSLCommerz hosted checkout, IPN/callback verification, payment states, retry while held |
| Operator | Manage own trains, schedules, coach-scoped seat inventory and fares |
| Admin | User and role management, operator approval, station catalog, audit log |
| API | REST through one API gateway, Zod-validated inputs, spec-first OpenAPI |
| Quality | Tests for booking concurrency, payment verification, authorization, and service contracts |

### 2.2 Out of Scope (MVP)

- Round trips, multi-leg journeys, and multi-operator itineraries.
- Ticket cancellation and refund processing (approved policy reserved for post-MVP).
- Email/SMS notifications and reminders.
- Social/OAuth login, MFA, password reset via email.
- Real-time seat maps or live tracking.
- Reports, analytics dashboards, and revenue settlement.
- Mobile apps, offline mode, and localization.
- Waiting lists, discounts, promo codes, and loyalty features.

**Post-MVP refund direction (approved, not implemented in MVP):** full refund when cancelled more than 24 hours before departure, 50% refund between 6 and 24 hours, no refund within 6 hours.

---

## 3. Functional Requirements

### 3.1 Authentication and Accounts

| ID | Requirement |
|---|---|
| FR-AUTH-1 | A visitor can register with name, email, and password; email must be unique. |
| FR-AUTH-2 | Better Auth owns credential storage; passwords are hashed by its password hasher and plaintext passwords are never stored or logged. |
| FR-AUTH-3 | A registered user can sign in and receives an httpOnly, `Secure`, `SameSite=Lax` session cookie (`rt.session_token`); missing, expired, or revoked sessions are rejected with 401. |
| FR-AUTH-4 | New passenger registrations receive the `PASSENGER` role by default. |
| FR-AUTH-5 | A user can view and update their own profile; they cannot change their own role. |
| FR-AUTH-6 | Every protected request is authenticated once at the API gateway through Better Auth's session lookup and authorized again by the owning service. |
| FR-AUTH-7 | An operator can self-register; the account is created with `operatorStatus = PENDING` and cannot publish resources until an admin approves it. |
| FR-AUTH-8 | A rejected or suspended operator cannot log in to perform operator actions; the API returns 403. |
| FR-AUTH-9 | Sessions expire 24 hours after creation (no sliding refresh) and are revoked when an admin deactivates, suspends, or changes the role of a user; revocation takes effect within 10 seconds. |

### 3.2 Stations, Trains, and Schedules (Operator / Admin)

| ID | Requirement |
|---|---|
| FR-CAT-1 | Only an admin can create, update, or deactivate stations. Operators cannot create stations. |
| FR-CAT-2 | An approved operator creates trains owned by that operator; ownership is recorded. |
| FR-CAT-3 | An operator creates schedules for their own trains with route stations, departure/arrival times, and operating dates. |
| FR-CAT-4 | A schedule defines coaches, each with coach-scoped seats (e.g., Coach A, Seat 12), seat classes, and fares in BDT. |
| FR-CAT-5 | Coach-scoped seat identity is unique per schedule (schedule + coach + seat number). |
| FR-CAT-6 | Operators can update or deactivate only their own trains and schedules. |
| FR-CAT-7 | A schedule cannot be published without at least one seat and a valid fare. |
| FR-CAT-8 | Admin can deactivate any train, schedule, or operator account. |

### 3.3 Search

| ID | Requirement |
|---|---|
| FR-SRCH-1 | A passenger searches by origin station, destination station, and travel date. |
| FR-SRCH-2 | Results list matching schedules with departure/arrival times, operator, seat classes, fares, and available seat counts. |
| FR-SRCH-3 | Only active schedules with at least one available seat are shown. |
| FR-SRCH-4 | Invalid or missing search parameters return 400 with field-level errors. |

### 3.4 Seat Reservation and Booking

| ID | Requirement |
|---|---|
| FR-BOOK-1 | A passenger selects a schedule, coach, and one or more specific seats. |
| FR-BOOK-2 | Seat availability is reserved atomically via a Prisma transaction inside `booking-service`; two bookings can never hold the same seat. |
| FR-BOOK-3 | A booking records a manifest entry per seat with passenger name and phone number as required fields; NID/identity document is optional for the MVP. |
| FR-BOOK-4 | A booking records total fare, currency (BDT), and a unique PNR. |
| FR-BOOK-5 | The server computes the total fare; client-supplied amounts are ignored. |
| FR-BOOK-6 | A booking starts in `pending_payment` and holds its seats for exactly 10 minutes. |
| FR-BOOK-7 | A worker inside `booking-service` runs every 1 minute and atomically releases seats for holds older than 10 minutes, marking those bookings `expired`. |
| FR-BOOK-8 | A passenger can view only their own bookings and booking details. |
| FR-BOOK-9 | Duplicate or replayed booking requests must not create duplicate bookings (idempotency). |
| FR-BOOK-10 | Passenger-visible booking statuses are limited to `pending_payment`, `confirmed`, `expired`, and `failed`. Internal seat states are not exposed. |
| FR-BOOK-11 | Booking, seat, passenger, ticket, and payment state live in one service database so hold, confirm, and expire each execute as a single transaction. |

### 3.5 Payment (SSLCommerz)

| ID | Requirement |
|---|---|
| FR-PAY-1 | Payment is processed through SSLCommerz hosted checkout in BDT. |
| FR-PAY-2 | The backend creates a payment session with a server-generated transaction ID and the server-computed amount. |
| FR-PAY-3 | The passenger is redirected to SSLCommerz to complete payment. |
| FR-PAY-4 | Success, failure, and cancellation callbacks update the booking state. |
| FR-PAY-5 | Every callback/IPN is verified server-side with SSLCommerz before the booking is confirmed; redirect parameters alone are never trusted. |
| FR-PAY-6 | IPN handling is idempotent; a replayed IPN must not confirm or charge twice. |
| FR-PAY-7 | On verified success, seats move from held to booked and the booking becomes `confirmed`. |
| FR-PAY-8 | On failure, cancellation, or timeout, seats are released and the booking becomes `failed` or `expired`. |
| FR-PAY-9 | A passenger may retry payment on the same `pending_payment` booking while its 10-minute hold is still valid; once expired, a new booking is required. |
| FR-PAY-10 | Card data is never stored or processed by the application; SSLCommerz handles it. |
| FR-PAY-11 | Sandbox credentials are used outside production; production credentials come from environment variables. |

### 3.6 Admin

| ID | Requirement |
|---|---|
| FR-ADM-1 | Admin can list users and change roles (`passenger`, `operator`, `admin`). |
| FR-ADM-2 | Admin can approve, reject, suspend, or reactivate operator accounts. |
| FR-ADM-3 | Admin can list all bookings and payment states for oversight. |
| FR-ADM-4 | The audit log records role changes, ownership changes, and mutations to stations, trains, and schedules, including actor, action, entity, and timestamp. |
| FR-ADM-5 | Admin actions are validated and authorized on the backend. |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Architecture | Microservices: gateway plus auth, catalog, trip, booking, and audit services, each route → controller → service → Prisma, with business logic outside controllers. |
| NFR-2 | Type safety | Strict TypeScript across frontend and backend; Prisma Client generated as typed; no `any` without documented justification. |
| NFR-3 | Validation | All backend inputs (body, params, query) validated with Zod before reaching business logic. |
| NFR-4 | Authorization | Every protected endpoint enforces authentication at the gateway, then role and resource ownership in the owning service. |
| NFR-5 | Data integrity | Booking, seat hold, and payment confirmation use atomic Prisma transactions inside `booking-service`; no read-then-write races and no cross-service transactions. |
| NFR-6 | Performance | Search p95 ≤ 500 ms and non-gateway booking operations p95 ≤ 1 s at 100 concurrent users, including at most one internal availability hop. |
| NFR-7 | Availability | 99.5% monthly availability target, single region; a worker outage must not block booking traffic; gateway dependencies are bounded by timeouts and retries. |
| NFR-8 | Security | HTTPS only, hashed passwords, rate limiting on auth and payment endpoints, secrets in environment variables. |
| NFR-9 | Error handling | Consistent JSON error envelope with code and message; no stack traces or internal details leaked. |
| NFR-10 | Observability | Structured logs with request IDs propagated across services; health and readiness per service; audit log; payment callbacks logged without sensitive data. |
| NFR-11 | Maintainability | Each service owns its routes, services, validation, and Prisma schema; shared concerns live in `packages/service-kit`; no service reads another service's database. |
| NFR-12 | Testing | Automated tests cover booking concurrency, payment verification, hold expiry, role/ownership authorization, and gateway-to-service contracts. |
| NFR-13 | API contract | OpenAPI 3 is authored spec-first as a separate artifact alongside the routes and kept in sync with implementation. |
| NFR-14 | Dependencies | Prisma ORM with the MongoDB connector is the only ORM/ODM and Better Auth is the only authentication framework; new dependencies require justification. |
| NFR-15 | Service isolation | Inter-service calls use versioned internal REST with a signed service token and timeouts; no broker, shared collection, or cross-database join in the MVP. |
| NFR-16 | Contract compatibility | External REST paths and payloads stay stable behind the gateway; internal API changes are versioned and covered by contract tests. |

---

## 5. Role Permissions

| Capability | Passenger | Operator | Admin |
|---|---|---|---|
| Register / log in | Yes | Yes | Yes |
| Self-register as operator | No | Yes (pending approval) | No |
| Edit own profile | Yes | Yes | Yes |
| Search schedules | Yes | Yes | Yes |
| Book seats and pay | Yes | No | No |
| View own bookings | Yes | Yes | Yes |
| View all bookings | No | Own schedules only | Yes |
| Create/manage stations | No | No | Yes |
| Create/manage own trains | No | Yes | Yes |
| Create/manage own schedules, coaches, seats, fares | No | Yes | Yes |
| Manage other operators' resources | No | No | Yes |
| Approve/reject/suspend operators | No | No | Yes |
| Change user roles | No | No | Yes |
| View audit log | No | No | Yes |
| Deactivate schedules | No | Own only | Yes |

Authorization rule: role grants the capability; ownership restricts the record. A valid role is never sufficient on its own for owned resources. Operator self-registration creates a pending account that is denied operator actions until approved.

---

## 6. System Constraints and Assumptions

### 6.1 Constraints

- Frontend: Next.js + TypeScript. Backend: Express.js + TypeScript, deployed as independent microservices behind one API gateway.
- Auth: Better Auth with the Prisma adapter (`provider: "mongodb"`) for email/password and database sessions.
- Database: MongoDB via Prisma ORM with strict TypeScript; Prisma Client is the only data-access layer, no additional ORM/ODM.
- Data ownership: one logical database per service (`railway_auth`, `railway_catalog`, `railway_trip`, `railway_booking`, `railway_audit`) on one Atlas cluster.
- MongoDB Atlas provides the replica set required for Prisma transactions; local development must also use a replica set.
- API: REST. Validation: Zod. Architecture: microservices with synchronous internal REST only (no broker).
- Payment provider: SSLCommerz, BDT only, single currency.
- One-way trips only; no cancellation or refunds in the MVP.
- No external notification services in the MVP.
- Single-region deployment, ~100 concurrent users.
- OpenAPI is authored separately (spec-first) and is required.

### 6.2 Confirmed Business Rules

| ID | Rule | Source |
|---|---|---|
| C-1 | Operators self-register and await admin approval before acting. | Stakeholder decision |
| C-2 | Admin is the only role that creates stations. | Stakeholder decision |
| C-3 | Passenger manifest requires name and phone; NID/identity document is optional. | Stakeholder decision |
| C-4 | Seat hold is exactly 10 minutes; cleanup runs every 1 minute. | Stakeholder decision |
| C-5 | Seats are coach-scoped (Coach A, Seat 12) and unique per schedule. | Stakeholder decision |
| C-6 | Payment retry on the same booking is allowed while the hold is valid. | Stakeholder decision |
| C-7 | Passenger-visible statuses: `pending_payment`, `confirmed`, `expired`, `failed`. | Stakeholder decision |
| C-8 | Audit role/ownership changes and mutations to stations, trains, schedules. | Stakeholder decision |
| C-9 | OpenAPI is spec-first and authored separately from routes. | Stakeholder decision |
| C-10 | Post-MVP refunds: 100% >24 h, 50% 6–24 h, none <6 h before departure. | Stakeholder decision (future) |
| C-11 | Seat hold, confirmation, and expiry are single-service transactions; other service steps use idempotent orchestration. | Stack change (2026-12-04) |
| C-12 | The external API stays behind one gateway and authentication uses Better Auth database sessions. | Stack change (2026-12-04) |

### 6.3 Remaining Assumptions

| ID | Assumption |
|---|---|
| A-1 | Maximum 6 seats per booking. |
| A-2 | Seat classes are operator-defined names (e.g., economy, business) with per-class fares. |
| A-3 | Travel times use the Asia/Dhaka timezone. |
| A-4 | A PNR is a unique, human-readable booking reference generated server-side. |
| A-5 | The initial admin account is seeded operationally, not via public registration. |
| A-6 | Payment success requires a verified IPN and a successful server-side validation call. |
| A-7 | No partial or split payments. |
| A-8 | A passenger has at most one active `pending_payment` booking per schedule. |

---

## 7. Acceptance Criteria

| ID | Given / When / Then |
|---|---|
| AC-1 | Given valid origin, destination, and date, when a passenger searches, then only matching active schedules with available seats are returned. |
| AC-2 | Given one remaining seat, when two passengers book it concurrently, then exactly one booking succeeds, the other receives 409, and no oversell occurs. |
| AC-3 | Given a held seat, when 10 minutes pass, then within one cleanup cycle the seat returns to available and the booking becomes `expired`. |
| AC-4 | Given a successful SSLCommerz payment, when a valid IPN is received, then the booking becomes `confirmed` once and seats become booked. |
| AC-5 | Given a replayed or forged IPN, when processed, then no state change occurs and the event is logged. |
| AC-6 | Given a failed or cancelled payment, when the callback is processed, then the booking is marked failed and seats are released. |
| AC-7 | Given a `pending_payment` booking within its hold, when the passenger retries payment, then a new SSLCommerz session is created without creating a second booking or releasing seats. |
| AC-8 | Given an expired hold, when the passenger attempts to pay, then the request is rejected and a new booking is required. |
| AC-9 | Given a passenger requests another passenger's booking, when authorized, then the API returns 403. |
| AC-10 | Given an operator requests another operator's schedule update, when authorized, then the API returns 403. |
| AC-11 | Given a passenger or unapproved operator calls an admin-only endpoint, when authorized, then the API returns 403. |
| AC-12 | Given the backend dependency configuration, when inspected, then Prisma ORM with the MongoDB connector is the only ORM/ODM, Better Auth is the only auth framework, strict TypeScript is enabled, and no second ORM/ODM is present. |
| AC-13 | Given malformed or missing input, when any endpoint is called, then Zod validation returns 400 with field-level errors. |
| AC-14 | Given a client-supplied fare or seat price, when a booking is created, then the server ignores it and uses the stored schedule fare. |
| AC-15 | Given two seats named Seat 12 in different coaches on the same schedule, when both are booked, then both are accepted; when Seat 12 in Coach A is booked twice, then the second is rejected. |
| AC-16 | Given an admin changes a role, approves an operator, or mutates a train/schedule/station, then an audit entry with actor, action, entity, and timestamp is written. |
| AC-17 | Given the spec-first OpenAPI document, when compared to implemented routes, then all MVP endpoints are documented and match. |
| AC-18 | Given the test suite, when booking concurrency, payment verification, hold expiry, and authorization tests run, then all critical-path tests pass. |
| AC-19 | Given a request to any protected endpoint, when it reaches a downstream service without a gateway-signed identity header, then the service rejects it with 401. |
| AC-20 | Given an admin deactivates or suspends a user, when the user retries within 10 seconds, then the session is rejected with 401. |
| AC-21 | Given any service database, when inspected, then no collection owned by another service is present and no cross-database relation is declared. |

---

## 8. Decision Log

| ID | Question | Decision |
|---|---|---|
| D-1 | Operator onboarding | Self-register and await admin approval. |
| D-2 | Station ownership | Admin only. |
| D-3 | Manifest fields | Name + phone required; NID optional. |
| D-4 | Hold duration / cleanup | 10 minutes; cleanup job every 1 minute. |
| D-5 | Seat identity | Coach-scoped (Coach A, Seat 12), unique per schedule. |
| D-6 | Payment retry | Allowed on the same booking while the hold is valid. |
| D-7 | Passenger statuses | `pending_payment`, `confirmed`, `expired`, `failed`. |
| D-8 | Audit coverage | Role/ownership changes and station/train/schedule mutations. |
| D-9 | OpenAPI approach | Spec-first, authored separately alongside routes. |
| D-10 | Refund policy | Post-MVP: 100% >24 h, 50% 6–24 h, none <6 h. |
| D-11 | Database hosting | MongoDB Atlas (managed replica set) for all environments. |
| D-12 | Authentication framework | Better Auth (email/password, database sessions) via the Prisma adapter with `provider: "mongodb"`. |
| D-13 | Backend architecture | Microservices: gateway plus auth, catalog, trip, booking, and audit services. |
| D-14 | Service data ownership | One logical database per service; IDs only across boundaries; no distributed transactions. |
| D-15 | Inter-service transport | Synchronous versioned internal REST with signed service tokens; no broker in the MVP. |

Open assumptions A-1 through A-8 remain; confirm them before final sign-off.
