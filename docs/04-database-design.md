# 04 — Database Design (Prisma + MongoDB Atlas)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 2.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`

> This document is the authoritative field-level database design for the MVP. Each service owns one logical MongoDB database and one Prisma schema. There are **no cross-database relations, joins, or transactions**. The data-access layer is **Prisma ORM** with the MongoDB connector; Better Auth uses the same Prisma Client through its Prisma adapter (`provider: "mongodb"`). No additional ORM/ODM and no raw driver access in application code.

> **Migration note (v2.0):** the previous 14-collection single database is replaced by five service databases. Field names and enum values survive where the entity survives. `tokenVersion` is removed; Better Auth's `session` collection is the revocation mechanism. A booking-side `trip_inventory` snapshot is added so booking transactions never cross services.

---

## 1. Scope and Conventions

### 1.1 BSON / Prisma type conventions

| Concept | Prisma type | Notes |
|---|---|---|
| Identifier | `String @id @default(auto()) @map("_id") @db.ObjectId` | Better Auth models follow the same mapping |
| Foreign identifier | `String @db.ObjectId` | Inside one DB: add a relation. Across DBs: never |
| Money | `Int` | Integer BDT taka, no decimals |
| Currency | `String` | Always `"BDT"` |
| Time | `DateTime` | Stored UTC |
| Enum | Prisma `enum` | Uppercase values |
| Free-form payload | `Json` | Sanitized before storage |
| Embedded config | Composite `type` | `RouteStop`, `CoachConfig` |

### 1.2 Enumerations

```prisma
enum Role { PASSENGER OPERATOR ADMIN }
enum OperatorStatus { NONE PENDING APPROVED REJECTED SUSPENDED }
enum ScheduleStatus { DRAFT PUBLISHED CANCELLED COMPLETED }
enum InventoryState { OPEN CLOSED }
enum SeatStatus { AVAILABLE HELD BOOKED }
enum BookingStatus { PENDING_PAYMENT CONFIRMED EXPIRED FAILED }
enum PaymentStatus { INITIATED SUCCESS FAILED CANCELLED }
enum TicketStatus { ISSUED VOID USED }
enum EmailStatus { QUEUED SENT FAILED SKIPPED }
enum EmailType { BOOKING_CONFIRMED PAYMENT_FAILED OPERATOR_APPROVED }
enum PaymentEventType { IPN SUCCESS FAIL CANCEL }
enum AuditEntityType { USER STATION TRAIN ROUTE SCHEDULE BOOKING PAYMENT }
```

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
             ▲                        ▲                               ├─ ticket        │
             │ operatorId              │ trainId/routeId               ├─ payment ── payment_event
             └─────────────────────────┴───────────────────────────────┘
                                                                       audit_logs ◄── (id only, from all services)
```

Cross-database arrows are **ID references only**. They are validated at the boundary and are never Prisma relations.

---

## 4. Schemas

### 4.1 `railway_auth` — `auth-service`

Better Auth generates this schema with its CLI (`npx @better-auth/cli@latest generate`). The `role`, `operatorStatus`, `companyName`, `phone`, and `isActive` fields are the declared `additionalFields` and must be preserved.

```prisma
datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL") // railway_auth
}

generator client { provider = "prisma-client-js" }

model User {
  id             String         @id @default(auto()) @map("_id") @db.ObjectId
  name           String
  email          String         @unique
  emailVerified  Boolean        @default(false)
  image          String?
  role           Role           @default(PASSENGER)
  operatorStatus OperatorStatus @default(NONE)
  companyName    String?
  phone          String?
  isActive       Boolean        @default(true)
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt

  sessions Session[]
  accounts Account[]

  @@index([role, operatorStatus])
  @@index([isActive])
  @@map("user")
}

model Session {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  token     String   @unique
  userId    String   @db.ObjectId
  expiresAt DateTime
  ipAddress String?
  userAgent String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
  @@map("session")
}

model Account {
  id                    String    @id @default(auto()) @map("_id") @db.ObjectId
  userId                String    @db.ObjectId
  accountId             String
  providerId            String
  password              String?
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([providerId, accountId])
  @@index([userId])
  @@map("account")
}

model Verification {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([identifier])
  @@map("verification")
}
```

Rules:

- `User.email` is unique and compared case-insensitively by Better Auth.
- `Session.expiresAt = createdAt + 24 h`; there is no sliding refresh (`disableSessionRefresh: true`).
- Deleting a session is the only revocation mechanism. Admin deactivation, suspension, and role changes delete all sessions for the user in one transaction with the user update.
- `Account.password` is the Better Auth hash. It is never selected by any API response.
- `Verification` is unused while email verification is disabled.

### 4.2 `railway_catalog` — `catalog-service`

```prisma
datasource db { provider = "mongodb" url = env("DATABASE_URL") } // railway_catalog
generator client { provider = "prisma-client-js" }

type RouteStop {
  stationId              String @db.ObjectId
  sequence               Int
  arrivalOffsetMinutes   Int
  departureOffsetMinutes Int
}

model Station {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  code      String   @unique
  name      String
  city      String
  isActive  Boolean  @default(true)
  createdBy String   @db.ObjectId // auth user id, no relation
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  originRoutes      Route[] @relation("RouteOrigin")
  destinationRoutes Route[] @relation("RouteDestination")

  @@index([isActive])
  @@map("stations")
}

model Train {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  operatorId String   @db.ObjectId // auth user id, no relation
  code       String
  name       String
  totalSeats Int
  isActive   Boolean  @default(true)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([operatorId, code])
  @@index([operatorId])
  @@index([operatorId, isActive])
  @@map("trains")
}

model Route {
  id                   String   @id @default(auto()) @map("_id") @db.ObjectId
  operatorId           String   @db.ObjectId
  code                 String
  name                 String
  originStationId      String   @db.ObjectId
  destinationStationId String   @db.ObjectId
  stops                RouteStop[]
  distanceKm           Int?
  isActive             Boolean  @default(true)
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt

  originStation      Station @relation("RouteOrigin", fields: [originStationId], references: [id])
  destinationStation Station @relation("RouteDestination", fields: [destinationStationId], references: [id])

  @@unique([operatorId, code])
  @@index([originStationId, destinationStationId, isActive])
  @@index([operatorId, isActive])
  @@map("routes")
}
```

Rules:

- Station codes are uppercase and unique.
- Train `totalSeats` is 1–65 and must equal the sum of the coach seat counts of any schedule that uses it.
- A route's first stop is its origin and its last stop is its destination; offsets are non-decreasing.
- `stops[].stationId` values are validated against `stations` before save (no relation is declared for array elements).

### 4.3 `railway_trip` — `trip-service`

```prisma
datasource db { provider = "mongodb" url = env("DATABASE_URL") } // railway_trip
generator client { provider = "prisma-client-js" }

enum ScheduleStatus { DRAFT PUBLISHED CANCELLED COMPLETED }

type CoachConfig {
  code             String
  travelClass      String
  fare             Int
  seatCount        Int
  seatOrdinalStart Int
}

model Schedule {
  id                       String         @id @default(auto()) @map("_id") @db.ObjectId
  operatorId               String         @db.ObjectId // auth user id
  operatorCompanyName      String         // snapshot for search display; falls back to user name
  trainId                  String         @db.ObjectId // catalog train id
  trainCode                String         // snapshot for search display
  trainName                String         // snapshot for search display
  routeId                  String         @db.ObjectId // catalog route id
  routeCode                String         // snapshot for trip detail display
  routeName                String         // snapshot for trip detail display
  originStationId          String         @db.ObjectId // catalog station id
  destinationStationId     String         @db.ObjectId // catalog station id
  originStationName        String         // snapshot for search display
  destinationStationName   String         // snapshot for search display
  originStationCity        String         // snapshot for trip detail display
  destinationStationCity   String         // snapshot for trip detail display
  departureAt              DateTime
  arrivalAt                DateTime
  status                   ScheduleStatus @default(DRAFT)
  seatCount                Int
  coaches                  CoachConfig[]
  publishedAt              DateTime?
  createdAt                DateTime       @default(now())
  updatedAt                DateTime       @updatedAt

  @@unique([trainId, routeId, departureAt])
  @@index([routeId, departureAt])
  @@index([trainId, departureAt])
  @@index([operatorId, departureAt])
  @@index([originStationId, destinationStationId, status, departureAt])
  @@index([status, departureAt])
  @@map("schedules")
}
```

Rules:

- `arrivalAt > departureAt`.
- `seatCount = Σ coaches[].seatCount` and `seatCount ≤ 65`.
- `coaches[].code` is unique within the schedule; `seatOrdinalStart` values are contiguous.
- `status` transitions: `DRAFT → PUBLISHED → CANCELLED | COMPLETED`. `PUBLISHED` requires a successful inventory call.
- Station, train, route, and operator display names are snapshots so search and trip detail need no catalog hop; IDs remain canonical.
- After `PUBLISHED`, coaches, fares, stations, times, and display-name snapshots are immutable.

### 4.4 `railway_booking` — `booking-service`

```prisma
datasource db { provider = "mongodb" url = env("DATABASE_URL") } // railway_booking
generator client { provider = "prisma-client-js" }

enum InventoryState { OPEN CLOSED }
enum SeatStatus { AVAILABLE HELD BOOKED }
enum BookingStatus { PENDING_PAYMENT CONFIRMED EXPIRED FAILED }
enum PaymentStatus { INITIATED SUCCESS FAILED CANCELLED }
enum TicketStatus { ISSUED VOID USED }
enum EmailStatus { QUEUED SENT FAILED SKIPPED }
enum EmailType { BOOKING_CONFIRMED PAYMENT_FAILED OPERATOR_APPROVED }
enum PaymentEventType { IPN SUCCESS FAIL CANCEL }

type CoachConfig {
  code             String
  travelClass      String
  fare             Int
  seatCount        Int
  seatOrdinalStart Int
}

model TripInventory {
  id                   String         @id @default(auto()) @map("_id") @db.ObjectId
  tripId               String         @unique @db.ObjectId // trip-service schedule id
  operatorId           String         @db.ObjectId       // auth user id
  trainId              String         @db.ObjectId       // catalog train id
  originStationId      String         @db.ObjectId
  destinationStationId String         @db.ObjectId
  departureAt          DateTime
  arrivalAt            DateTime
  coaches              CoachConfig[]
  seatCount            Int
  state                InventoryState @default(OPEN)
  snapshotVersion      Int            @default(1)
  createdAt            DateTime       @default(now())
  updatedAt            DateTime       @updatedAt

  @@index([state, departureAt])
  @@map("trip_inventory")
}

model Booking {
  id             String        @id @default(auto()) @map("_id") @db.ObjectId
  pnr            String        @unique
  userId         String        @db.ObjectId // auth user id
  scheduleId     String        @db.ObjectId // trip id
  operatorId     String        @db.ObjectId
  status         BookingStatus
  totalAmount    Int
  currency       String
  seatCount      Int
  holdExpiresAt  DateTime
  idempotencyKey String
  confirmedAt    DateTime?
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  seats        Seat[]
  passengers   Passenger[]
  tickets      Ticket[]
  payments     Payment[]
  notifications EmailNotification[]

  @@unique([userId, idempotencyKey])
  @@index([userId, createdAt])
  @@index([status, holdExpiresAt])
  @@index([scheduleId])
  @@index([operatorId, createdAt])
  @@index([idempotencyKey])
  @@map("bookings")
}

model Seat {
  id            String     @id @default(auto()) @map("_id") @db.ObjectId
  scheduleId    String     @db.ObjectId // trip id
  trainId       String     @db.ObjectId // denormalized catalog id
  coachCode     String
  seatNumber    Int
  seatOrdinal   Int
  status        SeatStatus
  bookingId     String?    @db.ObjectId
  holdExpiresAt DateTime?
  updatedAt     DateTime   @updatedAt

  booking    Booking?    @relation(fields: [bookingId], references: [id])
  passengers Passenger[]

  @@unique([scheduleId, seatOrdinal])
  @@unique([scheduleId, coachCode, seatNumber])
  @@index([scheduleId, status])
  @@index([bookingId, status])
  @@index([status, holdExpiresAt])
  @@map("seats")
}

model Passenger {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  bookingId  String   @db.ObjectId
  scheduleId String   @db.ObjectId
  seatId     String   @db.ObjectId
  coachCode  String
  seatNumber Int
  name       String
  phone      String
  nid        String?
  fare       Int
  active     Boolean
  ticketId   String?  @db.ObjectId
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  booking Booking @relation(fields: [bookingId], references: [id])
  seat    Seat    @relation(fields: [seatId], references: [id])

  @@index([bookingId])
  @@index([scheduleId])
  @@index([seatId])
  @@index([ticketId])
  @@map("passengers")
}

model Ticket {
  id           String       @id @default(auto()) @map("_id") @db.ObjectId
  ticketNumber String       @unique
  bookingId    String       @db.ObjectId
  passengerId  String       @db.ObjectId
  scheduleId   String       @db.ObjectId
  seatId       String       @db.ObjectId
  status       TicketStatus
  issuedAt     DateTime
  qrPayload    String
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  booking    Booking   @relation(fields: [bookingId], references: [id])
  passenger  Passenger @relation(fields: [passengerId], references: [id])

  @@index([bookingId])
  @@index([scheduleId, status])
  @@index([passengerId, status])
  @@map("tickets")
}

model Payment {
  id            String        @id @default(auto()) @map("_id") @db.ObjectId
  bookingId     String        @db.ObjectId
  tranId        String        @unique
  valId         String?
  amount        Int
  currency      String
  status        PaymentStatus
  gatewayStatus String?
  needsReview   Boolean       @default(false)
  validatedAt   DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  booking Booking        @relation(fields: [bookingId], references: [id])
  events  PaymentEvent[]

  @@index([bookingId, createdAt])
  @@index([status, createdAt])
  @@map("payments")
}

model PaymentEvent {
  id        String           @id @default(auto()) @map("_id") @db.ObjectId
  paymentId String?          @db.ObjectId
  dedupeKey String           @unique
  tranId    String
  eventType PaymentEventType
  payload   Json
  verified  Boolean
  outcome   String
  createdAt DateTime         @default(now())
  expireAt  DateTime

  payment Payment? @relation(fields: [paymentId], references: [id])

  @@index([tranId])
  @@index([expireAt])
  @@map("payment_events")
}

model EmailNotification {
  id                String      @id @default(auto()) @map("_id") @db.ObjectId
  userId            String?     @db.ObjectId
  bookingId         String?     @db.ObjectId
  type              EmailType
  recipient         String
  subject           String
  templateKey       String
  payload           Json
  status            EmailStatus @default(QUEUED)
  attempts          Int         @default(0)
  lastError         String?
  providerMessageId String?
  dedupeKey         String      @unique
  createdAt         DateTime    @default(now())
  sentAt            DateTime?
  expireAt          DateTime

  booking Booking? @relation(fields: [bookingId], references: [id])

  @@index([status, createdAt])
  @@index([bookingId])
  @@index([userId, createdAt])
  @@index([expireAt])
  @@map("email_notifications")
}

model JobLock {
  id        String   @id @map("_id")
  owner     String
  expiresAt DateTime
  updatedAt DateTime @updatedAt

  @@index([expiresAt])
  @@map("job_locks")
}
```

Rules:

- `Booking.scheduleId` and `Seat.scheduleId` are trip IDs; they are **not** related to `TripInventory` because the inventory is keyed by `tripId` and the relation would add no integrity the service does not already enforce in its transaction.
- `Booking.userId` and `Booking.operatorId` are auth IDs without relations.
- `Passenger.ticketId` is a snapshot; the canonical link is `Ticket.passengerId`.
- There is no availability counter. Availability is `count(seats where scheduleId and status = AVAILABLE)`.
- `Seat.bookingId` is `null` whenever the seat is `AVAILABLE`.
- Every seat mutation happens inside a transaction that also mutates the parent booking (or the inventory close).

### 4.5 `railway_audit` — `audit-service`

```prisma
datasource db { provider = "mongodb" url = env("DATABASE_URL") } // railway_audit
generator client { provider = "prisma-client-js" }

enum Role { PASSENGER OPERATOR ADMIN }
enum AuditEntityType { USER STATION TRAIN ROUTE SCHEDULE BOOKING PAYMENT }

model AuditLog {
  id         String          @id @default(auto()) @map("_id") @db.ObjectId
  actorId    String?         @db.ObjectId
  actorRole  Role
  action     String
  entityType AuditEntityType
  entityId   String          @db.ObjectId
  before     Json?
  after      Json?
  ip         String?
  createdAt  DateTime        @default(now())
  expireAt   DateTime

  @@index([entityType, entityId, createdAt])
  @@index([actorId, createdAt])
  @@index([expireAt])
  @@map("audit_logs")
}
```

Audit documents are append-only: the service exposes no update or delete operation. `expireAt` is `createdAt + 5 years`.

---

## 5. Cross-Service References

| Field | Owner | Target | Validated by | Failure behaviour |
|---|---|---|---|---|
| `trains.operatorId` | catalog | `user.id` | Gateway identity | 403 |
| `routes.operatorId` | catalog | `user.id` | Gateway identity | 403 |
| `stations.createdBy` | catalog | `user.id` | Gateway identity | 403 |
| `schedules.operatorId`, `trainId`, `routeId`, `originStationId`, `destinationStationId` | trip | auth / catalog | `GET /internal/v1/ownership` and `GET /internal/v1/stations` at create time | 400/403; no write |
| `trip_inventory.tripId`, `operatorId`, station IDs | booking | trip / auth / catalog | Publish payload | 400; no write |
| `bookings.userId` | booking | auth | Gateway identity | 401 |
| `bookings.operatorId` | booking | auth (copied) | Inventory snapshot | — |
| `audit_logs.actorId`, `entityId` | audit | any | Emitting service | Accepted as given; audit is not a gate |

Reference resolution is cached in-process (10 s) where it is read-only and non-critical. No cached reference may be used to authorize a mutation; authorization always uses the gateway identity and the locally owned ownership fields.

---

## 6. Unique and Compound Indexes

Prisma-managed:

| Collection | Index | Purpose |
|---|---|---|
| `user` | `email` unique | Login identity |
| `user` | `(role, operatorStatus)` | Admin operator queue |
| `session` | `token` unique | Session lookup |
| `session` | `userId`, `expiresAt` | Revocation and cleanup |
| `account` | `(providerId, accountId)` unique | Credential provider identity |
| `stations` | `code` unique | Station code |
| `trains` | `(operatorId, code)` unique | Operator-scoped code |
| `routes` | `(operatorId, code)` unique | Operator-scoped code |
| `routes` | `(originStationId, destinationStationId, isActive)` | Route lookup |
| `schedules` | `(trainId, routeId, departureAt)` unique | No duplicate departure |
| `schedules` | `(originStationId, destinationStationId, status, departureAt)` | Search |
| `trip_inventory` | `tripId` unique | One inventory per trip |
| `trip_inventory` | `(state, departureAt)` | Open inventory scans |
| `bookings` | `pnr` unique | PNR |
| `bookings` | `(userId, idempotencyKey)` unique | Idempotent booking |
| `bookings` | `(status, holdExpiresAt)` | Expiry worker |
| `bookings` | `(scheduleId)`, `(operatorId, createdAt)` | Trip and operator reads |
| `seats` | `(scheduleId, seatOrdinal)` unique | Seat identity |
| `seats` | `(scheduleId, coachCode, seatNumber)` unique | Coach-scoped seat identity |
| `seats` | `(scheduleId, status)`, `(bookingId, status)`, `(status, holdExpiresAt)` | Availability and expiry |
| `passengers` | `(bookingId)` | Manifest reads |
| `tickets` | `ticketNumber` unique | Ticket lookup |
| `tickets` | `(scheduleId, status)` | Operator ticket reads |
| `payments` | `tranId` unique | Gateway transaction |
| `payments` | `(bookingId, createdAt)`, `(status, createdAt)` | Payment history/reconciliation |
| `payment_events` | `dedupeKey` unique | Replay protection |
| `payment_events` | `tranId` | Event lookup |
| `email_notifications` | `dedupeKey` unique | No duplicate email |
| `audit_logs` | `(entityType, entityId, createdAt)` | Entity history |
| `audit_logs` | `(actorId, createdAt)` | Actor history |

### 6.1 Prisma/MongoDB index notes

- Prisma cannot express **partial** unique indexes or **TTL** indexes. They are created by reviewed scripts and verified after deploy.

| Index | Collection | Definition | Why |
|---|---|---|---|
| Partial unique | `passengers` | `{ seatId: 1 }`, `partialFilterExpression: { active: true }` | One active passenger per seat |
| Partial unique | `tickets` | `{ passengerId: 1 }`, `partialFilterExpression: { status: "ISSUED" }` | One issued ticket per passenger |
| TTL | `payment_events` | `{ expireAt: 1 }`, `expireAfterSeconds: 0` | 180-day retention |
| TTL | `email_notifications` | `{ expireAt: 1 }`, `expireAfterSeconds: 0` | 30-day retention |
| TTL | `audit_logs` | `{ expireAt: 1 }`, `expireAfterSeconds: 0` | 5-year retention |
| TTL | `job_locks` | `{ expiresAt: 1 }`, `expireAfterSeconds: 0` | Dead lease cleanup |
| TTL | `session` | `{ expiresAt: 1 }`, `expireAfterSeconds: 0` | Expired session cleanup (Better Auth also deletes on read) |

- Indexes are applied per service with `prisma db push`; the script runs after it and must be idempotent.
- The `session` TTL is safe because Better Auth also checks `expiresAt` on read.

---

## 7. Validation Rules

### 7.1 Schema and service validation

| Entity | Rule |
|---|---|
| `User` | `email` valid and unique; `name` 2–120; `phone` optional E.164-ish; `role` and `operatorStatus` server-set only |
| `Station` | `code` `^[A-Z]{2,8}$`; `name` 2–120; `city` 2–80 |
| `Train` | `code` `^[A-Z0-9-]{2,12}$`; `totalSeats` 1–65 |
| `Route` | 2–30 stops; sequence contiguous from 1; offsets non-decreasing; first/last stations match origin/destination |
| `Schedule` | `arrivalAt > departureAt`; `seatCount = Σ coaches`; `seatCount ≤ 65`; one coach code per schedule; fares 1–100000 |
| `TripInventory` | `seatCount = Σ coaches`; `tripId` unique; state transitions `OPEN → CLOSED` only |
| `Booking` | 1–6 seats; manifest count equals seat count; total equals Σ fares; `holdExpiresAt = createdAt + 10 min` |
| `Passenger` | `name` 2–120; `phone` 11–15 digits; `nid` 10–17 alphanumeric when present |
| `Payment` | amount equals booking total; currency `BDT`; `tranId` unique |
| `AuditLog` | `action` from the allowlist; payloads redacted |

### 7.2 Cross-document rules enforced by services

- A booking only references seats of the same `scheduleId`.
- A seat claim is valid only while the inventory is `OPEN` and `departureAt > now`.
- Confirmation requires `holdExpiresAt > now` at the moment of the conditional update.
- Closing an inventory requires zero `CONFIRMED` bookings for that trip.
- A `PUBLISHED` schedule cannot change coaches, fares, stations, or times.
- Operator reads are scoped by the `operatorId` recorded on the booking.

### 7.3 Maximum 65 seats

`totalSeats`, `seatCount`, and the sum of `coaches[].seatCount` are all capped at 65. The catalog service rejects a train above 65; the trip service rejects a schedule whose coaches exceed 65; the booking service rejects an inventory snapshot above 65 (defence in depth).

---

## 8. Atomic Booking Operations

Algorithms are specified in `docs/03-data-model.md` §5. This section fixes the exact predicates.

### 8.1 Hold seats and create booking

```
updateMany(
  where: { scheduleId, id: { in: seatIds }, status: AVAILABLE },
  data:  { status: HELD, bookingId, holdExpiresAt }
)
```

The booking document is inserted in the same transaction; `count !== seatIds.length` rolls back with `409 SEAT_TAKEN`.

### 8.2 Confirm payment and issue tickets

```
updateMany(where: { id: paymentId, status: INITIATED }, data: { status: SUCCESS, validatedAt })
updateMany(where: { id: bookingId, status: PENDING_PAYMENT, holdExpiresAt: { gt: now } },
           data: { status: CONFIRMED, confirmedAt: now })
updateMany(where: { bookingId, status: HELD }, data: { status: BOOKED, holdExpiresAt: null })
```

Each `updateMany` result is checked; a zero booking count routes to the late-payment path and no seat changes.

### 8.3 Expire holds

```
updateMany(where: { status: PENDING_PAYMENT, holdExpiresAt: { lte: now } }, data: { status: EXPIRED })
updateMany(where: { bookingId, status: HELD }, data: { status: AVAILABLE, bookingId: null, holdExpiresAt: null })
```

### 8.4 Close inventory

```
exists booking { scheduleId: tripId, status: CONFIRMED }  → 409, rollback
update trip_inventory { state: CLOSED }
updateMany(bookings { scheduleId, status: PENDING_PAYMENT } → EXPIRED)
updateMany(seats { scheduleId, status: HELD } → AVAILABLE)
```

### 8.5 Payment retry

Insert-only; `PENDING_PAYMENT` and `holdExpiresAt > now` are re-checked in the transaction. No seat mutation.

### 8.6 Payment replay

`payment_events.dedupeKey` unique; a duplicate key returns 200 with the stored outcome.

---

## 9. Transaction Requirements

| Operation | Service | Collections touched | Requirement |
|---|---|---|---|
| Create inventory | booking | `trip_inventory`, `seats` | One transaction; idempotent upsert |
| Hold seats | booking | `trip_inventory` (read), `bookings`, `seats` | One transaction; no cross-service call |
| Confirm | booking | `payments`, `bookings`, `seats`, `passengers`, `tickets` | One transaction |
| Expire | booking | `bookings`, `seats` | One transaction per booking |
| Close inventory | booking | `trip_inventory`, `bookings`, `seats` | One transaction |
| Session revoke | auth | `user`, `session` | One transaction |
| Audit write | audit | `audit_logs` | Single insert; after commit |

Replica set required. `P2034` retried up to 3 times with backoff; `P2002` mapped to 409. Transactions never wait on another service: any lookups happen before the transaction starts, except reads from the same database.

---

## 10. Data Retention

| Data | Retention | Mechanism |
|---|---|---|
| `session` | 24 h absolute | TTL on `expiresAt` + read check |
| `bookings`, `passengers`, `tickets`, `payments` | 5 years | Application archival (post-MVP job) |
| `payment_events` | 180 days | TTL on `expireAt` |
| `email_notifications` | 30 days | TTL on `expireAt` |
| `audit_logs` | 5 years | TTL on `expireAt` |
| `job_locks` | Lease duration | TTL on `expiresAt` |

---

## 11. Operational Notes

1. `prisma generate` runs per service during build; generated clients are never committed.
2. `prisma db push` is applied per service, auth first, then catalog, trip, booking, audit.
3. Run the reviewed TTL/partial-index script after each `db push`; it is idempotent and verified by a smoke query.
4. Local development uses a single-node replica set (`rs.initiate()`), never a standalone server.
5. Test suites use `MongoMemoryReplSet` per service; contract tests assert the internal DTOs in `packages/contracts`.
6. Database users: one per service, scoped to its own database. The auth database user owns only `railway_auth`; schema pushes use the service credential so indexes are created in the correct database.
7. Never point two services at the same `DATABASE_URL`; a startup assertion compares the configured database name with the expected service database.
8. Atlas alerts cover connections, CPU, disk, and replication lag.

---

## 12. Assumptions and Open Decisions

| ID | Item | Status |
|---|---|---|
| DB-A1 | One Atlas cluster with five logical databases is acceptable for the MVP cost profile | Assumed |
| DB-A2 | `trip_inventory` snapshots are acceptable because published schedules are immutable | Approved |
| DB-A3 | Station name snapshots on `schedules` may be stale after a station rename | Accepted trade-off |
| DB-A4 | Better Auth's generated schema is the source for auth collections; only `additionalFields` are hand-declared | Approved |
| DB-A5 | A gateway-side 10 s session cache is the revocation bound (AC-20) | Approved |
| DB-Q1 | Whether to split `booking-service` further (tickets, payments) | Rejected for MVP — would break confirmation atomicity |
