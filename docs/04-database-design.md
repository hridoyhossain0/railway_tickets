# 04 — Database Design (MongoDB Node.js Driver + MongoDB Atlas)

**Project:** Railway Ticket Booking System
**Status:** Complete
**Version:** 2.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`

> This document is the authoritative field-level database design for the MVP. Each service owns one logical MongoDB database and uses the official MongoDB Node.js Driver for all data access. There are **no cross-database relations, joins, or transactions**. Better Auth uses its own MongoDB adapter for database sessions. A booking-side `trip_inventory` snapshot is added so booking operations never cross services.

---

## 1. Scope and Conventions

### 1.1 MongoDB Node.js Driver Type Conventions

| Concept | Driver Type | Notes |
|---|---|---|
| Identifier | `ObjectId` (24-char hex) | Better Auth models follow the same mapping |
| Foreign identifier | `ObjectId` | Inside one DB: validate at boundary. Across DBs: never |
| Money | `number` | Integer BDT taka, no decimals |
| Currency | `string` | Always `"BDT"` |
| Time | `Date` | Stored UTC |
| Free-form payload | `any` | Sanitized before storage |
| Embedded config | `object` | Composite type `RouteStop`, `CoachConfig` |

### 1.2 Enumerations

- `Role`: `PASSENGER | OPERATOR | ADMIN`
- `OperatorStatus`: `NONE | PENDING | APPROVED | REJECTED | SUSPENDED`
- `ScheduleStatus`: `DRAFT | PUBLISHED | CANCELLED | COMPLETED`
- `InventoryState`: `OPEN | CLOSED`
- `SeatStatus`: `AVAILABLE | HELD | BOOKED`
- `BookingStatus`: `PENDING_PAYMENT | CONFIRMED | EXPIRED | FAILED`
- `PaymentStatus`: `INITIATED | SUCCESS | FAILED | CANCELLED`
- `TicketStatus`: `ISSUED | VOID | USED`
- `EmailStatus`: `QUEUED | SENT | FAILED | SKIPPED`
- `EmailType`: `BOOKING_CONFIRMED | PAYMENT_FAILED | OPERATOR_APPROVED`
- `PaymentEventType`: `IPN | SUCCESS | FAIL | CANCEL`
- `AuditEntityType`: `USER | STATION | TRAIN | ROUTE | SCHEDULE | BOOKING | PAYMENT`

`Role` and `OperatorStatus` are declared in the auth schema; `AuditEntityType` in the audit schema; the rest in the booking/trip schemas as noted. Values must match exactly across services.

---

## 2. Service / Database Map

| Database | Service | Collections |
|---|---|---|
| `railway_auth` | `auth-service` | `user`, `session`, `account`, `verification` |
| `railway_catalog` | `catalog-service` | `stations`, `trains`, `routes` |
| `railway_trip` | `trip-service` | `schedules` |
| `railway_booking` | `booking-service` | `trip_inventory`, `bookings`, `seats`, `passengers`, `tickets`, `payments`, `payment_events`, `email_notifications`, `job_locks` |
| `railway_audit` | `audit-service` | `audit_logs` |

One Atlas cluster, five logical databases, five `DATABASE_URL` secrets. A service's credentials grant access only to its own database.

---

## 3. Relationship Overview

```
railway_auth        railway_catalog            railway_trip        railway_booking            railway_audit
  user ─┬─ session     station ─┐                schedule ──(tripId)──> trip_inventory ─┬─ seat
        ├─ account              ├─ route                              booking ─────────┤
        └─ (id only) ───────────┴─ train                              ├─ passenger ────┤
              operatorId              │ trainId/routeId               ├─ ticket        │
              └─────────────────────────┴───────────────────────────────┘
                                                  audit_logs ◄── (id only, from all services)
```

Cross-database arrows are **ID references only**. They are validated at the service boundary and are never Mongoose/ODM relations or raw driver cross-database operations.

---

## 4. Service Database Schemas (Logical Descriptions)

### 4.1 `railway_auth` (auth-service)
Collections managed by Better Auth's MongoDB adapter:
- `user`: stores credential and profile data
- `session`: Better Auth database sessions, 24-hour absolute expiry
- `account`: OAuth/account linking (not used in MVP)
- `verification`: email verification tokens (not used in MVP)

### 4.2 `railway_catalog` (catalog-service)
- `stations`: station catalog entries (admin-owned)
- `trains`: train entries, each owned by an operator
- `routes`: route definitions, each belonging to a train

### 4.3 `railway_trip` (trip-service)
- `schedules`: dated departures (one per train + route + operating date), with coach configurations and fare information

### 4.4 `railway_booking` (booking-service)
- `trip_inventory`: snapshot of available seats per schedule at publish time
- `bookings`: passenger bookings with PNR, passenger info, status, hold timing
- `seats`: individual seat state within a booking scope
- `passengers`: passenger manifest entries per booking
- `tickets: issued tickets after payment confirmation
- `payments`: payment records with SSLCommerz integration details
- `payment_events`: SSLCommerz IPN event logs
- `email_notifications`: records of sent/failed emails
- `job_locks`: worker coordination locks for hold expiry

### 4.5 `railway_audit` (audit-service)
- `audit_logs`: append-only log of state changes across all services, with service identity, entity type, and change descriptor

---

## 5. Data Access Pattern

All services use the **official MongoDB Node.js Driver** (v6+) for all database operations. Key patterns:

- **No ORM/ODM**: Direct driver usage; no Prisma, no Mongoose
- **Per-service database**: Each service has its own `DATABASE_URL` pointing to a logical database in MongoDB Atlas
- **Transactions via sessions**: Multi-document transactions use `client.startSession()` with `client.transaction()`
- **No cross-service reads**: Each service only reads its own database; cross-service references are ID-only and validated at the boundary
- **Better Auth integration**: Better Auth's MongoDB adapter handles session storage; its schema is generated into `apps/auth-service/`

---

## 6. Transaction Patterns

### 6.1 Single-Service Transactions (booking-service)
```javascript
const session = await client.startSession();
session.withTransaction(async () => {
  // inventory check, booking creation, seat state update — all in one transaction
}, { readConcern: { level: 'local' }, writeConcern: { w: 'majority' } });
```

### 6.2 Hold Expiry Worker (booking-service)
- Runs every 1 minute
- For each `pending_payment` booking older than 10 minutes, atomically releases seats and marks booking `expired`
- Uses a `job_locks` collection to prevent concurrent worker runs on the same booking

### 6.3 Cross-Service Reference Pattern
- When booking-service needs schedule info, it reads from `railway_trip` database via direct driver query
- The schedule ID is passed as an `ObjectId`; the booking validates ownership at the boundary
- No Prisma relations, no Mongoose population

---

## 7. Migration from Prisma (Post-MVP Consideration — Hypothetical, Not Approved, Not Part of MVP)

> **Status note (hypothetical):** This section is a non-binding future consideration only. It is **not approved**, **not part of the MVP**, and does **not** change the approved architecture or database-access rules. AGENTS.md remains the source of truth: use the official MongoDB Node.js Driver; no Prisma/Mongoose/ORM/ODM in MVP.

If Prisma were ever considered post-MVP (subject to explicit future approval):
- Each service would need its own `prisma.schema` with `provider: "mongodb"`
- `prisma generate` would produce clients never committed to source control
- `prisma db push` would be reviewed per service (Prisma Migrate does not support MongoDB Atlas features)
- Better Auth schema would still use its own CLI-generated adapter
- This migration remains explicitly out of scope for MVP unless separately approved

---

## 8. Error Handling for Database Operations

| Error Condition | HTTP Status | Error Code | Notes |
|---|---|---|---|
| Missing/expired/revoked session | 401 | `UNAUTHENTICATED` | Gateway rejects before proxying |
| Document not found | 404 | `RESOURCE_NOT_FOUND` | |
| Duplicate key violation | 409 | `DUPLICATE_RESOURCE` | e.g., non-unique email |
| Upstream service unavailable | 503 | `SERVICE_UNAVAILABLE` | Fail closed; gateway reports dependency |
| Payment gateway unavailable | 502 | `PAYMENT_PROVIDER_ERROR` | Booking stays `pending_payment`, seats held |
| Concurrency conflict (double-booking) | 409 | `DOUBLE_BOOKING` | Detected via version checks or atomic transaction result |

---

## 9. Observability

- Structured JSON via `pino` in every service; `requestId` propagated from the gateway
- `/health` is liveness; `/ready` checks the service's own MongoDB driver ping and, at the gateway, all upstream readiness endpoints
- Payment callbacks logged without sensitive data
- Audit logs are append-only and immutable

---

## 10. Deployment Sequence

1. Deploy auth-service (MongoDB Atlas connection, Better Auth schema push)
2. Deploy catalog-service and trip-service
3. Deploy booking-service (with job worker and inventory snapshot)
4. Deploy gateway (aggregates readiness from all services)
5. Deploy web app (Next.js on Vercel)
6. Run smoke tests through the gateway (search → book → sandbox payment)