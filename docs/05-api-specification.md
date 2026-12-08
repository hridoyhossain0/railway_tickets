# 05 — REST API Specification (MVP)

**Project:** Railway Ticket Booking System  
**Status:** Complete
**Version:** 2.0  
**Date:** 2026-12-04  
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-database-design.md`  
**Machine-readable contract:** `docs/openapi.yaml` (OpenAPI 3.0.3, spec-first)

> This document defines the REST contract for the MVP. It does not implement the API. `docs/openapi.yaml` is the authoritative schema artifact; this document explains rules, permissions, and status codes behind it. Where this document and an older API table disagree, this document wins.

---

## 1. Conventions

| Item | Decision |
|---|---|
| Base path | `/api/v1` through the gateway; Better Auth under `/api/auth`; health endpoints are outside versioning |
| Scheme / host | HTTPS in every environment; one public gateway origin |
| Media type | `application/json; charset=utf-8` |
| IPN media type | `application/x-www-form-urlencoded` (SSLCommerz) |
| IDs | 24-char lowercase hex ObjectId strings |
| Time | ISO 8601 UTC (`2026-12-03T09:30:00.000Z`); `date` query params are `YYYY-MM-DD` interpreted in Asia/Dhaka (UTC+6) |
| Money | Integer BDT taka; `currency` is always `BDT` |
| Status casing | API uses lowercase snake values (e.g. `pending_payment`); DB enums are uppercase (mapping in §6.2) |
| Unknown request fields | Rejected with `400 VALIDATION_FAILED` |
| Nulls | Optional fields may be `null` unless marked non-nullable |
| Resource naming | `/trips` is the canonical REST resource for a dated departure; the persisted entity is the MongoDB `schedules` collection (AD-2) |
| Path parameter names | This document writes `{id}` for readability; `openapi.yaml` uses resource-specific names (`{stationId}`, `{tripId}`, `{bookingId}`, `{userId}`, `{operatorId}`) |

**Terminology mapping (AD-2).** The contract uses the API column everywhere; services map it to the MongoDB column inside the data-access layer.

| Concept | API (paths, payloads, schemas) | MongoDB |
|---|---|---|
| Dated departure | `trip`, `tripId`, `Trip`, `TripStatus` | `schedules`, `_id`, `status` |
| Audit entity type | `SCHEDULE` (enum value mirrored from persistence) | `AuditEntityType.SCHEDULE` |
| Error codes | `TRIP_PUBLISHED`, `TRIP_HAS_BOOKINGS` | n/a (API-only codes) |

`docs/04-database-design.md` remains the field-level persistence source; this document does not rename collections or enum values.

### 1.1 Required headers

| Header | When | Notes |
|---|---|---|
| `Cookie: rt.session_token=…` | Session calls | httpOnly Better Auth session cookie (`__Secure-rt.session_token` in production) |
| `Idempotency-Key` | `POST /bookings` | 8–128 chars `^[A-Za-z0-9_-]{8,128}$`; unique per passenger |
| `Content-Type` | Mutations with body | `application/json` |
| `Origin` / `Referer` | Mutations from browser | Must match the CORS allowlist at the gateway |
| `X-Request-Id` | Optional | Echoed back; generated when absent |

### 1.2 Response headers

| Header | Notes |
|---|---|
| `X-Request-Id` | Always present; also inside error bodies |
| `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` | On rate-limited routes |
| `Retry-After` | With `429` and `503` |
| `Location` | With `201` for created resources |
| `Set-Cookie` | On sign-in; session cookie cleared on sign-out |
| `Cache-Control` | `no-store` on all authenticated responses |

### 1.3 Service routing

The gateway is the only public origin. Paths map to services as follows; services are not directly reachable from the internet.

| Path prefix | Service |
|---|---|
| `/api/auth/*` | `auth-service` |
| `/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/admin/users*`, `/api/v1/admin/operators*` | `auth-service` |
| `/api/v1/stations*`, `/api/v1/trains*`, `/api/v1/routes*` | `catalog-service` |
| `/api/v1/trips*` (except `/seats`) | `trip-service` |
| `/api/v1/trips/{id}/seats`, `/api/v1/bookings*`, `/api/v1/payments*`, `/api/v1/tickets*`, `/api/v1/operator/bookings`, `/api/v1/admin/bookings`, `/api/v1/admin/payments` | `booking-service` |
| `/api/v1/admin/audit-logs` | `audit-service` |
| `/health`, `/ready` | `gateway` (aggregates upstream readiness) |

Internal service-to-service routes live under `/internal/v1/*` and are not part of the public contract.

---

## 2. Authentication

### 2.1 Mechanism

- Email + password. Better Auth owns credential storage, hashing, and verification; passwords are never returned or logged.
- Sign-in creates a Better Auth database session and sets an httpOnly, `Secure`, `SameSite=Lax` cookie named `rt.session_token` (`__Secure-rt.session_token` in production). Better Auth also returns the opaque session token in the JSON body; browser clients must rely on the cookie and never persist that value.
- Sessions are absolute: 24 hours from creation, no sliding refresh. Session expiry and revocation are enforced by `auth-service`, not by a signed token.
- The gateway resolves the session on every request through `auth-service`. Mutations are always revalidated; `GET`/`HEAD` may use a 10-second in-process cache, so revocation takes effect within 10 seconds.
- Sign-out deletes the session. Admin deactivation, suspension, and role changes delete all sessions for that user.
- CSRF: `SameSite=Lax` plus an `Origin`/`Referer` allowlist on all state-changing methods at the gateway.
- Rate limits: Better Auth's own limiter on `/api/auth/*`, plus gateway limits — auth `10/min/IP`, payments `20/min/user`, global `120/min/IP`.
- Native Better Auth endpoints return Better Auth's own `{ message, code }` error body; every other endpoint returns the shared envelope in §7.

### 2.2 Operator lifecycle

| State | Login | Operator endpoints | Notes |
|---|---|---|---|
| `pending` | Yes | `403 OPERATOR_NOT_APPROVED` | Created by `POST /api/v1/auth/register-operator` |
| `approved` | Yes | Allowed | After admin approval |
| `rejected` | No | `403 OPERATOR_NOT_APPROVED` | Login denied by an `auth-service` sign-in hook |
| `suspended` | Yes (passenger-level) | `403 OPERATOR_SUSPENDED` | Passenger-level access plus `PATCH /users/me` and `GET /api/auth/get-session`; operator writes blocked |

Passengers and operators may call public read endpoints. Admins may call all operator endpoints for oversight.

---

## 3. Roles and Permissions

| Capability | Passenger | Operator | Admin |
|---|---|---|---|
| Register / login / logout / own profile | Yes | Yes | Yes |
| Self-register as operator | No | Yes (pending) | No |
| Search trips, view seats | Yes | Yes | Yes |
| Create booking / pay | Yes (own) | No | No |
| View own bookings | Yes | Yes | Yes |
| View bookings on own trips | No | Yes (read-only) | Yes |
| View any booking | No | No | Yes |
| View passengers/tickets | Own booking | Own trips (read-only) | Yes |
| Read station catalog | Yes | Yes | Yes |
| Create/update/deactivate stations | No | No | Yes |
| Manage own trains/routes/trips | No | Yes (approved) | Yes |
| Manage another operator's resources | No | No | Yes |
| Approve/reject/suspend operators | No | No | Yes |
| Change user roles / deactivate users | No | No | Yes |
| View audit logs | No | No | Yes |
| View payment reconciliation | No | No | Yes |

Authorization rule: the role grants the capability, ownership restricts the record. A valid operator role alone never authorizes another operator's record.

---

## 4. Operator Read-Only Restrictions

"Read-only" here describes resources an operator may see but never change: `GET` is allowed where visibility permits and every mutation returns `403 FORBIDDEN`. Operators keep write access to their **own** trains, routes, and draft trips (D-1, FR-CAT-2/3/6); ownership is checked in the service layer, not only in middleware.

| Resource / action | Operator access | Enforcement |
|---|---|---|
| `GET /stations`, `GET /stations/{id}` | Read-only | Public data; operators cannot change the catalog |
| `POST/PATCH/DELETE /stations` | Denied | Admin only (`403`) |
| Own trains, routes, trips | Read/write while approved | Ownership check on every write |
| Other operators' trains/routes/trips | No access | `403 FORBIDDEN` (AC-10) |
| Own **published** trip structure (coaches, seats, fares, times) | Read-only | Structural edits return `409 TRIP_PUBLISHED` |
| Own **draft** trip | Read/write | — |
| Cancel own trip | Allowed only with zero confirmed bookings | `409 TRIP_HAS_BOOKINGS` otherwise |
| Seat availability | Read-only | Public endpoint |
| Bookings on own trips | Read-only (`GET /operator/bookings`, `GET /bookings/{id}`) | Operators cannot create bookings or payments |
| Passenger manifest on own trips | Read-only | Name/phone visible; NID masked |
| Tickets on own trips | Read-only | `GET /bookings/{id}/tickets`, `GET /tickets/{ticketNumber}` |
| Audit logs | Denied | Admin only (`403`) |
| User list, roles, operator approval | Denied | Admin only (`403`) |

Additional rules:

1. Operators cannot change `operatorId` on a train or transfer ownership.
2. Operators cannot create stations, and cannot edit a station referenced by their routes.
3. Operators cannot book seats or initiate payments, even on their own trips.
4. An unapproved operator may still call public read endpoints and `PATCH /users/me`; operator writes return `403 OPERATOR_NOT_APPROVED`.
5. `DELETE /trains/{id}` and `DELETE /routes/{id}` return `409 RESOURCE_IN_USE` while referenced by a non-cancelled trip.

> **Interpretation note:** the approved SRS (D-1, FR-CAT-2/3/6) grants approved operators write access to their **own** trains, routes, and trips; this section documents read-only boundaries around that. Making operators entirely read-only would reverse approved decisions and requires explicit approval.

---

## 5. Pagination, Filtering, Sorting

All **paginated** list endpoints (stations, routes, trains, trips, bookings, operator/admin lists, audit logs) share the parameters below. The two bounded sub-lists — a booking manifest and its tickets — are capped at 6 items and return `{ "items": [...] }` without pagination.

| Parameter | Type | Default | Rules |
|---|---|---|---|
| `page` | integer | 1 | ≥ 1 |
| `limit` | integer | 20 | 1–100 |
| `sort` | string | resource-specific | Allowlisted fields only |

Single resources are returned directly (no data envelope). Paginated collections use the envelope below; bounded sub-lists (manifest, tickets) return `{ "items": [...] }` only:

```json
{
  "items": [],
  "page": 1,
  "limit": 20,
  "total": 0,
  "totalPages": 0
}
```

Deterministic ordering always appends `_id` (or `id`) ascending as a tie-breaker. Invalid `sort` values return `400 VALIDATION_FAILED`.

---

## 6. Resource Model

### 6.1 Resources

| Resource | Path | Notes |
|---|---|---|
| Authentication | `/api/auth/*`, `/api/v1/auth/register-operator` | Better Auth sign-up/sign-in/sign-out/session plus operator registration |
| Users | `/users/me` | Own profile only |
| Stations | `/stations` | Admin-managed catalog |
| Routes | `/routes` | Operator-owned stop sequences |
| Trains | `/trains` | Operator-owned, max 65 seats |
| Trips | `/trips` | Dated departures; public search |
| Seats | `/trips/{id}/seats` | Availability grid |
| Bookings | `/bookings` | Passenger-owned |
| Passengers | `/bookings/{id}/passengers` | Manifest, read-only after creation |
| Payments | `/bookings/{id}/payments`, `/payments/*` | SSLCommerz |
| Tickets | `/bookings/{id}/tickets`, `/tickets/{ticketNumber}` | Issued after confirmation |
| Operator oversight | `/operator/bookings` | Read-only |
| Admin | `/admin/*` | Users, operators, bookings, payments, audit |

### 6.2 Status mapping

| API value | DB enum | Visible to |
|---|---|---|
| `pending_payment` | `PENDING_PAYMENT` | Passenger, operator (own), admin |
| `confirmed` | `CONFIRMED` | Passenger, operator (own), admin |
| `expired` | `EXPIRED` | Passenger, operator (own), admin |
| `failed` | `FAILED` | Passenger, operator (own), admin |
| `draft` / `published` / `cancelled` / `completed` | `DRAFT` / `PUBLISHED` / `CANCELLED` / `COMPLETED` | Trip status (`TripStatus` ↔ DB `ScheduleStatus`) |
| `available` / `held` / `booked` | `AVAILABLE` / `HELD` / `BOOKED` | Seat status; booking identity is never exposed publicly |
| `initiated` / `success` / `failed` / `cancelled` | `INITIATED` / `SUCCESS` / `FAILED` / `CANCELLED` | Payment status (admin/owner) |
| `issued` / `void` / `used` | `ISSUED` / `VOID` / `USED` | Ticket status |

Internal fields never exposed: `account.password`, `session.token`, service tokens, `idempotencyKey`, `holdExpiresAt` of other users, seat `bookingId`, email-notification records.

---

## 7. Common Errors

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed",
    "details": [{ "field": "passengers[0].phone", "message": "Invalid phone number" }]
  },
  "requestId": "01J8Z0K6Q4X9R2T7"
}
```

| HTTP | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Zod failure; field-level `details` |
| 400 | `INVALID_DATE_RANGE` | `from` after `to`, or date in the past where not allowed |
| 401 | `UNAUTHENTICATED` | Missing, expired, or revoked session (gateway), or invalid internal service token |
| 403 | `FORBIDDEN` | Role not permitted, or ownership mismatch |
| 403 | `OPERATOR_NOT_APPROVED` | Operator status is `pending`, `rejected`, or `none` |
| 403 | `OPERATOR_SUSPENDED` | Operator status is `suspended` |
| 404 | `NOT_FOUND` | Resource does not exist or is not visible |
| 409 | `CONFLICT` | Generic state/unique conflict |
| 409 | `SEAT_TAKEN` | One or more requested seats are no longer available |
| 409 | `IDEMPOTENCY_CONFLICT` | Same key, different payload |
| 409 | `HOLD_EXPIRED` | Payment attempted after the 10-minute hold |
| 409 | `TRIP_PUBLISHED` | Structural edit of a published trip |
| 409 | `TRIP_HAS_BOOKINGS` | Cancel/delete blocked by confirmed bookings |
| 409 | `RESOURCE_IN_USE` | Train/route still referenced |
| 409 | `INVALID_STATE_TRANSITION` | e.g. confirming a non-pending booking |
| 413 | `PAYLOAD_TOO_LARGE` | Body exceeds the configured limit |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Non-JSON body where JSON is required |
| 429 | `RATE_LIMITED` | Rate limit exceeded; includes `Retry-After` |
| 500 | `INTERNAL_ERROR` | Unexpected exception; `requestId` only |
| 502 | `PAYMENT_PROVIDER_ERROR` | SSLCommerz unavailable; hold remains |
| 503 | `SERVICE_UNAVAILABLE` | A required service or database is unavailable after retries |

Rules: no stack traces, driver messages, or internal paths in responses; `requestId` is always returned. Better Auth endpoints (`/api/auth/*`) are the one exception: they return Better Auth's `{ message, code }` body and no envelope.

---

## 8. Endpoint Catalog

| # | Method | Path | Access |
|---|---|---|---|
| 1 | POST | `/api/auth/sign-up/email` | Public |
| 2 | POST | `/api/v1/auth/register-operator` | Public |
| 3 | POST | `/api/auth/sign-in/email` | Public |
| 4 | POST | `/api/auth/sign-out` | Session |
| 5 | GET | `/api/auth/get-session` | Public (null when signed out) |
| 6 | PATCH | `/users/me` | Authenticated |
| 7 | GET | `/stations` | Public |
| 8 | GET | `/stations/{id}` | Public |
| 9 | POST | `/stations` | Admin |
| 10 | PATCH | `/stations/{id}` | Admin |
| 11 | DELETE | `/stations/{id}` | Admin |
| 12 | GET | `/routes` | Operator/Admin |
| 13 | GET | `/routes/{id}` | Operator (own)/Admin |
| 14 | POST | `/routes` | Operator (approved)/Admin |
| 15 | PATCH | `/routes/{id}` | Owner/Admin |
| 16 | DELETE | `/routes/{id}` | Owner/Admin |
| 17 | GET | `/trains` | Operator/Admin |
| 18 | GET | `/trains/{id}` | Owner/Admin |
| 19 | POST | `/trains` | Operator (approved)/Admin |
| 20 | PATCH | `/trains/{id}` | Owner/Admin |
| 21 | DELETE | `/trains/{id}` | Owner/Admin |
| 22 | GET | `/trips` | Public / Authenticated scoped |
| 23 | GET | `/trips/{id}` | Public (published) / Owner/Admin |
| 24 | POST | `/trips` | Operator (approved)/Admin |
| 25 | PATCH | `/trips/{id}` | Owner/Admin (draft only) |
| 26 | POST | `/trips/{id}/publish` | Owner/Admin |
| 27 | POST | `/trips/{id}/cancel` | Owner/Admin |
| 28 | DELETE | `/trips/{id}` | Owner/Admin (draft only) |
| 29 | GET | `/trips/{id}/seats` | Public |
| 30 | POST | `/bookings` | Passenger |
| 31 | GET | `/bookings` | Passenger (own) |
| 32 | GET | `/bookings/{id}` | Owner/Admin/Operator (own trip) |
| 33 | GET | `/bookings/{id}/passengers` | Owner/Admin/Operator (own trip) |
| 34 | GET | `/bookings/{id}/tickets` | Owner/Admin/Operator (own trip) |
| 35 | POST | `/bookings/{id}/payments` | Owner |
| 36 | POST | `/payments/ipn` | SSLCommerz |
| 37 | GET | `/payments/success` | Public (redirect) |
| 38 | GET | `/payments/fail` | Public (redirect) |
| 39 | GET | `/payments/cancel` | Public (redirect) |
| 40 | GET | `/tickets/{ticketNumber}` | Owner/Admin/Operator (own trip) |
| 41 | GET | `/operator/bookings` | Operator |
| 42 | GET | `/admin/users` | Admin |
| 43 | GET | `/admin/users/{id}` | Admin |
| 44 | PATCH | `/admin/users/{id}/role` | Admin |
| 45 | PATCH | `/admin/users/{id}/status` | Admin |
| 46 | GET | `/admin/operators` | Admin |
| 47 | POST | `/admin/operators/{id}/approve` | Admin |
| 48 | POST | `/admin/operators/{id}/reject` | Admin |
| 49 | POST | `/admin/operators/{id}/suspend` | Admin |
| 50 | POST | `/admin/operators/{id}/reactivate` | Admin |
| 51 | GET | `/admin/bookings` | Admin |
| 52 | GET | `/admin/payments` | Admin |
| 53 | GET | `/admin/audit-logs` | Admin |
| 54 | GET | `/health` | Public |
| 55 | GET | `/ready` | Public |

---

## 9. Endpoint Details

### 9.1 Authentication

#### `POST /api/auth/sign-up/email` — passenger registration

Better Auth endpoint, configured with `emailAndPassword.autoSignIn: false`, so registration does not create a session.

| Field | Type | Required | Validation |
|---|---|---|---|
| `name` | string | Yes | 2–120 chars, trimmed |
| `email` | string | Yes | Valid email, ≤ 254 chars, lowercased, unique |
| `password` | string | Yes | 8–72 chars (Better Auth minimum 8); never logged |

- **200** `{ "user": User }` with `role: passenger`, `operatorStatus: none`. No `Set-Cookie`.
- **422** `{ "message": …, "code": "USER_ALREADY_EXISTS" }` for an existing email.
- **400** validation failure; **429** rate limited.
- Client-supplied `role`, `operatorStatus`, `isActive`, or `companyName` are rejected (`input: false` fields).
- `phone` is set later through `PATCH /users/me`; sign-up does not accept it in the MVP.

#### `POST /api/v1/auth/register-operator`

Custom endpoint in `auth-service`. It calls Better Auth's server-side sign-up, then sets `role: operator`, `operatorStatus: pending`, and `companyName` server-side. If the second write fails, the created identity is deleted (compensation).

| Field | Type | Required | Validation |
|---|---|---|---|
| `name` / `email` / `password` | as above | Yes | as above |
| `phone` | string | Yes | `^\+?[0-9]{10,15}$` |
| `companyName` | string | Yes | 2–120 chars |

- **201** `User` with `role: operator`, `operatorStatus: pending`.
- **400** `VALIDATION_FAILED`; **409** `CONFLICT` (email exists).
- Operator cannot act until approved (§4). Registration does not issue a session.

#### `POST /api/auth/sign-in/email`

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |
| `password` | string | Yes |

- **200** `{ "user": User, "token": "<opaque session token>" }` and `Set-Cookie: rt.session_token=…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400` (`__Secure-` prefix in production).
- **401** `{ message, code }` for wrong credentials (same message for unknown email and wrong password).
- **403** `OPERATOR_NOT_APPROVED` for rejected operators. Pending and suspended operators may still sign in with passenger-level access (`GET /api/auth/get-session`, `PATCH /users/me`); all operator-management writes return `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED` (see API-3).
- **429** `RATE_LIMITED` after 10 attempts/minute/IP.

#### `POST /api/auth/sign-out`

- **200** `{ "success": true }`; deletes the session row and clears `rt.session_token`.
- **401** if not authenticated.

#### `GET /api/auth/get-session`

- **200** `{ "session": Session, "user": User }`.
- **200** with `null` when there is no session (Better Auth behavior). The gateway returns **401** instead when the endpoint requires authentication.

---

### 9.2 User management

#### `PATCH /users/me`

| Field | Type | Required | Validation |
|---|---|---|---|
| `name` | string | No | 2–120 |
| `phone` | string or null | No | phone pattern |
| `companyName` | string or null | No | 2–120; operators only |

- **200** `User`.
- **400** `VALIDATION_FAILED` for unknown fields, including `role`, `email`, and `operatorStatus` (the schema rejects them).
- **403** `FORBIDDEN` if `companyName` is sent by a non-operator; users cannot edit another user through this endpoint.
- Changing email or password, and password reset, are out of MVP scope (no endpoint).

---

### 9.3 Stations

Models: `Station` = `{ id, code, name, city, isActive, createdAt, updatedAt }`.

| Method | Path | Access | Request | Success |
|---|---|---|---|---|
| GET | `/stations` | Public | `q?`, `isActive?`, `page`, `limit` | 200 `StationList` |
| GET | `/stations/{id}` | Public | — | 200 `Station`; 404 |
| POST | `/stations` | Admin | `{ code, name, city }` | 201 `Station` + `Location` |
| PATCH | `/stations/{id}` | Admin | `{ name?, city?, isActive? }` | 200 `Station` |
| DELETE | `/stations/{id}` | Admin | — | 204 (soft deactivate) |

Validation:
- `code`: `^[A-Z0-9]{2,8}$`, uppercase, unique (case-insensitive).
- `name` 2–120, `city` 2–80.
- `isActive` boolean.
- Public list returns only `isActive: true`; admins may pass `isActive=false`.

Status codes: 200/201/204; 400; 401; 403 (`FORBIDDEN` for non-admins); 404; 409 (`CONFLICT` for duplicate code).

Rules: DELETE is a soft deactivate and returns `409 RESOURCE_IN_USE` if an active route references the station. Public `GET /stations/{id}` returns active stations only; inactive stations are `404` to non-admins. Station changes are audited.

---

### 9.4 Routes

Model: `Route` includes `stops: RouteStop[]`, `originStation`, `destinationStation`.

| Method | Path | Access | Request | Success |
|---|---|---|---|---|
| GET | `/routes` | Operator (own)/Admin | `operatorId?`, `isActive?`, `page`, `limit` | 200 `RouteList` |
| GET | `/routes/{id}` | Owner/Admin | — | 200 `Route` |
| POST | `/routes` | Approved operator/Admin | `RouteCreateRequest` | 201 `Route` |
| PATCH | `/routes/{id}` | Owner/Admin | `{ name?, stops?, distanceKm?, isActive? }` | 200 `Route` |
| DELETE | `/routes/{id}` | Owner/Admin | — | 204 (soft) |

`RouteCreateRequest`:

| Field | Type | Required | Validation |
|---|---|---|---|
| `code` | string | Yes | `^[A-Z0-9-]{2,12}$`, unique per operator |
| `name` | string | Yes | 2–120 |
| `originStationId` | ObjectId | Yes | Active station |
| `destinationStationId` | ObjectId | Yes | Active station, different from origin |
| `stops` | array | Yes | 2–20 items |
| `stops[].stationId` | ObjectId | Yes | Active station |
| `stops[].sequence` | integer | Yes | 1..N unique ascending |
| `stops[].arrivalOffsetMinutes` | integer | Yes | 0–10080 |
| `stops[].departureOffsetMinutes` | integer | Yes | ≥ arrival offset, 0–10080 |
| `distanceKm` | integer | No | 0–5000 |
| `operatorId` | ObjectId | Admin only | Required for admins; operators must omit (derived from the token) |

Rules: first stop must equal origin, last must equal destination, stations unique within the route, offsets non-decreasing. Admin must send `operatorId`; for operators it is derived from the token and a client-supplied value is rejected. `PATCH` cannot change `code`, `operatorId`, or station ends; changing stops is allowed only when no published trip references the route (`409 RESOURCE_IN_USE`).

Status codes: 200/201/204; 400; 401; 403; 404; 409.

---

### 9.5 Trains

Model: `Train` = `{ id, operatorId, code, name, totalSeats, isActive, createdAt, updatedAt }`.

| Method | Path | Access | Request | Success |
|---|---|---|---|---|
| GET | `/trains` | Operator (own)/Admin | `operatorId?`, `isActive?`, `page`, `limit` | 200 `TrainList` |
| GET | `/trains/{id}` | Owner/Admin | — | 200 `Train` |
| POST | `/trains` | Approved operator/Admin | `{ code, name, totalSeats, operatorId? }` | 201 `Train` |
| PATCH | `/trains/{id}` | Owner/Admin | `{ name?, totalSeats?, isActive? }` | 200 `Train` |
| DELETE | `/trains/{id}` | Owner/Admin | — | 204 (soft) |

Validation:
- `code` `^[A-Z0-9-]{2,12}$`, unique per operator.
- `name` 2–120.
- `totalSeats` integer **1–65** (hard cap).
- `operatorId` is derived from the token; admins must supply it in the body for create.

Rules: `totalSeats` cannot be reduced below the seat count of an active trip; deactivating a train with non-cancelled trips returns `409 RESOURCE_IN_USE`. Trains cannot change ownership. All mutations audited.

Status codes: 200/201/204; 400; 401; 403; 404; 409.

---

### 9.6 Trips

Model: API `Trip` maps 1:1 to the MongoDB `schedules` collection (see §1). Shape: `{ id, operatorId, trainId, routeId, train, route, originStation, destinationStation, departureAt, arrivalAt, status, seatCount, coaches, availableSeatCount?, publishedAt, createdAt, updatedAt }`.

#### `GET /trips` — search

| Parameter | Type | Required | Rules |
|---|---|---|---|
| `origin` | string | Public: yes | Station code, `^[A-Z0-9]{2,8}$` |
| `destination` | string | Public: yes | Station code, different from origin |
| `date` | string | Public: yes | `YYYY-MM-DD`, today or later (Asia/Dhaka) |
| `travelClass` | string | No | Filters classes returned |
| `minAvailableSeats` | integer | No | 1–65 |
| `status` | enum | No | Operator/Admin only; default `published` |
| `mine` | boolean | No | Operator only; restrict to own trips |
| `operatorId` | ObjectId | No | Admin only; filter by operator |
| `page`, `limit`, `sort` | — | No | `sort` ∈ `departureAt`, `minFare` |

- Public call: only `published`, not departed, with `availableSeatCount > 0`; returns `TripSearchItem[]`.
- Operator/admin call with `status`/`mine` may include drafts. `operatorId` filter is admin-only.
- **200** `TripList`; **400** `VALIDATION_FAILED`; **400** `INVALID_DATE_RANGE` for past dates.

`TripSearchItem`:

```json
{
  "id": "665f…",
  "train": { "id": "665f…", "code": "TR-01", "name": "Padma Express" },
  "operator": { "id": "665f…", "companyName": "Example Rail" },
  "originStation": { "id": "665f…", "code": "DHK", "name": "Dhaka", "city": "Dhaka" },
  "destinationStation": { "id": "665f…", "code": "CTG", "name": "Chattogram", "city": "Chattogram" },
  "departureAt": "2026-12-10T06:00:00.000Z",
  "arrivalAt": "2026-12-10T12:30:00.000Z",
  "status": "published",
  "seatCount": 60,
  "availableSeatCount": 18,
  "minFare": 450,
  "classes": [{ "travelClass": "economy", "minFare": 450, "availableSeats": 12 }]
}
```

#### `GET /trips/{id}`

- `published` or `completed` trip: public, includes coaches, counts, and station refs; never seat `bookingId`.
- Draft/cancelled: owner or admin only (`403` otherwise).
- **200** `Trip`; **404**.

#### `POST /trips`

| Field | Type | Required | Validation |
|---|---|---|---|
| `trainId` | ObjectId | Yes | Owned by operator, active |
| `routeId` | ObjectId | Yes | Owned by operator, active |
| `departureAt` | date-time | Yes | Must be in the future |
| `arrivalAt` | date-time | Yes | After `departureAt` |
| `coaches` | array | Yes | 1–10 items; sum of `seatCount` 1–65 |
| `coaches[].code` | string | Yes | 1–4 chars, unique within trip |
| `coaches[].travelClass` | string | Yes | 1–40 chars |
| `coaches[].fare` | integer | Yes | 0–1,000,000 BDT |
| `coaches[].seatCount` | integer | Yes | 1–65 |

- Server derives `operatorId` from the train, origin/destination from the route, `seatOrdinalStart` values, and `seatCount`.
- Creates a `draft` trip and all seats atomically.
- **201** `Trip` + `Location`; **400**; **403**; **404**; **409** `CONFLICT` for a duplicate train/route/departure.

#### `PATCH /trips/{id}`

- Allowed only for `draft` trips (`409 TRIP_PUBLISHED` otherwise).
- Fields: `departureAt?`, `arrivalAt?`, `coaches?`. Changing coaches replaces the seat inventory; allowed only while no booking exists.
- Ownership enforced; **200** `Trip`; **400**; **403**; **404**; **409**.

#### `POST /trips/{id}/publish`

- Requires at least one coach and seat, valid fares, `departureAt > now`; transitions `draft → published`.
- **200** `Trip`; **400** `VALIDATION_FAILED` or `INVALID_STATE_TRANSITION`; **403**; **404**; **409**.

#### `POST /trips/{id}/cancel`

- Owner/admin only. Allowed only if no `confirmed` bookings exist (`409 TRIP_HAS_BOOKINGS`).
- Transitions to `cancelled`; releases any `held` seats of expired/pending bookings. Does not auto-refund (refunds are post-MVP, D-10).
- **200** `Trip`; **403**; **404**; **409**.

#### `DELETE /trips/{id}`

- Draft only; hard-deletes the draft and its unsold seats.
- **204**; **403**; **404**; **409** (`TRIP_PUBLISHED` or `TRIP_HAS_BOOKINGS`).

---

### 9.7 Seat availability

#### `GET /trips/{id}/seats`

| Parameter | Type | Required | Rules |
|---|---|---|---|
| `coachCode` | string | No | 1–4 chars |
| `status` | enum | No | `available`, `held`, `booked` |

- Public for `published`/`completed` trips; `draft`/`cancelled` trips require owner or admin.
- Response groups seats by coach and includes counts. No `bookingId` is ever returned.
- `held` seats are included with their status; the hold expiry is not exposed.

```json
{
  "tripId": "665f…",
  "seatCount": 60,
  "availableCount": 18,
  "heldCount": 3,
  "bookedCount": 39,
  "coaches": [
    {
      "code": "A",
      "travelClass": "economy",
      "fare": 450,
      "seats": [
        { "id": "665f…", "seatNumber": 1, "seatOrdinal": 1, "status": "available" }
      ]
    }
  ]
}
```

- **200** `SeatAvailability`; **400** `VALIDATION_FAILED`; **404**.

---

### 9.8 Bookings

#### `POST /bookings`

Headers: `Idempotency-Key` required.

`BookingCreateRequest`:

| Field | Type | Required | Validation |
|---|---|---|---|
| `tripId` | ObjectId | Yes | Published, not departed |
| `passengers` | array | Yes | 1–6 items (A-1) |
| `passengers[].seatId` | ObjectId | Yes | Belongs to trip; unique within request |
| `passengers[].name` | string | Yes | 2–120 |
| `passengers[].phone` | string | Yes | phone pattern |
| `passengers[].nid` | string | No | 10–20 alphanumeric |

- Server computes `totalAmount` from stored coach fares and ignores any client price.
- Holds seats for exactly 10 minutes (`holdExpiresAt`).
- Rejects a second active `pending_payment` booking by the same passenger for the same trip (`409 CONFLICT`, A-8).
- After commit, creates an SSLCommerz session and returns it; if the gateway fails, the booking stays `pending_payment` and the response is still `201` with `payment: null`.
- Duplicate `Idempotency-Key` with the same payload returns **200** with the original booking and `Idempotent-Replayed: true`; different payload returns **409** `IDEMPOTENCY_CONFLICT`.
- **201** `BookingCreated` (booking plus `payment`, which may be `null`); **400**; **401**; **403** `FORBIDDEN` (operator/admin); **404**; **409** `SEAT_TAKEN` / `CONFLICT` / `IDEMPOTENCY_CONFLICT`; **429**; **503** `SERVICE_UNAVAILABLE` after transaction retries.

#### `GET /bookings`

- Passenger's own bookings only. Filters: `status`, `from`, `to`, `page`, `limit`, `sort` (`createdAt` default desc).
- **200** `BookingList`; **401**.

#### `GET /bookings/{id}`

- Access: owner, admin, or operator who owns the trip (read-only).
- **200** `BookingDetail` (booking + passengers + tickets + trip summary); **403**; **404**.

#### `GET /bookings/{id}/passengers`

- Access: owner/admin/operator owning the trip.
- Operators see `name` and `phone`; `nid` is masked (`****1234`).
- **200** `PassengerList`; **403**; **404**.

#### `GET /bookings/{id}/tickets`

- Returns issued tickets; empty list while `pending_payment`.
- **200** `TicketList`; **403**; **404**.

---

### 9.9 Payments

#### `POST /bookings/{id}/payments`

- Owner only; allowed while `pending_payment` and `holdExpiresAt > now`.
- Creates a new payment attempt with a new `tranId`; does not mutate seats.
- **201** `{ paymentId, bookingId, tranId, amount, currency, checkoutUrl, expiresAt }`.
- **409** `HOLD_EXPIRED` after the hold; **409** `INVALID_STATE_TRANSITION` if already confirmed/failed; **502** `PAYMENT_PROVIDER_ERROR`; **429**; **503** `SERVICE_UNAVAILABLE` after transaction retries.

#### `POST /payments/ipn`

- Called by SSLCommerz, not browsers. Form-encoded payload (`tran_id`, `val_id`, `amount`, `currency`, `status`, …).
- Server validates with SSLCommerz, matches `tranId` + amount + currency, deduplicates, then confirms exactly once.
- Late success after expiry: booking stays `expired`, payment marked `needs_review`, audit alert.
- Always returns **200** for accepted/duplicate/invalid-but-recorded events to stop provider retries. Never confirms from redirect parameters.
- **400** only for a malformed body that cannot be recorded.

#### `GET /payments/success|fail|cancel`

- UX landing redirects only. Return **302** to the web app; never change booking state.
- Query params are not trusted and must not include secrets.

---

### 9.10 Tickets

#### `GET /tickets/{ticketNumber}`

- Access: booking owner, admin, or operator owning the trip.
- **200** `Ticket` (includes `qrPayload` for the owner; operators receive status and seat only); **403**; **404**.

---

### 9.11 Operator oversight (read-only)

#### `GET /operator/bookings`

| Parameter | Type | Rules |
|---|---|---|
| `tripId` | ObjectId | Optional |
| `status` | BookingStatus | Optional |
| `from`, `to` | date | Booking creation range |
| `page`, `limit` | — | Standard |

- Returns only bookings whose trip `operatorId` equals the caller.
- **200** `BookingList`; **401**; **403** `OPERATOR_NOT_APPROVED`/`OPERATOR_SUSPENDED`.

---

### 9.12 Admin operations

| Method | Path | Request | Success |
|---|---|---|---|
| GET | `/admin/users` | `q?`, `role?`, `isActive?`, `page`, `limit` | 200 `AdminUserList` |
| GET | `/admin/users/{id}` | — | 200 `AdminUser` |
| PATCH | `/admin/users/{id}/role` | `{ role }` | 200 `AdminUser` |
| PATCH | `/admin/users/{id}/status` | `{ isActive }` | 200 `AdminUser` |
| GET | `/admin/operators` | `status?` (default `pending`), `page`, `limit` | 200 `OperatorQueueList` |
| POST | `/admin/operators/{id}/approve` | `{ reason? }` | 200 `AdminUser` |
| POST | `/admin/operators/{id}/reject` | `{ reason? }` | 200 `AdminUser` |
| POST | `/admin/operators/{id}/suspend` | `{ reason? }` | 200 `AdminUser` |
| POST | `/admin/operators/{id}/reactivate` | `{ reason? }` | 200 `AdminUser` |
| GET | `/admin/bookings` | `status?`, `pnr?`, `userId?`, `tripId?`, `from?`, `to?`, `page`, `limit` | 200 `AdminBookingList` |
| GET | `/admin/payments` | `status?`, `needsReview?`, `bookingId?`, `from?`, `to?`, `page`, `limit` | 200 `AdminPaymentList` |
| GET | `/admin/audit-logs` | `entityType?`, `entityId?`, `actorId?`, `action?`, `from?`, `to?`, `page`, `limit` | 200 `AuditLogList` |

Rules:

- `role` ∈ `passenger|operator|admin`. An admin cannot change their own role; demoting the last active admin returns `409 CONFLICT`. Setting `operator` sets `operatorStatus: approved`; `RoleUpdateRequest` accepts only `role`.
- `isActive: false` deletes all of the user's sessions in the same transaction as the user update, revoking access immediately for mutations (within 10 s for cached reads).
- Operator transitions: `pending → approved|rejected`; `approved → suspended`; `suspended → approved`; any other transition returns `409 INVALID_STATE_TRANSITION`. Every transition writes an audit record with actor and reason.
- `GET /admin/bookings` returns all bookings with user email and trip summary. `GET /admin/payments` includes `needsReview` for late/ambiguous payments.
- All admin endpoints: **200**; **400**; **401**; **403**; **404**; **409**; and audit writes for mutations.

---

### 9.13 Health

| Method | Path | Success |
|---|---|---|
| GET | `/health` | 200 `{ "status": "ok", "uptimeSeconds": 1234 }` |
| GET | `/ready` | 200 `{ "status": "ready", "database": "ok" }`; 503 `{ "status": "unavailable", "database": "error" }` when the MongoDB ping fails |

Health endpoints are outside `/api/v1`, unauthenticated, and return no secrets. The readiness `503` body is the probe payload above, not the standard error envelope, because orchestrators consume it directly; unexpected liveness failures still use the standard `500 INTERNAL_ERROR` envelope.

---

## 10. Validation Summary

| Input | Rule |
|---|---|
| ObjectId | `^[a-f0-9]{24}$` |
| Email | RFC-compatible, ≤ 254, normalized lowercase |
| Password | 8–72, letter + digit |
| Phone | `^\+?[0-9]{10,15}$` |
| Station code | `^[A-Z0-9]{2,8}$` |
| Train/route code | `^[A-Z0-9-]{2,12}$` |
| PNR | Server-generated `^RT[0-9A-HJKMNP-TV-Z]{8}$` (AD-7); read-only to clients |
| Ticket number | Server-generated `^TKT-[A-Z0-9]{8,16}$`; used only as a lookup path parameter |
| `tripId` | `^[a-f0-9]{24}$`; maps to MongoDB `schedules._id` (`scheduleId`) |
| Date | `^\d{4}-\d{2}-\d{2}$`, valid calendar date, Asia/Dhaka day bounds |
| Date-time | ISO 8601 with timezone; normalized to UTC |
| Money | Integer ≥ 0; max 1,000,000 per fare |
| `totalSeats` | 1–65 |
| `coaches` | 1–10; `Σ seatCount` = `seatCount` ≤ 65 |
| `stops` | 2–20; unique sequence; non-decreasing offsets |
| Booking seats | 1–6 unique seats per request; manifest count equals seat count |
| `page` / `limit` | ≥ 1 / 1–100 |
| `Idempotency-Key` | `^[A-Za-z0-9_-]{8,128}$` |
| Unknown fields | Rejected |

Zod is the single source of truth for these shapes in `packages/contracts`; the backend rejects anything the frontend would have caught.

---

## 11. Pagination and Sorting Defaults

| Endpoint | Default sort | Allowed `sort` values (fixed direction) |
|---|---|---|
| `/stations` | `code asc` | `code asc`, `name asc`, `createdAt desc` |
| `/routes` | `createdAt desc` | `createdAt desc`, `code asc`, `name asc` |
| `/trains` | `createdAt desc` | `createdAt desc`, `code asc`, `name asc` |
| `/trips` (search) | `departureAt asc` | `departureAt asc`, `minFare asc` |
| `/bookings` | `createdAt desc` | `createdAt desc`, `departureAt asc` |
| `/operator/bookings` | `createdAt desc` | `createdAt desc` |
| `/admin/users` | `createdAt desc` | `createdAt desc`, `email asc`, `role asc` |
| `/admin/bookings` | `createdAt desc` | `createdAt desc` |
| `/admin/payments` | `createdAt desc` | `createdAt desc` |
| `/admin/audit-logs` | `createdAt desc` | `createdAt desc` |

`sort` selects a field only; direction is fixed as above, so no separate `order` parameter exists. Any other value returns `400 VALIDATION_FAILED`.

`totalPages = ceil(total / limit)`; `total` is the filtered count.

---

## 12. Idempotency and Concurrency

| Concern | Behaviour |
|---|---|
| Booking replay | `(userId, idempotencyKey)` unique; same payload → 200 original, different → 409 |
| Seat race | Conditional `updateMany` inside a MongoDB transaction; loser gets `409 SEAT_TAKEN` |
| Payment replay | `paymentEvents.dedupeKey` unique; duplicate IPN returns 200 and changes nothing |
| Confirm vs expiry | Both claim `pending_payment`; exactly one wins |
| Admin double-approval | Conditional status transition; second call returns 409 |
| Retry policy | Transaction conflict retried up to 3 times; then 409/503 |

---

## 13. OpenAPI Artifact

`docs/openapi.yaml`:

- OpenAPI **3.0.3**, one server entry, one tag per resource group.
- Cookie security scheme `cookieAuth` (`apiKey` in `cookie`, name `rt.session_token`).
- Better Auth operations (`/api/auth/sign-up/email`, `/api/auth/sign-in/email`, `/api/auth/sign-out`, `/api/auth/get-session`) are documented with Better Auth's payload and error shapes; every `/api/v1` operation uses the shared envelope.
- Every operation has a unique `operationId` and a stable `$ref` response set.
- Shared parameters (`page`, `limit`), error responses, and schemas live in `components`.
- Contract tests compare implemented routes and Zod schemas to this file (AC-17).
- The spec is authored first; changing a route requires updating the spec in the same change.
- Validation: `npx @redocly/cli lint docs/openapi.yaml` reports a valid spec with 5 accepted warnings — the three payment landing endpoints expose only `302`, and `/health` + `/ready` are probes with no `4XX` response. Both are intentional.
- This contract is authoritative for endpoint paths. Where `docs/02-architecture.md` §7 lists a narrower high-level surface, this document adds the `/routes` resource (from the approved `Route` + `Schedule` model), operator booking reads, ticket reads, and admin payment reconciliation.

---

## 14. Traceability (Requirements → Endpoints)

| Requirement | Endpoints |
|---|---|
| FR-AUTH-1…9 | `/api/auth/sign-up/email`, `/api/v1/auth/register-operator`, `/api/auth/sign-in/email`, `/api/auth/sign-out`, `/api/auth/get-session`, `/users/me` |
| FR-CAT-1 | `POST/PATCH/DELETE /stations` (admin only) |
| FR-CAT-2…8 | `/trains`, `/routes`, `/trips`, publish/cancel |
| FR-SRCH-1…4 | `GET /trips`, `GET /trips/{id}` |
| FR-BOOK-1…10 | `POST /bookings`, `GET /bookings*`, `GET /trips/{id}/seats` |
| FR-PAY-1…11 | `/bookings/{id}/payments`, `/payments/ipn`, redirects |
| FR-ADM-1…5 | `/admin/*` |
| C-1…C-10 | Enforced throughout; C-7 casing in §6.2, C-8 audit in admin and catalog mutations |

---

## 15. Open API Decisions

| ID | Decision | Current design | Needs confirmation |
|---|---|---|---|
| API-1 | Public search parameters | `origin`/`destination` take station **codes**, not IDs | Confirm codes are stable enough for URLs |
| API-2 | Status casing | lower_snake in API, uppercase DB enums | Confirm client preference |
| API-3 | Suspended operator login | May log in with passenger-level access; operator routes 403 | Confirm whether login should be denied entirely |
| API-4 | Registration session | No auto-login after register | Confirm UX preference |
| API-5 | Cancelled trip refunds | No automatic refund; manual/admin process post-MVP | Confirm D-10 remains post-MVP |
| API-6 | Passenger edits | Manifest is immutable after booking creation | Confirm whether edits during `pending_payment` are required |
| API-7 | Operator booking visibility | Read-only via `/operator/bookings`; NID masked | Confirm operators need passenger phone for manifests |
| API-8 | Admin payment list | Read-only reconciliation; no manual confirm/refund endpoint | Confirm manual review actions are out of MVP |
| API-9 | REST resource naming | `/trips` is the canonical public resource (AD-2); payload `tripId` maps to MongoDB `schedules._id`. This supersedes the `/schedules` wording in earlier drafts. | Resolved by AD-2 |
| API-10 | Rate-limit headers | Standard `RateLimit-*` names | Confirm edge/proxy support |
| API-11 | Authentication endpoints | Better Auth native paths under `/api/auth/*`; operator registration stays at `/api/v1/auth/register-operator` | Resolved by AD-11 |
| API-12 | Public origin | One gateway origin; services are private and route by path prefix (§1.3) | Resolved by AD-12 |
| API-13 | Session revocation bound | Mutations revalidate; GETs may use a 10 s gateway cache (AC-20) | Resolved by AD-11 |
| API-14 | Internal API contract | `/internal/v1/*` with signed service tokens; not in the public OpenAPI file | Resolved by AD-14 |
