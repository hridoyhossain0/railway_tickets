# 02 — Architecture Design (MVP)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 3.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/03-data-model.md`, `docs/04-database-design.md`, `docs/05-api-specification.md`

> **Terminology:** the SRS says "schedule" for a bookable departure; the REST resource and UI use `/trips`; the data model names that entity `Schedule` (AD-2). They refer to the same concept.
>
> **Change note (v3.0, 2026-12-04):** the backend moved from a modular monolith with custom JWT auth to **microservices behind one gateway** with **Better Auth database sessions**. This document is the single architecture reference; the field-level impact is in `docs/03`–`docs/04`.

---

## 1. Architecture Principles

- **Services by transaction boundary, not by noun.** A service is defined by the data it can mutate atomically. Booking, seat, ticket, and payment state share one service database because confirmation must be one transaction.
- **Database per service.** One logical MongoDB database per service on a shared Atlas cluster. No service reads another service's collections.
- **No distributed transactions.** Multi-document transactions are always inside one service. Cross-service steps are idempotent orchestration with explicit compensation.
- **Layered flow inside every service:** route → controller → service → repository (Prisma). Business logic and ownership checks live in services, never in controllers.
- **One external entry point.** The gateway owns CORS, cookies, rate limits, request IDs, and authentication; services trust only gateway-signed identity.
- **Single data-access layer per service:** Prisma Client. No second ORM/ODM and no direct `mongodb` driver usage (Better Auth itself is configured with the Prisma adapter).
- **Contract-first:** Zod validates every boundary (external and internal); `docs/openapi.yaml` is authored spec-first.
- **MVP-simple infrastructure:** no message broker, no service mesh, no Kubernetes. Static service URLs from environment variables and synchronous REST.
- **Strict TypeScript** in every app and package; `noImplicitAny` on.

---

## 2. System Context

```mermaid
flowchart TB
    subgraph Clients["Clients"]
        Browser["Browser: Next.js UI"]
    end

    subgraph Web["apps/web — Next.js on Vercel"]
        Next["App Router: server components for reads,<br/>client components for seat selection"]
    end

    subgraph Edge["apps/gateway — Express (Docker)"]
        GW["Routing · CORS · rate limit · requestId<br/>Better Auth session resolution<br/>identity header signing"]
    end

    subgraph Services["Backend microservices (Docker, private network)"]
        Auth["auth-service<br/>Better Auth + users"]
        Catalog["catalog-service<br/>stations · trains · routes"]
        Trip["trip-service<br/>schedules · search"]
        Booking["booking-service<br/>inventory · bookings · seats<br/>passengers · tickets · payments"]
        Audit["audit-service<br/>audit log"]
        Worker["booking worker<br/>hold expiry · email outbox"]
    end

    subgraph Data["MongoDB Atlas (one cluster, one DB per service)"]
        DBAuth[("railway_auth")]
        DBCat[("railway_catalog")]
        DBTrip[("railway_trip")]
        DBBook[("railway_booking")]
        DBAudit[("railway_audit")]
    end

    SSL["SSLCommerz<br/>hosted checkout + IPN"]
    Email["Email port<br/>Noop adapter"]

    Browser -->|HTTPS| Next
    Next -->|"REST JSON + session cookie"| GW
    GW -->|"signed identity headers"| Auth
    GW --> Catalog
    GW --> Trip
    GW --> Booking
    GW --> Audit
    Auth --> DBAuth
    Catalog --> DBCat
    Trip --> DBTrip
    Booking --> DBBook
    Audit --> DBAudit
    Trip -->|"availability (batch)"| Booking
    Trip -->|"train/route validation"| Catalog
    Booking -->|"audit (best effort)"| Audit
    Catalog -->|"audit (best effort)"| Audit
    Auth -->|"audit (best effort)"| Audit
    Booking -->|"create session, verify IPN"| SSL
    SSL -->|"IPN + browser redirects"| GW
    Booking -->|"EmailSender port"| Email
    Worker --> DBBook
```

**Trust boundaries**

- The browser is untrusted. The session cookie is httpOnly and never read by JavaScript.
- SSLCommerz callbacks are untrusted until server-side validation.
- Only the gateway is internet-facing. Services accept traffic only from the gateway or from a peer service holding a valid service token.
- The gateway is the only component that talks to `auth-service` for session resolution; downstream services never see the raw session cookie.

---

## 3. Service Catalog

| Service | Deployable | Owns (writes) | Database | Public path prefix |
|---|---|---|---|---|
| `gateway` | `apps/gateway` | Nothing (routing only) | — | all of `/api` |
| `auth-service` | `apps/auth-service` | `user`, `session`, `account`, `verification`, profile, roles, operator approval | `railway_auth` | `/api/auth/*`, `/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/admin/users*`, `/api/v1/admin/operators*` |
| `catalog-service` | `apps/catalog-service` | `stations`, `trains`, `routes` | `railway_catalog` | `/api/v1/stations*`, `/api/v1/trains*`, `/api/v1/routes*` |
| `trip-service` | `apps/trip-service` | `schedules` | `railway_trip` | `/api/v1/trips*` (except seats) |
| `booking-service` | `apps/booking-service` | `trip_inventory`, `bookings`, `seats`, `passengers`, `tickets`, `payments`, `payment_events`, `email_notifications`, `job_locks` | `railway_booking` | `/api/v1/trips/{id}/seats`, `/api/v1/bookings*`, `/api/v1/payments*`, `/api/v1/tickets*`, `/api/v1/operator/bookings`, `/api/v1/admin/bookings`, `/api/v1/admin/payments` |
| `audit-service` | `apps/audit-service` | `audit_logs` | `railway_audit` | `/api/v1/admin/audit-logs` |

Rules:

1. A service may write only its own database. Cross-service state is read through an internal API call.
2. A service may never import another service's Prisma client, schema, or types beyond `packages/contracts`.
3. Ownership checks run in the owning service (`schedule.operatorId === user.id`, `booking.userId === user.id`).
4. If a change requires two services to mutate state, it is an orchestrated saga with idempotency keys and compensation — never a shared transaction.
5. `packages/service-kit` provides bootstrap, config, Prisma factory, logger, error handler, health routes, and internal-auth middleware. It contains no business logic.

---

## 4. Repository Layout

```
railway_tickets/
  apps/
    web/                    # Next.js + TypeScript (Vercel)
    gateway/                # Express edge router (Docker)
      src/                  # routing table, session resolver, rate limit, proxy
    auth-service/           # Express + Better Auth
      src/                  # auth.ts, users, admin operators, audit client
      prisma/schema.prisma  # railway_auth
    catalog-service/        # Express + Prisma
      src/                  # stations, trains, routes
      prisma/schema.prisma  # railway_catalog
    trip-service/           # Express + Prisma
      src/                  # schedules, search, publish/cancel orchestration
      prisma/schema.prisma  # railway_trip
    booking-service/        # Express + Prisma + worker
      src/                  # bookings, seats, payments, tickets, worker
      prisma/schema.prisma  # railway_booking
    audit-service/          # Express + Prisma
      src/                  # append-only audit
      prisma/schema.prisma  # railway_audit
  packages/
    contracts/              # shared Zod schemas + DTO types (external + internal)
    service-kit/            # service bootstrap, Prisma factory, logger, errors, internal auth
  scripts/                  # reviewed partial/TTL index + seed scripts
  docs/
    01-requirements.md
    02-architecture.md
    03-data-model.md
    04-database-design.md
    05-api-specification.md
    openapi.yaml
  docker-compose.yml        # local: Atlas-compatible replica set + all services
  AGENTS.md
```

`packages/contracts` holds request/response schemas used by the API, the gateway, the services, and the frontend. It must not contain business logic.

---

## 5. Request Pipeline and Identity

```
client → gateway:
  requestId → helmet → CORS allowlist → body limit
  → rate limit → session resolve (auth-service) → identity sign
  → proxy to owning service

service:
  verify service token + identity signature
  → role guard → Zod validation → controller → service → Prisma
  → response envelope
                └── error handler → consistent JSON error
```

### 5.1 Gateway responsibilities

| Concern | Design |
|---|---|
| Routing | Static table: longest path prefix → service base URL from env; `/api/auth/*` always to `auth-service` |
| Authentication | Forwards cookies to `auth-service` `GET /internal/session`; 401 when no valid session |
| Session cache | GET/HEAD only, in-memory, 10 s, keyed by session-token hash; mutations always revalidate |
| Identity | Injects `X-User-Id`, `X-User-Role`, `X-Operator-Status`, `X-Session-Id`, `X-Identity-Ts`, `X-Identity-Signature` |
| Signature | `HMAC-SHA256(IDENTITY_SECRET, userId\nrole\noperatorStatus\nsessionId\nts)`; rejected when older than 60 s |
| Rate limits | in-memory per instance: auth 10/min/IP, payments 20/min/user, global 120/min/IP (single gateway instance in MVP) |
| CORS | explicit web-origin allowlist, `credentials: true` |
| CSRF | `SameSite=Lax` plus `Origin`/`Referer` allowlist on mutations at the gateway |
| Observability | generates `X-Request-Id`, forwards it, logs method/path/status/duration/userId |

### 5.2 Internal call authentication

- Every service call carries `Authorization: Bearer <SERVICE_TOKEN>` and `X-Request-Id`.
- `SERVICE_TOKEN` is a per-environment shared secret rendered from the secret manager; services reject unknown or missing tokens with 401.
- Primary control is network isolation: services are not publicly addressable, only the gateway and peered services can reach them.
- Identity headers are accepted only together with a valid identity signature; a service never trusts a bare `X-User-Id`.

### 5.3 External API behavior

| Aspect | Design |
|---|---|
| Base | `/api/v1` through the gateway; Better Auth under `/api/auth`; `/health` and `/ready` outside versioning |
| Contract | `docs/openapi.yaml` is authored first; routes and Zod schemas must match it (contract tests) |
| Validation | Zod from `packages/contracts`; 400 with field-level `details` |
| Success | Canonical resource JSON; lists return `items`, `page`, `limit`, `total` |
| Errors | `{ "error": { "code", "message", "details?" }, "requestId" }` — except `/api/auth/*`, which returns Better Auth's own `{ message, code }` shape |
| Idempotency | `Idempotency-Key` required on `POST /bookings`; unique per passenger |
| Pagination | `page` / `limit`, max 100 |
| Cookies | httpOnly, `Secure`, `SameSite=Lax`, path `/`, name `rt.session_token` (`__Secure-rt.session_token` in production) |
| Payment flow | Backend returns a hosted checkout URL; only a verified IPN changes booking state |

---

## 6. Key Flows

### 6.1 Search

1. Gateway routes `GET /trips` to `trip-service`.
2. `trip-service` validates `origin`, `destination`, `date` (Asia/Dhaka window) and queries its own `schedules` for `PUBLISHED` departures after now. Station, train, and operator display names come from snapshots on the schedule, so no catalog hop is needed for rendering.
3. It calls `booking-service` `GET /internal/availability?tripIds=…` once for the page (batch, 2 s timeout, 10 s in-process cache).
4. It joins availability onto the schedules, drops trips with zero available seats, and returns sorted by departure.
5. If `booking-service` is unavailable the request returns `503 SERVICE_UNAVAILABLE` rather than reporting false availability. Search never writes.

### 6.2 Trip creation and publish (saga)

1. `trip-service` validates the operator owns the train and route by calling `catalog-service` `GET /internal/ownership?trainId=&routeId=` (returns owner IDs, active flags, and display names for the train and route).
2. The operator saves a `DRAFT` schedule in `railway_trip`. Coaches and fares are stored in the schedule document; station, train, and route display names come from `catalog-service`, the operator's company name (or user name as fallback) comes from `auth-service`, and all are copied into the schedule as snapshots.
3. `POST /trips/:id/publish` (operator/admin) starts the publish saga:
   - validate draft state, at least one coach, one seat, and a positive fare;
   - call `booking-service` `POST /internal/inventory` with an immutable snapshot `{ tripId, operatorId, trainId, originStationId, destinationStationId, departureAt, arrivalAt, coaches[] }` and idempotency key `publish:<tripId>:<version>`;
   - `booking-service` upserts the snapshot in `trip_inventory` and creates one `seats` document per coach seat in a single transaction (unique `scheduleId + seatOrdinal`);
   - on success `trip-service` sets `PUBLISHED` + `publishedAt`.
4. If step 3 fails, the schedule stays `DRAFT` and the call returns `503 SERVICE_UNAVAILABLE`; retry is safe because inventory creation is idempotent.
5. If the trip update fails after inventory exists, retrying the publish converges — the inventory upsert is a no-op and the status update completes. Orphan inventory for a never-published trip is deleted by `DELETE /internal/inventory/:tripId` when a draft is deleted.

### 6.3 Booking and seat hold

1. `POST /bookings` (passenger, `Idempotency-Key` required) goes to `booking-service`.
2. `booking-service` reads its own `trip_inventory` snapshot: trip must be `OPEN`, departure in the future, seats belong to the trip, coach fares come from the snapshot.
3. Validate 1–6 seats, manifest count equals seat count, and no existing `pending_payment` booking for this passenger and trip (A-8).
4. In **one Prisma transaction** on `railway_booking`:
   - re-read the inventory state (must still be `OPEN`);
   - create the booking (`PENDING_PAYMENT`, `holdExpiresAt = now + 10 min`, server-computed total);
   - `updateMany({ scheduleId, id in seatIds, status: AVAILABLE } → HELD)` with `bookingId` and `holdExpiresAt`;
   - if the claimed count differs, throw 409 and roll back.
5. Commit, then create the SSLCommerz session and return the gateway URL.
6. Retry `P2034` write conflicts up to 3 times with backoff.

The seat claim is the single source of truth against double-booking. No cross-service call participates in the transaction.

### 6.4 Payment and confirmation

1. `POST /bookings/:id/payments` (owner, retry allowed while `PENDING_PAYMENT` and the hold is valid) creates a `Payment` row with a unique `tranId` and returns a hosted checkout URL.
2. SSLCommerz redirects the browser to success/fail/cancel handlers; these are UX-only and never confirm a booking.
3. SSLCommerz posts an IPN to `POST /payments/ipn` through the gateway to `booking-service`.
4. `booking-service` validates the IPN server-side, compares `tran_id`, amount, and currency, and deduplicates by `dedupeKey`.
5. In one transaction: mark the payment successful, claim the booking (`PENDING_PAYMENT` → `CONFIRMED`, `holdExpiresAt > now`), move seats `HELD` → `BOOKED`, create `Passenger`-bound `Ticket` rows, and set the inventory `bookedCount`.
6. If the booking claim fails because it expired or was already processed, no seats change: mark the payment `needsReview` and audit an alert (late payment).

### 6.5 Hold expiry

- A worker inside `booking-service` runs every 60 s.
- It acquires a `JobLock` lease so overlapping instances cannot double-run.
- It finds `PENDING_PAYMENT` bookings with `holdExpiresAt <= now`, oldest first, batches of 100.
- Per booking, in one transaction: claim the status (`PENDING_PAYMENT` → `EXPIRED`); if claimed, release only that booking's `HELD` seats to `AVAILABLE`.
- The conditional update makes the job idempotent and safe against a simultaneous confirmation.

### 6.6 Trip cancellation (saga with compensation)

1. `POST /trips/:id/cancel` → `trip-service` calls `booking-service` `POST /internal/inventory/:tripId/close`.
2. `booking-service` transaction: if any `CONFIRMED` booking exists → `409 TRIP_HAS_BOOKINGS`; otherwise set inventory `CLOSED`, expire pending holds, release their seats.
3. Only after `booking-service` confirms does `trip-service` set `CANCELLED`. If the close fails, the trip stays `PUBLISHED` (no partial cancellation).
4. Booking creation checks the local inventory `OPEN` flag inside its transaction, so a concurrent publish-then-cancel race cannot create a new booking on a closed trip.

### 6.7 Late payment

If a verified successful payment arrives after expiry, the system cannot confirm seats that may already be resold. It records the payment as successful with `needsReview = true`, leaves the booking `EXPIRED`, and raises an admin alert. Refund execution is post-MVP (D-10).

---

## 7. API Surface (v1)

| Method | Path | Access | Service |
|---|---|---|---|
| POST | `/api/auth/sign-up/email` | Public | auth |
| POST | `/api/auth/sign-in/email` | Public | auth |
| POST | `/api/auth/sign-out` | Session | auth |
| GET | `/api/auth/get-session` | Session | auth |
| POST | `/api/v1/auth/register-operator` | Public | auth |
| GET/PATCH | `/api/v1/users/me` | Session | auth |
| GET | `/api/v1/stations` | Public | catalog |
| POST/PATCH/DELETE | `/api/v1/stations/:id?` | Admin | catalog |
| GET | `/api/v1/routes` | Operator (own) / Admin | catalog |
| POST/PATCH/DELETE | `/api/v1/routes/:id?` | Owner / Admin | catalog |
| GET | `/api/v1/trains` | Operator (own) / Admin | catalog |
| POST/PATCH/DELETE | `/api/v1/trains/:id?` | Owner / Admin | catalog |
| GET | `/api/v1/trips` | Public | trip |
| GET | `/api/v1/trips/:id` | Public (published) / Owner | trip |
| POST | `/api/v1/trips` | Operator / Admin | trip |
| PATCH | `/api/v1/trips/:id` | Owner / Admin (draft) | trip |
| POST | `/api/v1/trips/:id/publish` | Owner / Admin | trip |
| POST | `/api/v1/trips/:id/cancel` | Owner / Admin | trip |
| GET | `/api/v1/trips/:id/seats` | Public | booking |
| POST | `/api/v1/bookings` | Passenger | booking |
| GET | `/api/v1/bookings` | Passenger (own) | booking |
| GET | `/api/v1/bookings/:id` | Owner / Admin / Operator (own trip) | booking |
| POST | `/api/v1/bookings/:id/payments` | Owner | booking |
| POST | `/api/v1/payments/ipn` | SSLCommerz | booking |
| GET | `/api/v1/payments/success|fail|cancel` | Public | booking |
| GET | `/api/v1/tickets/:ticketNumber` | Owner / Admin / Operator | booking |
| GET | `/api/v1/operator/bookings` | Operator | booking |
| GET/PATCH | `/api/v1/admin/users/:id?`, `/role`, `/status` | Admin | auth |
| GET/POST | `/api/v1/admin/operators`, `/:id/approve|reject|suspend|reactivate` | Admin | auth |
| GET | `/api/v1/admin/bookings`, `/api/v1/admin/payments` | Admin | booking |
| GET | `/api/v1/admin/audit-logs` | Admin | audit |
| GET | `/health`, `/ready` | Public | gateway (aggregates) |

This table is the high-level surface. `docs/05-api-specification.md` and `docs/openapi.yaml` are authoritative for the complete endpoint set, permissions, and payload schemas. External paths are unchanged by the microservices split except that the auth endpoints are Better Auth's.

---

## 8. Frontend Architecture

Next.js App Router, TypeScript, server components by default.

| Owns | Does not own |
|---|---|
| Server-rendered public pages: landing, search results, trip detail | Business rules or database access |
| Client-side seat grid (max 6 seats), auth forms, operator/admin dashboards | Fare calculation, PNR generation, booking state transitions |
| Form validation with shared Zod schemas (UX only) | Final input validation or authorization decisions |
| Requests to the gateway with `credentials: "include"` | Reading the session cookie (it is httpOnly) |
| Redirecting to SSLCommerz hosted checkout; success/fail/cancel landing pages | Confirming a booking or trusting redirect parameters |
| Displaying booking status: `pending_payment`, `confirmed`, `expired`, `failed` | Storing card data or payment credentials |

| Route | Purpose |
|---|---|
| `/` | Landing + quick search |
| `/search?origin=&destination=&date=` | Results (server-rendered) |
| `/trips/[id]` | Trip detail + seat grid |
| `/checkout/[bookingId]` | Summary + redirect to SSLCommerz |
| `/bookings`, `/bookings/[id]` | Passenger history and details |
| `/login`, `/register`, `/register/operator` | Auth (Better Auth client) |
| `/operator/*` | Trains, routes, trips, coaches, publish |
| `/admin/*` | Users, operators, bookings, audit |

- The Better Auth client (`createAuthClient`) talks only to the gateway origin; no auth secret reaches the browser.
- Server components forward the incoming cookie when calling the gateway.
- Seat selection is capped at 6; unavailable seats are disabled, never hidden.

---

## 9. Security Design

### 9.1 Authentication (Better Auth)

- Better Auth runs only inside `auth-service`, configured with the Prisma adapter:

```ts
betterAuth({
  basePath: "/api/auth",
  database: prismaAdapter(prisma, { provider: "mongodb", transaction: true }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  session: {
    expiresIn: 60 * 60 * 24, // 24 h absolute
    disableSessionRefresh: true,
    cookieCache: { enabled: false },
  },
  user: { additionalFields: { /* role, operatorStatus, companyName, isActive, phone */ } },
  advanced: { cookiePrefix: "rt", defaultCookieAttributes: { httpOnly: true, secure: true, sameSite: "lax" } },
})
```

- Sessions are database records; the cookie carries the opaque session token, not a signed JWT. AD-3 (JWT) is superseded by AD-11.
- Absolute 24-hour lifetime with no sliding refresh. `tokenVersion` is removed; revocation is session deletion.
- Logout deletes the session. Admin role change, deactivation, or suspension deletes all of the user's sessions, effective within the gateway's 10 s GET cache and immediately for mutations.
- Better Auth applies rate limiting to its own endpoints; the gateway adds the global limits in §5.1.
- Operator self-registration sets `role = OPERATOR` and `operatorStatus = PENDING`; operator writes are denied until an admin approves.

### 9.2 Authorization

- The gateway answers "is there a valid session?" and attaches identity.
- Each service answers "does this role allow it?" and "does this user own it?".
- Public reads: stations, trip search, trip detail, seat availability.
- Ownership: `schedule.operatorId`, `train.operatorId`, `route.operatorId`, `booking.userId`; operator read access to bookings is scoped by the `operatorId` snapshot in `trip_inventory`.
- A valid role alone is never sufficient for owned resources.

### 9.3 Controls

| Concern | Control |
|---|---|
| Passwords | Better Auth hashing (scrypt default; Argon2id optional via custom hasher); never logged |
| Sessions | 24 h absolute, httpOnly/Secure/SameSite=Lax cookie, deleted on revoke |
| Authorization | Gateway authentication + service-level role and ownership checks |
| Internal trust | Private network + service token + HMAC-signed identity headers |
| Input | Zod on body/params/query; reject unknown fields |
| Rate limits | Gateway: auth 10/min/IP, payments 20/min/user, global 120/min/IP |
| Transport | HTTPS at the edge; private network between services |
| Payment | Server-side IPN validation, amount/currency/tran_id match, replay dedupe |
| PII | Phone/NID masked in logs; returned only to owner, operator (own trip), or admin |
| Secrets | Environment variables only; Atlas credentials least-privilege |

---

## 10. Data Access and Operations

### 10.1 MongoDB and Prisma

| Aspect | Design |
|---|---|
| Topology | One Atlas replica set; one logical database per service |
| Client | Exactly one `PrismaClient` per service process, created at boot |
| Connection string | Per-service `DATABASE_URL`; `retryWrites=true&w=majority`; TLS; Atlas IP allowlist |
| Transactions | Interactive Prisma transactions confined to one service database (booking hold/confirm/expire, inventory creation/close) |
| Conflict handling | Retry `P2034` up to 3 times; map `P2002` → 409 |
| Schema changes | `prisma generate` in build; `prisma db push` reviewed per service (Prisma Migrate does not support MongoDB) |
| Better Auth schema | Generated with Better Auth's CLI into `apps/auth-service/prisma/schema.prisma`, applied with `prisma db push` |
| Prohibited | Cross-database relations, raw driver calls, second ORM/ODM, per-request client creation |

### 10.2 Inter-service reliability

| Concern | Design |
|---|---|
| Timeouts | 2 s per internal call; 3 retries with exponential backoff for idempotent calls |
| Failure policy | Correctness-critical calls fail closed (`503`); audit and email fail open with a warning |
| Idempotency | Mutating internal calls carry an idempotency key; inventory creation is an upsert |
| Versioning | Internal routes under `/internal/v1`; additive changes only within a version |
| Discovery | Static base URLs from environment variables; no registry or mesh in the MVP |
| Tracing | `X-Request-Id` propagated; logs include `service`, `requestId`, `userId` |

### 10.3 Deployment

| Component | Choice |
|---|---|
| Web | Vercel (Next.js) |
| Gateway | Docker, single instance, public |
| Services | Docker, one container each, private network |
| Worker | Same image as `booking-service`, `node dist/worker.js`, single instance + `JobLock` |
| Database | MongoDB Atlas; M0 dev, M10+ production, region co-located with the services |
| Local | `docker-compose.yml`: single-node replica set + all services; Vercel web points at the local gateway |

Scaling beyond one gateway instance requires a shared rate-limit store (post-MVP).

### 10.4 Logging and observability

- Structured JSON via `pino` in every service; `requestId` propagated from the gateway.
- Fields: timestamp, level, service, requestId, method, path, status, durationMs, userId.
- Redaction: passwords, cookies, session tokens, service tokens, NID, full phone numbers, card data.
- Audit writes go to `audit-service` after the business transaction commits; failure is logged and retried, and never rolls back the business change.
- `/health` is liveness; `/ready` checks the service's own Prisma ping and, at the gateway, all upstream readiness endpoints.

### 10.5 Release sequence

1. CI: install → typecheck → lint → unit → integration → contract tests → build.
2. `prisma generate` per service; generated clients are never committed.
3. Apply `prisma db push` per service as a reviewed step, auth service first.
4. Deploy services, then the gateway, then the web app.
5. Run smoke tests through the gateway (search → book → sandbox payment).

---

## 11. Error Handling

| Condition | HTTP | Error code | Behaviour |
|---|---|---|---|
| Zod validation failure | 400 | `VALIDATION_FAILED` | Field-level `details` |
| Missing/expired/revoked session | 401 | `UNAUTHENTICATED` | Gateway rejects before proxying |
| Invalid service token or identity signature | 401 | `UNAUTHENTICATED` | Service rejects, logs the source |
| Role or ownership denial | 403 | `FORBIDDEN` | Generic message, no existence hint |
| Record not found | 404 | `NOT_FOUND` | — |
| Seat already claimed / duplicate idempotency key | 409 | `CONFLICT` / `SEAT_TAKEN` | No state change |
| Rate limit exceeded | 429 | `RATE_LIMITED` | `Retry-After` |
| Upstream service unavailable | 503 | `SERVICE_UNAVAILABLE` | Fail closed; gateway reports the dependency |
| Payment gateway unavailable | 502 | `PAYMENT_PROVIDER_ERROR` | Booking stays `pending_payment`, seats held |
| Replayed/invalid IPN | 200 to provider | logged `INVALID_PAYMENT_CALLBACK` | Record event, no booking change |
| Unexpected exception | 500 | `INTERNAL_ERROR` | Log with `requestId`; return `requestId` only |

Rules: `AppError` subclasses carry `status`, `code`, `details`; one central handler per service maps Prisma errors (`P2002` → 409, `P2025` → 404, `P2034` after retries → 409); stack traces and internal paths never reach clients.

---

## 12. Testing Strategy

| Level | Tooling | Coverage |
|---|---|---|
| Unit | Vitest | Fares, state transitions, guards, PNR/idempotency |
| Service integration | Vitest + Supertest + `MongoMemoryReplSet` per service | Hold, expiry, confirmation, retry, IPN dedupe |
| Contract | OpenAPI validator + Zod contract tests | Gateway routes match `docs/openapi.yaml`; services match internal schemas |
| Orchestration | Vitest with a fake peer service | Publish/cancel sagas, timeout and compensation paths |
| Concurrency | Vitest | 20 parallel bookings for the last seat → exactly one success |
| Authorization | Supertest | Full role × ownership matrix per service |
| E2E (optional) | Playwright | Search → book → sandbox payment through the gateway |

Critical-module coverage target: 80% for `booking-service`, `auth-service`, and the gateway session resolver.

---

## 13. Email Integration

The approved SRS excludes external notifications from the MVP. This section defines the seam only.

| Element | Design |
|---|---|
| Port | `EmailSender` in `booking-service`: `send(message)` |
| Default | `NoopEmailSender` discards messages; no dependency, no network |
| Future | SMTP/HTTP adapter selected by `EMAIL_PROVIDER`; requires approval |
| Triggers | `booking.confirmed`, `booking.payment_failed`, `operator.approved` after commit |
| Failure | Never rolls back a committed booking; logged as a warning |
| Delivery | Synchronous with a short timeout, or the worker's `email_notifications` queue; no external queue |

---

## 14. Architecture Decisions

| ID | Decision | Status |
|---|---|---|
| AD-1 | Money representation: integer BDT taka | Approved |
| AD-2 | Each `Schedule` is one dated departure | Approved |
| AD-3 | ~~JWT httpOnly cookie, 24 h, `tokenVersion`~~ | **Superseded by AD-11** |
| AD-4 | Web on Vercel; services as Docker containers | Approved (amended: gateway + services) |
| AD-5 | Atlas M0 dev, M10 prod, single region co-located with services | Approved |
| AD-6 | Seat map: grid grouped by coach; list fallback on mobile | Approved |
| AD-7 | PNR: `RT` + 8 Crockford base32 chars, unique index + retry | Approved |
| AD-8 | Public search; booking requires login | Approved |
| AD-9 | Late payment: manual admin review; refunds post-MVP | Approved |
| AD-10 | Audit: same Atlas cluster, separate service DB, append-only, 5-year retention | Approved |
| AD-11 | Auth: Better Auth database sessions, 24 h absolute, Prisma adapter `provider: "mongodb"` | Approved (2026-12-04) |
| AD-12 | Architecture: microservices (gateway + auth, catalog, trip, booking, audit) | Approved (2026-12-04) |
| AD-13 | Data ownership: one logical DB per service; no cross-DB relations or transactions | Approved (2026-12-04) |
| AD-14 | Inter-service transport: synchronous internal REST, service tokens, no broker | Approved (2026-12-04) |
| AD-15 | Trip publish/cancel: idempotent inventory saga owned by `booking-service` | Approved (2026-12-04) |

---

## 15. Conformance Checklist

- [ ] No service reads or writes another service's database
- [ ] Every multi-document transaction is contained in one service
- [ ] Cross-service mutations are idempotent with explicit compensation
- [ ] Business logic and ownership checks live in services, not controllers
- [ ] Only the gateway is publicly reachable; services require a service token
- [ ] Identity headers are HMAC-signed and time-bounded
- [ ] Zod validates every external and internal input; OpenAPI matches routes
- [ ] Better Auth is the only auth implementation; session revocation ≤ 10 s
- [ ] One `PrismaClient` per process; no second ORM/ODM or raw driver access
- [ ] Booking, confirmation, and expiry are atomic and idempotent
- [ ] Central error handler with request ID; no stack traces to clients
- [ ] Structured JSON logs with redaction and request-ID propagation
- [ ] No broker, cache, search engine, or external email service in the MVP
