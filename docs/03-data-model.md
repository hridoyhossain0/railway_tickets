# 03 — Data Model Design (MVP)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 2.0
**Date:** 2026-12-04
**References:** `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/04-database-design.md`

> **Canonical data model:** this document summarizes the service-partitioned model and its invariants. `docs/04-database-design.md` is the field-level canonical source. Collections and enum values defined there must not be renamed.

---

## 1. Conventions

- **Storage:** MongoDB Atlas, one logical database per service, accessed only through that service's Prisma Client.
- **IDs:** Prisma `String @id @default(auto()) @map("_id") @db.ObjectId`; Better Auth models use the same ObjectId mapping.
- **Cross-service references:** stored as `@db.ObjectId` **without** a Prisma relation. The owning service resolves and validates them.
- **Intra-service references:** real Prisma relations are allowed and expected.
- **Money:** integer BDT taka (`Int`); `currency` is always `"BDT"`.
- **Enums:** stored uppercase (`PENDING_PAYMENT`); API responses use lowercase snake_case.
- **Timestamps:** UTC `DateTime`.
- **No cross-database transactions, joins, or relations.** Ever.

### 1.1 Service → database → collections

| Service | Database | Collections |
|---|---|---|
| `auth-service` | `railway_auth` | `user`, `session`, `account`, `verification` |
| `catalog-service` | `railway_catalog` | `stations`, `trains`, `routes` |
| `trip-service` | `railway_trip` | `schedules` |
| `booking-service` | `railway_booking` | `trip_inventory`, `bookings`, `seats`, `passengers`, `tickets`, `payments`, `payment_events`, `email_notifications`, `job_locks` |
| `audit-service` | `railway_audit` | `audit_logs` |

18 collections across 5 databases. The earlier 14-collection layout is replaced by this partition; field names and enum values are preserved where the entity survives.

### 1.2 Enumerations

| Enum | Values |
|---|---|
| `Role` | `PASSENGER`, `OPERATOR`, `ADMIN` |
| `OperatorStatus` | `NONE`, `PENDING`, `APPROVED`, `REJECTED`, `SUSPENDED` |
| `ScheduleStatus` | `DRAFT`, `PUBLISHED`, `CANCELLED`, `COMPLETED` |
| `InventoryState` | `OPEN`, `CLOSED` |
| `SeatStatus` | `AVAILABLE`, `HELD`, `BOOKED` |
| `BookingStatus` | `PENDING_PAYMENT`, `CONFIRMED`, `EXPIRED`, `FAILED` |
| `PaymentStatus` | `INITIATED`, `SUCCESS`, `FAILED`, `CANCELLED` |
| `TicketStatus` | `ISSUED`, `VOID`, `USED` |
| `EmailStatus` | `QUEUED`, `SENT`, `FAILED`, `SKIPPED` |
| `EmailType` | `BOOKING_CONFIRMED`, `PAYMENT_FAILED`, `OPERATOR_APPROVED` |
| `PaymentEventType` | `IPN`, `SUCCESS`, `FAIL`, `CANCEL` |
| `AuditEntityType` | `USER`, `STATION`, `TRAIN`, `ROUTE`, `SCHEDULE`, `BOOKING`, `PAYMENT` |

Removed: `tokenVersion` (JWT revocation) — Better Auth deletes `session` documents instead.

---

## 2. Entity Relationships

```mermaid
erDiagram
    user ||--o{ session : "has"
    user ||--o{ account : "has"

    station ||--o{ route : "origin"
    station ||--o{ route : "destination"
    route ||--o{ schedule : "referenced by id"

    schedule ||--|| trip_inventory : "snapshot (same tripId)"
    trip_inventory ||--o{ seat : "seats"
    booking ||--o{ seat : "claims"
    booking ||--o{ passenger : "manifest"
    booking ||--o{ ticket : "issues"
    booking ||--o{ payment : "attempts"
    payment ||--o{ payment_event : "events"

    user ||--o{ booking : "userId (id only)"
    user ||--o{ audit_log : "actorId (id only)"
```

Solid lines are real Prisma relations inside one database. Dotted/cross-service references are IDs only:

| Reference | From | To | Resolved by |
|---|---|---|---|
| `trains.operatorId`, `routes.operatorId`, `schedules.operatorId` | catalog / trip | `user` (auth) | Gateway identity; validated by the owning service |
| `schedules.trainId`, `schedules.routeId` | trip | catalog | `catalog-service` ownership call |
| `schedules.originStationId`, `destinationStationId` | trip | catalog | Catalog lookup at creation; names snapshotted |
| `trip_inventory.tripId` | booking | trip | Publish saga payload |
| `bookings.userId`, `bookings.operatorId` | booking | auth | Gateway identity + inventory snapshot |
| `audit_logs.actorId`, `entityId` | audit | any | Payload from the emitting service |

---

## 3. Collections

### 3.1 Better Auth collections (`railway_auth`)

Better Auth owns these models; they are generated with its CLI and must not be hand-edited except for the declared `additionalFields`.

| Collection | Purpose | Key fields |
|---|---|---|
| `user` | Account identity and role | `id`, `name`, `email` (unique), `emailVerified`, `image`, `role`, `operatorStatus`, `companyName`, `isActive`, `phone`, `createdAt`, `updatedAt` |
| `session` | Active login sessions | `id`, `token` (unique), `userId`, `expiresAt`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt` |
| `account` | Credential provider records | `id`, `userId`, `accountId`, `providerId`, `password`, timestamps |
| `verification` | One-time tokens | `id`, `identifier`, `value`, `expiresAt`, timestamps |

Notes:

- `user.role`, `user.operatorStatus`, `user.companyName`, `user.isActive`, and `user.phone` are Better Auth `additionalFields` with `input: false`; clients cannot set them.
- `session.expiresAt` is the absolute 24-hour expiry; there is no sliding refresh.
- `account.password` stores the Better Auth hash. No plaintext or hash is exposed by any API.
- `verification` exists for future email verification and is unused while `EMAIL_ENABLED=false`.

### 3.2 `stations` (`Station`)

Catalog master data. Admin-only writes.

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `code` | String | Unique, uppercase |
| `name`, `city` | String | Display |
| `isActive` | Boolean | Soft delete |
| `createdBy` | ObjectId | Auth user ID, no relation |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.3 `trains` (`Train`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `operatorId` | ObjectId | Auth user ID, no relation |
| `code`, `name` | String | Unique per operator |
| `totalSeats` | Int | 1–65 |
| `isActive` | Boolean | — |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.4 `routes` (`Route`)

Reusable path owned by an operator.

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `operatorId` | ObjectId | Auth user ID |
| `code`, `name` | String | Unique per operator |
| `originStationId`, `destinationStationId` | ObjectId | Real relations to `stations` (same DB) |
| `stops` | `RouteStop[]` | Embedded `{ stationId, sequence, arrivalOffsetMinutes, departureOffsetMinutes }` |
| `distanceKm` | Int? | — |
| `isActive` | Boolean | — |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.5 `schedules` (`Schedule`, API "trip")

One dated departure. Owned by `trip-service`.

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK; this is `tripId` in the API |
| `operatorId` | ObjectId | Auth user ID |
| `operatorCompanyName` | String | Snapshot for search display; falls back to the operator's user name |
| `trainId`, `routeId` | ObjectId | Catalog IDs, no relation |
| `trainCode`, `trainName` | String | Snapshot for search display |
| `routeCode`, `routeName` | String | Snapshot for trip detail display |
| `originStationId`, `destinationStationId` | ObjectId | Catalog IDs |
| `originStationName`, `destinationStationName` | String | Snapshot for search display |
| `originStationCity`, `destinationStationCity` | String | Snapshot for trip detail display |
| `departureAt`, `arrivalAt` | DateTime | — |
| `status` | `ScheduleStatus` | `DRAFT` → `PUBLISHED` → `CANCELLED`/`COMPLETED` |
| `seatCount` | Int | Sum of coach seats |
| `coaches` | `CoachConfig[]` | Embedded `{ code, travelClass, fare, seatCount, seatOrdinalStart }` |
| `publishedAt` | DateTime? | — |
| `createdAt`, `updatedAt` | DateTime | — |

Published schedules are structurally immutable (fares, coaches, times, display-name snapshots). Only status changes.

### 3.6 `trip_inventory` (`TripInventory`)

The booking-side projection of a published trip, created by the publish saga. Owned by `booking-service`.

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `tripId` | ObjectId | Unique; the `Schedule.id` |
| `operatorId` | ObjectId | Auth user ID, copied from the schedule |
| `trainId` | ObjectId | Catalog ID, copied from the schedule |
| `originStationId`, `destinationStationId` | ObjectId | Copied |
| `departureAt`, `arrivalAt` | DateTime | Copied, used for temporal checks |
| `coaches` | `CoachConfig[]` | Copied fare/class configuration |
| `seatCount` | Int | — |
| `state` | `InventoryState` | `OPEN` / `CLOSED` |
| `snapshotVersion` | Int | Publish attempt counter |
| `createdAt`, `updatedAt` | DateTime | — |

No denormalized availability counters: availability is always an aggregate over `seats`.

### 3.7 `seats` (`Seat`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `scheduleId` | ObjectId | `tripId`; unique with `seatOrdinal` |
| `trainId` | ObjectId | Denormalized catalog ID |
| `coachCode` | String | — |
| `seatNumber` | Int | Unique per `scheduleId + coachCode` |
| `seatOrdinal` | Int | Global per schedule |
| `status` | `SeatStatus` | `AVAILABLE` / `HELD` / `BOOKED` |
| `bookingId` | ObjectId? | Real relation to `bookings` (same DB) |
| `holdExpiresAt` | DateTime? | — |
| `updatedAt` | DateTime | — |

### 3.8 `bookings` (`Booking`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `pnr` | String | Unique, `^RT[0-9A-HJKMNP-TV-Z]{8}$` |
| `userId` | ObjectId | Auth user ID |
| `scheduleId` | ObjectId | `tripId` |
| `operatorId` | ObjectId | From inventory; scopes operator reads |
| `status` | `BookingStatus` | — |
| `totalAmount` | Int | Server computed |
| `currency` | String | `"BDT"` |
| `seatCount` | Int | 1–6 |
| `holdExpiresAt` | DateTime | `createdAt + 10 min` |
| `idempotencyKey` | String | Unique per `userId` |
| `confirmedAt` | DateTime? | — |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.9 `passengers` (`Passenger`)

One document per seat.

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `bookingId`, `scheduleId`, `seatId` | ObjectId | Real relations (same DB) |
| `coachCode`, `seatNumber` | String / Int | Snapshot |
| `name`, `phone` | String | Required |
| `nid` | String? | Optional, masked |
| `fare` | Int | From coach config at booking time |
| `active` | Boolean | Partial unique on `seatId` where true |
| `ticketId` | ObjectId? | Snapshot of the issued ticket |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.10 `tickets` (`Ticket`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `ticketNumber` | String | Unique |
| `bookingId`, `passengerId`, `scheduleId`, `seatId` | ObjectId | Real relations (same DB) |
| `status` | `TicketStatus` | — |
| `issuedAt` | DateTime | — |
| `qrPayload` | String | Opaque signed payload |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.11 `payments` (`Payment`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `bookingId` | ObjectId | Relation (same DB) |
| `tranId` | String | Unique |
| `valId` | String? | — |
| `amount` | Int | Must equal booking total |
| `currency` | String | `"BDT"` |
| `status` | `PaymentStatus` | — |
| `gatewayStatus` | String? | Raw provider status, sanitized |
| `needsReview` | Boolean | Late/invalid payment |
| `validatedAt` | DateTime? | — |
| `createdAt`, `updatedAt` | DateTime | — |

### 3.12 `payment_events` (`PaymentEvent`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `paymentId` | ObjectId? | Relation (same DB) |
| `dedupeKey` | String | Unique |
| `tranId` | String | — |
| `eventType` | `PaymentEventType` | — |
| `payload` | Json | Sanitized |
| `verified` | Boolean | — |
| `outcome` | String | — |
| `createdAt` | DateTime | — |
| `expireAt` | DateTime | TTL |

### 3.13 `email_notifications` (`EmailNotification`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `userId`, `bookingId` | ObjectId? | Relations where possible |
| `type` | `EmailType` | — |
| `recipient`, `subject`, `templateKey` | String | — |
| `payload` | Json | — |
| `status` | `EmailStatus` | — |
| `attempts` | Int | — |
| `lastError` | String? | — |
| `providerMessageId` | String? | — |
| `dedupeKey` | String | Unique |
| `createdAt`, `sentAt` | DateTime | — |
| `expireAt` | DateTime | TTL |

### 3.14 `job_locks` (`JobLock`)

| Field | Type | Notes |
|---|---|---|
| `id` | String | `_id`, e.g. `hold-cleanup` |
| `owner` | String | Worker instance ID |
| `expiresAt` | DateTime | TTL/lease |
| `updatedAt` | DateTime | — |

### 3.15 `audit_logs` (`AuditLog`)

| Field | Type | Notes |
|---|---|---|
| `id` | ObjectId | PK |
| `actorId` | ObjectId? | Auth user ID |
| `actorRole` | `Role` | — |
| `action` | String | e.g. `operator.approved` |
| `entityType` | `AuditEntityType` | — |
| `entityId` | ObjectId | Cross-service ID |
| `before`, `after` | Json? | Redacted |
| `ip` | String? | — |
| `createdAt` | DateTime | — |
| `expireAt` | DateTime | 5-year TTL |

---

## 4. Invariants

| ID | Invariant | Enforced by |
|---|---|---|
| I-1 | A seat is never booked twice | Unique `scheduleId + seatOrdinal`; conditional claim inside a transaction |
| I-2 | A booking holds seats for exactly 10 minutes | `holdExpiresAt` set by the service; expiry worker |
| I-3 | A booking is confirmed at most once | Conditional `PENDING_PAYMENT → CONFIRMED`; IPN dedupe |
| I-4 | One ticket per passenger | Partial unique index on `passengerId` where `ISSUED` |
| I-5 | One active passenger per seat | Partial unique index on `seatId` where `active = true` |
| I-6 | One payment per `tranId` | Unique index |
| I-7 | One booking per `userId + idempotencyKey` | Unique index |
| I-8 | Availability matches seat aggregates | No cached counters; queries read `seats` |
| I-9 | A closed/trip-cancelled inventory accepts no new booking | `state = OPEN` re-read inside the booking transaction |
| I-10 | No service reads another service's database | Network and schema isolation; conformance check |
| I-11 | A published schedule is structurally immutable | `trip-service` rejects edits after `PUBLISHED` |
| I-12 | Operator read scope matches owned trips | `operatorId` snapshot on `bookings` / `trip_inventory` |

---

## 5. Atomic Transaction Designs (all inside `booking-service`)

### 5.1 Create trip inventory (publish saga step)

```
BEGIN
  upsert trip_inventory by tripId
    set snapshot fields, state = OPEN, snapshotVersion += 1
  for each coach seat not present:
    insert seat { scheduleId, coachCode, seatNumber, seatOrdinal, AVAILABLE }
COMMIT
```

Idempotent: re-running creates no duplicates (unique keys). `trip-service` only marks the schedule `PUBLISHED` after this returns.

### 5.2 Hold seats (booking create)

```
BEGIN
  inventory = findUnique(tripId)
  assert inventory.state = OPEN and inventory.departureAt > now
  assert no PENDING_PAYMENT booking for (userId, tripId)      # A-8
  booking = insert { ... totals from inventory.coaches, holdExpiresAt = now + 10m }
  claimed = updateMany(seats where scheduleId, id in seatIds, AVAILABLE
                       → HELD, bookingId, holdExpiresAt)
  if claimed.count != seatIds.length: ROLLBACK with 409 SEAT_TAKEN
COMMIT
```

### 5.3 Confirm payment (IPN)

```
BEGIN
  payment = updateMany(where id, status INITIATED → SUCCESS)   # exactly-once
  booking = updateMany(where id, status PENDING_PAYMENT,
                       holdExpiresAt > now → CONFIRMED, confirmedAt)
  if booking.count == 0:
     payment.needsReview = true
     COMMIT  (late payment path; no seats change)
  updateMany(seats where bookingId, HELD → BOOKED, holdExpiresAt = null)
  insert tickets + passengers.ticketId snapshot
COMMIT
```

### 5.4 Expire holds (worker)

```
BEGIN
  claimed = updateMany(where id, PENDING_PAYMENT, holdExpiresAt <= now → EXPIRED)
  if claimed.count == 1:
     updateMany(seats where bookingId, HELD → AVAILABLE, bookingId = null)
COMMIT
```

### 5.5 Close inventory (cancel saga step)

```
BEGIN
  if exists booking { scheduleId, status CONFIRMED }: ROLLBACK 409 TRIP_HAS_BOOKINGS
  inventory.state = CLOSED
  expire all PENDING_PAYMENT bookings for tripId
  release their HELD seats to AVAILABLE
COMMIT
```

### 5.6 Payment retry

Allowed only while `PENDING_PAYMENT` and `holdExpiresAt > now`; inserts a new `Payment` with a new `tranId`. The booking, seats, and hold are unchanged.

### 5.7 Payment replay

Unique `dedupeKey` on `payment_events`; a duplicate insert fails and the handler returns 200 without touching the booking.

---

## 6. Prisma / MongoDB Notes

- `prisma generate` per service; generated clients are never committed.
- `prisma db push` per service (Prisma Migrate does not support MongoDB).
- Better Auth's schema is generated by its CLI into `apps/auth-service/prisma/schema.prisma`.
- Interactive transactions require a replica set; Atlas provides it, and local dev uses a single-node replica set.
- No raw driver usage in application code; Better Auth uses Prisma through its adapter.
- Partial unique and TTL indexes are deployed by reviewed scripts (`docs/04` §6.1).

---

## 7. Retention and PII

| Data | Retention | Notes |
|---|---|---|
| `user`, `session`, `account` | Account lifetime; sessions expire in 24 h | Delete sessions on revoke |
| `bookings`, `passengers`, `tickets`, `payments` | 5 years | Financial/tax retention |
| `payment_events` | 180 days | TTL on `expireAt` |
| `email_notifications` | 30 days | TTL; no body PII in logs |
| `audit_logs` | 5 years | Append-only; TTL on `expireAt` |
| `job_locks` | Ephemeral | TTL on `expiresAt` |

PII: phone and NID are masked in logs; NID is visible only to the owning passenger and admins, and masked for operators. Card data never enters the system.

---

## 8. Data Decisions

| ID | Decision | Status |
|---|---|---|
| DB-1 | MongoDB Atlas with Prisma for every service | Approved |
| DB-2 | One logical database per service | Approved (2026-12-04) |
| DB-3 | `Route` + `Schedule` + separate `Passenger`/`Ticket`/`EmailNotification` | Approved |
| DB-4 | Booking-side `trip_inventory` snapshot created by the publish saga | Approved (2026-12-04) |
| DB-5 | Better Auth collections replace custom users/sessions; `tokenVersion` removed | Approved (2026-12-04) |
| DB-6 | No cross-database relations; IDs only | Approved (2026-12-04) |
| DB-7 | Partial unique and TTL indexes via reviewed scripts | Approved |
| DB-8 | 5-year retention for bookings/payments/audit | Approved |
