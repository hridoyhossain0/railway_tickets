# 08 — Use Cases (MVP)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 1.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-database-design.md`, `docs/05-api-specification.md`, `docs/07-ui-specification.md`, `docs/openapi.yaml`

> **Scope rule.** This document derives use cases only from approved MVP decisions. It adds no feature, endpoint, role, or business rule. Where source documents disagree, the conflict is recorded in `docs/09-acceptance-criteria.md` §12 and is not resolved here.
>
> **Terminology.** A **trip** is one dated departure (REST `/trips`; persisted `Schedule`). A **PNR** is the booking reference. A **hold** is the 10-minute seat reservation created with a booking. "Manifest" means the passenger records for a booking. Status values are shown as API lowercase values unless a database enum is named.

---

## 1. Actors, Scope, and Conventions

### 1.1 Actors

| Actor | Description | MVP capabilities |
|---|---|---|
| Visitor | Unauthenticated browser user | Search trips, view published trip detail and seat availability, register as passenger or operator |
| Passenger | Authenticated user with role `passenger` | Search, book 1–6 seats, pay, retry payment while held, view own bookings, manifest, and tickets |
| Operator | Authenticated user with role `operator` and `operatorStatus` of `pending`, `approved`, `rejected`, or `suspended` | Approved operators manage own trains, routes, draft trips, publish/cancel own trips, and read bookings on own trips. Pending and suspended operators are read-only. Rejected operators cannot sign in |
| Admin | Authenticated user with role `admin` | Manage users and roles, approve/reject/suspend/reactivate operators, manage stations, oversee all trains/routes/trips, view all bookings/payments, read audit logs |
| System / provider | `booking-service` worker, `trip-service`, and SSLCommerz | Hold expiry, inventory publish/close, IPN delivery and verification (supporting flows in §7) |

### 1.2 In scope

Email/password registration and sign-in with Better Auth database sessions; passenger booking with a 10-minute hold; SSLCommerz hosted payment and verified IPN; operator-owned trains, routes, and schedules; admin station catalog, user/role management, operator approval, oversight, and append-only audit.

### 1.3 Out of scope (must not appear as use-case steps)

Round trips, multi-leg or multi-operator itineraries; ticket cancellation or refunds; email/SMS notifications; social login, MFA, password reset; real-time seat maps or tracking; reports, analytics, revenue settlement; mobile apps, offline mode, localization; waiting lists, discounts, promo codes, loyalty; manual admin payment confirmation or refunds.

### 1.4 Conventions

- **Preconditions** are true before the use case starts. **Postconditions** describe the observable end state on success and on failure.
- The **main success flow** assumes valid input, an authorized actor, and available dependencies. Validation, authorization, and dependency failures are listed as alternative or exception flows.
- Every backend input is validated with Zod, and every protected action is authorized in the owning service, not only at the gateway.
- "Alternative" flows are valid variations or recoverable outcomes; "Exception" flows are denials or failures.
- No use case permits a cross-service database read or a transaction spanning two services.
- A use case does not promise email or SMS delivery; the MVP email port is a no-op.

---

## 2. Use Case Index

### 2.1 Passenger

| ID | Name | Primary requirements |
|---|---|---|
| UC-P-01 | Register a passenger account | FR-AUTH-1, FR-AUTH-2, FR-AUTH-4 |
| UC-P-02 | Sign in | FR-AUTH-3, FR-AUTH-6, FR-AUTH-8 |
| UC-P-03 | Sign out | FR-AUTH-3 |
| UC-P-04 | View and update own profile | FR-AUTH-5 |
| UC-P-05 | Search trips | FR-SRCH-1, FR-SRCH-2, FR-SRCH-3, FR-SRCH-4 |
| UC-P-06 | View trip detail and seat availability | FR-SRCH-2, FR-BOOK-1, FR-BOOK-10 |
| UC-P-07 | Create a booking and hold seats | FR-BOOK-1–FR-BOOK-6, FR-BOOK-9, FR-BOOK-11 |
| UC-P-08 | Pay for a booking | FR-PAY-1–FR-PAY-8, FR-PAY-10, FR-PAY-11 |
| UC-P-09 | Return from payment and verify the outcome | FR-PAY-4, FR-PAY-5, FR-PAY-7, FR-PAY-8 |
| UC-P-10 | View own bookings | FR-BOOK-8, FR-BOOK-10 |
| UC-P-11 | View booking detail, manifest, and tickets | FR-BOOK-8, FR-BOOK-10 |
| UC-P-12 | View and print an e-ticket | FR-PAY-7, FR-BOOK-8 |

### 2.2 Operator

| ID | Name | Primary requirements |
|---|---|---|
| UC-O-01 | Register as an operator | FR-AUTH-7 |
| UC-O-02 | Sign in with operator status handling | FR-AUTH-3, FR-AUTH-8, FR-AUTH-9 |
| UC-O-03 | Manage own trains | FR-CAT-2, FR-CAT-6 |
| UC-O-04 | Manage own routes | FR-CAT-3, FR-CAT-6 |
| UC-O-05 | Create a draft trip | FR-CAT-3, FR-CAT-4, FR-CAT-5 |
| UC-O-06 | View own trips and edit or delete a draft | FR-CAT-3, FR-CAT-6 |
| UC-O-07 | Publish a trip | FR-CAT-7, FR-CAT-5 |
| UC-O-08 | Cancel a published trip | FR-CAT-8, FR-BOOK-2 |
| UC-O-09 | View bookings on own trips | FR-BOOK-8, FR-ADM-3 |
| UC-O-10 | View manifest and tickets on own trips | FR-BOOK-3, FR-BOOK-8 |

### 2.3 Admin

| ID | Name | Primary requirements |
|---|---|---|
| UC-A-01 | List and search users | FR-ADM-1 |
| UC-A-02 | Change a user's role | FR-ADM-1, FR-AUTH-9 |
| UC-A-03 | Activate or deactivate a user account | FR-ADM-1, FR-AUTH-9 |
| UC-A-04 | Review operator applications | FR-ADM-2, FR-AUTH-7 |
| UC-A-05 | Suspend or reactivate an operator | FR-ADM-2, FR-AUTH-8 |
| UC-A-06 | Manage the station catalog | FR-CAT-1, FR-ADM-4 |
| UC-A-07 | Oversee and manage operator resources | FR-CAT-8, FR-ADM-4 |
| UC-A-08 | View all bookings | FR-ADM-3 |
| UC-A-09 | View payments and reconciliation flags | FR-ADM-3, FR-PAY-8 |
| UC-A-10 | View the audit log | FR-ADM-4 |

### 2.4 Supporting system flows

These are not actor-initiated use cases. They are documented because several use cases depend on them and because they carry the concurrency guarantees.

| ID | Name | Related requirements |
|---|---|---|
| SF-01 | Expire holds and release seats | FR-BOOK-6, FR-BOOK-7, FR-BOOK-11 |
| SF-02 | Verify and process a payment IPN | FR-PAY-4–FR-PAY-8, FR-PAY-10 |
| SF-03 | Publish or close trip inventory | FR-CAT-7, FR-CAT-8, FR-BOOK-11 |

---

## 3. Passenger Use Cases

### UC-P-01 — Register a passenger account

**Actor:** Visitor (becomes Passenger)
**Goal:** Create a passenger account so the visitor can sign in and book tickets.
**Requirements:** FR-AUTH-1, FR-AUTH-2, FR-AUTH-4
**Preconditions:** The visitor is not signed in; the email is not already registered; name, email, and password satisfy the approved validation rules.
**Trigger:** The visitor submits the registration form at `/register`.

**Main success flow**

1. The visitor enters full name, email, password, and password confirmation.
2. The client checks required fields, email shape, password length, and confirmation match for UX only.
3. The client calls `POST /api/auth/sign-up/email` with name, email, and password.
4. `auth-service` validates the payload with Zod, normalizes the email to lowercase, and rejects client-supplied `role`, `operatorStatus`, `isActive`, or `companyName`.
5. Better Auth hashes the password and creates a `user` with `role = passenger`, `operatorStatus = none`, and `isActive = true`.
6. The API returns `200` with the user and does **not** create a session or set a cookie.
7. The UI shows "Account created. Sign in to continue." and carries the email to the sign-in screen through short-lived client state only.

**Alternative and exception flows**

- **A1 — Email already registered (case-insensitive):** the API returns `422 USER_ALREADY_EXISTS`; no second user is created; the UI offers "Sign in instead".
- **A2 — Invalid field:** name outside 2–120 characters, invalid or over-254-character email, or password outside 8–72 characters returns `400 VALIDATION_FAILED` with field-level details; no user is created.
- **A3 — Forbidden field supplied:** a payload containing `role`, `operatorStatus`, `isActive`, or `companyName` is rejected with `400`; server defaults remain.
- **A4 — Rate limited:** the API returns `429 RATE_LIMITED` with `Retry-After`; the form stays populated except passwords.
- **E1 — Auth service or database unavailable:** the API returns `503 SERVICE_UNAVAILABLE`; no partial user or account record remains.
- **E2 — Concurrent duplicate registration:** the unique email index allows exactly one user; the other request returns `422`.

**Postconditions**

- **Success:** a passenger user exists with role `passenger`, `operatorStatus = none`, `isActive = true`; the password is stored only as a Better Auth hash; no session exists.
- **Failure:** no user or account is created, and no session is issued.

---

### UC-P-02 — Sign in

**Actor:** Registered user (Passenger, Operator, or Admin)
**Goal:** Authenticate and obtain a 24-hour database session to access role-appropriate pages.
**Requirements:** FR-AUTH-3, FR-AUTH-6, FR-AUTH-8
**Preconditions:** An account exists and is active; the user knows the email and password; the account is not a rejected operator.
**Trigger:** The user submits the sign-in form at `/login`.

**Main success flow**

1. The user enters email and password.
2. The client calls `POST /api/auth/sign-in/email`.
3. Better Auth verifies the password against the stored hash and creates a database `session` with `expiresAt = createdAt + 24 hours` and no sliding refresh.
4. The API returns the user and the opaque session token, and sets the `rt.session_token` cookie with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, and `Max-Age=86400` (`__Secure-` prefix in production).
5. The UI redirects to the validated same-origin `next` path, or to the role home: passenger `/bookings`, operator `/operator`, admin `/admin`.
6. Subsequent requests carry the cookie; the gateway resolves the session and attaches signed identity headers.

**Alternative and exception flows**

- **A1 — Already signed in:** the UI redirects to the role home without showing the form.
- **A2 — Invalid `next`:** an external or malformed return path is rejected and replaced with the role home.
- **A3 — Pending operator:** sign-in succeeds with passenger-level access; the operator console opens read-only with an approval banner; operator writes return `403 OPERATOR_NOT_APPROVED`.
- **A4 — Suspended operator:** sign-in succeeds with passenger-level access; the operator console opens read-only; operator writes return `403 OPERATOR_SUSPENDED`.
- **E1 — Wrong email or password:** the API returns `401` with the same generic message for both cases; no session is created; the email is preserved and the password field is cleared.
- **E2 — Rejected operator:** sign-in is denied with `403 OPERATOR_NOT_APPROVED`; no session is created.
- **E3 — Deactivated user:** sign-in is denied with a generic authentication failure; the reason is not disclosed.
- **E4 — Rate limited:** `429 RATE_LIMITED` after 10 attempts per minute per IP; the UI shows a countdown from `Retry-After`.
- **E5 — Auth service unavailable:** `503 SERVICE_UNAVAILABLE`; no session is created.

**Postconditions**

- **Success:** one session record exists with a 24-hour absolute expiry; the browser holds the httpOnly cookie; identity is available to the gateway.
- **Failure:** no session record is created and no cookie is set.

---

### UC-P-03 — Sign out

**Actor:** Authenticated user
**Goal:** End the current session and clear the browser cookie.
**Requirements:** FR-AUTH-3
**Preconditions:** The caller has a valid session.
**Trigger:** The user selects "Sign out" from the account menu.

**Main success flow**

1. The client calls `POST /api/auth/sign-out` with the session cookie.
2. `auth-service` deletes the session record.
3. The response clears `rt.session_token` and returns `{ "success": true }`.
4. The UI returns to the public site.

**Alternative and exception flows**

- **A1 — Session already expired or revoked:** the API returns `401 UNAUTHENTICATED`; the UI clears local auth state and returns to the public site.
- **A2 — Network failure:** the UI reports that sign-out could not be confirmed and keeps the user signed in; it does not claim success.

**Postconditions**

- **Success:** the session no longer exists; the cookie is cleared; replaying the old cookie returns `401`.
- **Failure:** the existing session remains valid; no false success is shown.

---

### UC-P-04 — View and update own profile

**Actor:** Passenger, Operator, or Admin
**Goal:** View and correct own name, phone, or operator company name without changing identity or role.
**Requirements:** FR-AUTH-5
**Preconditions:** The caller is authenticated.
**Trigger:** The user opens `/account`.

**Main success flow**

1. The client calls `GET /api/v1/users/me` and displays name, email, role, operator status, phone, and company name as applicable.
2. The user edits name, phone, or (for operators) company name.
3. The client calls `PATCH /api/v1/users/me` with only the changed fields.
4. `auth-service` validates the fields with Zod and updates the user record.
5. The API returns the updated user; the UI confirms the change inline.

**Alternative and exception flows**

- **A1 — No changes:** a `PATCH` with an empty body returns `400 VALIDATION_FAILED` or the unchanged user according to the contract; no unintended field changes occur.
- **A2 — Operator updates company name:** allowed for role `operator`; the new name is used on future schedule snapshots, not retroactively on published trips.
- **E1 — Attempt to change role, email, or operator status:** the schema rejects `role`, `email`, `operatorStatus`, and `isActive` with `400`; nothing changes.
- **E2 — Passenger sends `companyName`:** the API returns `403 FORBIDDEN`; no change.
- **E3 — Attempt to edit another user:** no such endpoint exists for non-admins; an admin endpoint is not reachable with a passenger session.
- **E4 — Invalid field:** name outside 2–120 characters or phone outside the approved pattern returns `400` with field details.
- **E5 — Unauthenticated:** `401 UNAUTHENTICATED`.

**Postconditions**

- **Success:** only the caller's own profile fields change; role, email, and operator status are unchanged.
- **Failure:** the profile is unchanged.

---

### UC-P-05 — Search trips

**Actor:** Visitor or Passenger
**Goal:** Find published trips for an origin, destination, and travel date, with live available-seat counts.
**Requirements:** FR-SRCH-1, FR-SRCH-2, FR-SRCH-3, FR-SRCH-4
**Preconditions:** The origin and destination are active station codes and are different; the date is today or later in Asia/Dhaka.
**Trigger:** The user submits the search form; the client navigates to `/search?origin=&destination=&date=`.

**Main success flow**

1. The user selects origin and destination stations and a travel date.
2. The client validates required fields and that origin differs from destination, then navigates with station codes in the URL.
3. The client calls `GET /api/v1/trips?origin=…&destination=…&date=…`.
4. `trip-service` validates the query, interprets the date as an Asia/Dhaka day window, and selects `PUBLISHED` schedules departing after now for that route.
5. `trip-service` calls `booking-service` once for batched availability for the page, with a short timeout and a 10-second in-process cache.
6. `trip-service` drops trips with zero available seats, joins counts and class/fare data, and returns results sorted by departure time ascending by default.
7. The UI renders a timetable with train, operator, times, station names, classes, fares, and available-seat counts.

**Alternative and exception flows**

- **A1 — Optional filters:** `travelClass`, `minAvailableSeats`, `sort=minFare`, `page`, and `limit` are applied within the approved bounds; invalid values return `400`.
- **A2 — No matching trips:** the API returns an empty list; the UI offers previous/next day and a search edit, without inventing availability.
- **A3 — Low availability:** the UI may show "Only N left" when the API count is ≤ 5; it never computes a count on the client.
- **E1 — Missing or malformed parameters:** `400 VALIDATION_FAILED` with field-level details; the UI does not call the API for invalid input.
- **E2 — Past date or invalid calendar date:** `400 INVALID_DATE_RANGE`; the date field shows "Choose today or a later date."
- **E3 — Origin equals destination:** `400 VALIDATION_FAILED`; no search is performed.
- **E4 — Availability dependency unavailable:** `503 SERVICE_UNAVAILABLE`; the UI shows an error and does not display trips without live counts.
- **E5 — Rate limited:** `429 RATE_LIMITED` with `Retry-After`; existing results remain visible if already loaded.

**Postconditions**

- **Success:** the caller receives only matching published, future trips with at least one available seat; no data is written.
- **Failure:** no results are fabricated; the error is explicit.

---

### UC-P-06 — View trip detail and seat availability

**Actor:** Visitor, Passenger, Operator, or Admin
**Goal:** Inspect a trip's schedule, coaches, fares, and seat-level availability before booking.
**Requirements:** FR-SRCH-2, FR-BOOK-1, FR-BOOK-10
**Preconditions:** The trip is `published` or `completed` for public access, or the caller is the owning operator or an admin for draft/cancelled trips.
**Trigger:** The user opens `/trips/[tripId]`.

**Main success flow**

1. The client calls `GET /api/v1/trips/{tripId}` and `GET /api/v1/trips/{tripId}/seats`.
2. The API returns trip detail with train, operator, route, station, times, coaches, classes, and fares.
3. The seat endpoint returns seats grouped by coach with `available`, `held`, or `booked` status and aggregate counts.
4. The UI renders coach tabs and a seat grid (list fallback on mobile), disabling held and booked seats.
5. The user selects up to six seats and sees the server fare for each selected seat.
6. The UI states that continuing creates a 10-minute hold; no seat is reserved by selection alone.

**Alternative and exception flows**

- **A1 — Filter by coach or seat status:** supported within the endpoint's parameters; counts remain consistent with the returned seats.
- **A2 — Seat becomes unavailable after page load:** the selection is not guaranteed; the booking attempt will re-check and may return `409 SEAT_TAKEN`.
- **A3 — Mobile:** the seat grid becomes a labelled list; unavailable seats remain visible but disabled.
- **E1 — Unknown trip:** `404 NOT_FOUND`.
- **E2 — Draft or cancelled trip requested by a non-owner:** `403 FORBIDDEN` without confirming existence.
- **E3 — Trip has departed:** the UI shows a departed state and does not offer booking.
- **E4 — Availability unavailable:** `503 SERVICE_UNAVAILABLE`; the UI does not show a false seat map.
- **E5 — Internal fields requested:** no seat `bookingId`, hold expiry of another user, or internal seat identifier is exposed.

**Postconditions**

- **Success:** the caller has read-only trip and seat information; no seat is held.
- **Failure:** no availability is fabricated.

---

### UC-P-07 — Create a booking and hold seats

**Actor:** Passenger
**Goal:** Reserve one to six specific coach-scoped seats and obtain a payable booking with a 10-minute hold.
**Requirements:** FR-BOOK-1–FR-BOOK-6, FR-BOOK-9, FR-BOOK-11; assumptions A-1, A-8; rules C-3, C-4, C-5
**Preconditions:** The caller is signed in as a passenger; the trip is published, not departed, and its inventory is `OPEN`; the selected seats are `AVAILABLE` and belong to the trip; the passenger has no other `pending_payment` booking for the same trip; an `Idempotency-Key` is available; each seat has a passenger name and phone, with NID optional.
**Trigger:** The passenger submits the passenger-information form at `/checkout/passengers`.

**Main success flow**

1. The passenger selects 1–6 seats and enters one manifest entry per seat: name and phone required, NID optional.
2. The passenger confirms that the manifest cannot be changed after booking.
3. The client sends `POST /api/v1/bookings` with `Idempotency-Key` and the trip and passenger list.
4. `booking-service` validates the payload, confirms the trip inventory is `OPEN` and departs in the future, confirms every seat belongs to the trip, enforces 1–6 unique seats, and confirms the manifest count equals the seat count.
5. In one Prisma transaction on `railway_booking`, the service re-reads the inventory state, checks A-8, inserts the booking with status `pending_payment`, a server-computed total in BDT, a unique PNR, and `holdExpiresAt = now + 10 minutes`.
6. In the same transaction, it conditionally updates the selected seats from `AVAILABLE` to `HELD` with the booking ID and hold expiry; if the claimed count differs from the requested count, the transaction rolls back with `409 SEAT_TAKEN`.
7. After commit, the service creates an SSLCommerz payment session and returns `201` with the booking and either a payment session or `payment: null`.
8. The UI navigates to `/checkout/[bookingId]`, starts the hold countdown from the server's `holdExpiresAt`, and shows the PNR, seats, manifest, and total.

**Alternative and exception flows**

- **A1 — Payment session creation fails after the booking commits:** the response is still `201` with `payment: null`; the booking remains `pending_payment` with seats held; the checkout page can create a session with `POST /bookings/{id}/payments`.
- **A2 — Idempotent replay with the same key and same payload:** the API returns `200` with the original booking and `Idempotent-Replayed: true`; no second booking or hold is created.
- **A3 — Different payload with the same key:** `409 IDEMPOTENCY_CONFLICT`; no new booking.
- **A4 — Multiple seats across coaches:** each seat's fare comes from its coach; the total is the sum; coach-scoped identity is preserved.
- **E1 — One or more seats taken:** `409 SEAT_TAKEN`; the transaction rolls back; no booking and no partial hold remain; the UI refreshes availability and lists lost seats when it can.
- **E2 — Existing `pending_payment` booking for the same trip:** `409 CONFLICT`; the UI links to the existing booking and does not create a second one.
- **E3 — Zero or more than six seats, duplicate seat IDs, or manifest count mismatch:** `400 VALIDATION_FAILED`; no booking.
- **E4 — Seat does not belong to the trip, or trip inventory is closed or departed:** `400` or `409` per contract; no booking and no hold.
- **E5 — Caller is an operator or admin:** `403 FORBIDDEN`; only passengers may book.
- **E6 — Missing or malformed idempotency key:** `400 VALIDATION_FAILED`; no booking.
- **E7 — Write conflict `P2034`:** the service retries up to three times with backoff; after exhaustion it returns `409` or `503` without a duplicate booking.
- **E8 — Booking service unavailable:** `503 SERVICE_UNAVAILABLE`; no booking is created and no seat is held.

**Postconditions**

- **Success:** exactly one booking exists in `pending_payment` with a unique PNR, server-computed total, and `holdExpiresAt` 10 minutes after creation; exactly the requested seats are `HELD` for that booking; the manifest has one entry per seat; no seat is double-held.
- **Failure:** no booking is created and no seat changes state; any transaction partial work is rolled back.

---

### UC-P-08 — Pay for a booking

**Actor:** Passenger
**Goal:** Pay the server-computed amount through SSLCommerz and obtain a confirmed booking with tickets.
**Requirements:** FR-PAY-1–FR-PAY-8, FR-PAY-10, FR-PAY-11; rules C-6, C-7
**Preconditions:** The caller owns the booking; the booking is `pending_payment`; `holdExpiresAt` is in the future; the amount and currency are server-owned.
**Trigger:** The passenger selects "Pay securely" on `/checkout/[bookingId]`.

**Main success flow**

1. The client calls `POST /api/v1/bookings/{bookingId}/payments`.
2. `booking-service` re-checks ownership, `pending_payment` status, and a valid hold.
3. It creates a `Payment` with status `initiated`, a unique server-generated `tranId`, and the booking total in BDT, then returns a hosted checkout URL.
4. The browser is redirected to SSLCommerz; the application never receives or stores card data.
5. The passenger completes payment on the hosted page.
6. SSLCommerz sends a server-to-server IPN to `POST /api/v1/payments/ipn`.
7. `booking-service` validates the IPN server-side, matches `tranId`, amount, and currency, and deduplicates the event.
8. In one transaction, it marks the payment `success`, claims the booking from `pending_payment` to `confirmed` only while the hold is valid, moves the booking's seats from `HELD` to `BOOKED`, issues one ticket per passenger, and updates the inventory booked count.
9. The browser returns to the result page; the UI reads the booking API and shows the verified confirmed state and tickets.

**Alternative and exception flows**

- **A1 — Payment retry while the hold is valid:** the passenger may create another payment attempt on the same booking; a new `tranId` is generated; no new booking is created and seats remain held.
- **A2 — Provider unavailable:** `502 PAYMENT_PROVIDER_ERROR`; the booking stays `pending_payment` and seats stay held; the UI offers retry while the hold lasts.
- **A3 — IPN delayed:** the result page shows "confirmation pending", polls for up to 30 seconds, and never asks the passenger to pay again from an ambiguous state.
- **A4 — Passenger cancels at the provider:** the browser returns with a cancel hint; the booking remains `pending_payment` until it expires or is paid; retry is allowed while the hold is valid.
- **E1 — Hold expired before payment starts:** `409 HOLD_EXPIRED`; no payment is created; the UI offers "Book again".
- **E2 — Booking already confirmed or failed:** `409 INVALID_STATE_TRANSITION`; no second charge or state change.
- **E3 — Forged or invalid IPN:** the event is recorded as unverified; no booking or seat state changes; the provider receives `200` to stop retries.
- **E4 — IPN amount, currency, or `tranId` mismatch:** no confirmation; the event is recorded; an alert is logged for review.
- **E5 — Duplicate or replayed IPN:** `200` with no second confirmation, no second ticket set, and no second seat transition.
- **E6 — Verified success arrives after expiry:** the booking stays `expired`; the payment is marked `needsReview`; seats are not changed; the event is logged for admin review.
- **E7 — Verified failure notification:** the booking becomes `failed` and its held seats are released atomically; the UI offers "Book again".
- **E8 — Rate limited:** `429 RATE_LIMITED` on payment creation after 20 attempts per minute per user; no payment is created.

**Postconditions**

- **Success:** exactly one payment is `success`; the booking is `confirmed` with `confirmedAt`; its seats are `BOOKED`; one ticket exists per passenger; the inventory reflects the booked count.
- **Failure:** the booking is `failed` or `expired` with seats released, or remains `pending_payment` with seats held while the hold is valid; no double charge and no double confirmation.

---

### UC-P-09 — Return from payment and verify the outcome

**Actor:** Passenger
**Goal:** Learn the verified booking outcome after the SSLCommerz redirect without trusting redirect parameters.
**Requirements:** FR-PAY-4, FR-PAY-5, FR-PAY-7, FR-PAY-8
**Preconditions:** The caller owns the booking; the browser has returned from SSLCommerz with a success, fail, or cancel hint.
**Trigger:** The browser opens `/checkout/[bookingId]/result?outcome=…`.

**Main success flow**

1. The UI treats `outcome` only as a hint for initial progress copy.
2. The client calls `GET /api/v1/bookings/{bookingId}` and renders the state returned by the API.
3. If the API returns `confirmed`, the UI shows the confirmed summary, PNR, and ticket links.
4. If the API returns `pending_payment` after a success hint, the UI polls every 2 seconds for up to 30 seconds and stops on `confirmed`, `failed`, or `expired`.
5. If polling times out, the UI shows "We're still confirming your payment" with "Refresh status" and no "Pay again" action.

**Alternative and exception flows**

- **A1 — Fail or cancel hint with a pending API state:** the UI shows the cancelled state and offers retry only while the booking is `pending_payment` and the hold is valid.
- **A2 — API returns `failed`:** the UI shows "Payment wasn't completed" and "Book again"; it does not offer retry on a failed booking.
- **A3 — API returns `expired`:** the UI explains that the hold ended and seats were released; it offers "Book again".
- **E1 — Not owner:** `403` without confirming the booking exists.
- **E2 — Unknown booking:** `404` with links to My bookings and search.
- **E3 — Session expired:** `401`; the UI redirects to sign-in with a return path and does not render booking data from the URL.
- **E4 — Booking API unavailable:** the UI shows a retry state and never infers success or failure from the redirect.

**Postconditions**

- **Success:** the passenger sees the verified state from the booking API; the result page itself changes no booking state.
- **Failure:** no state is inferred from query parameters; the user is given a safe recovery action.

---

### UC-P-10 — View own bookings

**Actor:** Passenger (and, per the role table, an authenticated operator or admin viewing their own historical bookings)
**Goal:** See a paginated list of the caller's bookings and their current statuses.
**Requirements:** FR-BOOK-8, FR-BOOK-10
**Preconditions:** The caller is authenticated.
**Trigger:** The user opens `/bookings`.

**Main success flow**

1. The client calls `GET /api/v1/bookings` with optional `status`, `from`, `to`, `page`, `limit`, and `sort`.
2. `booking-service` scopes the query to the caller's `userId`.
3. The API returns a paginated list with PNR, trip summary, seat count, total, currency, and status.
4. The UI groups by status tabs: all, awaiting payment, confirmed, expired, failed.
5. The UI highlights the most urgent pending-payment booking and the nearest upcoming confirmed trip.

**Alternative and exception flows**

- **A1 — Status filter:** only `pending_payment`, `confirmed`, `expired`, or `failed` are accepted; other values return `400`.
- **A2 — Date range:** `from` after `to` returns `400 INVALID_DATE_RANGE`.
- **A3 — Empty result:** the UI distinguishes "no bookings" from "no results for this filter".
- **E1 — Unauthenticated:** `401`.
- **E2 — Pagination out of range:** `page < 1` or `limit > 100` returns `400`; no data leak.
- **E3 — Booking service unavailable:** `503`; the UI shows a retry state, not an empty list.

**Postconditions**

- **Success:** the caller sees only their own bookings; no other user's booking, manifest, or payment data is returned.
- **Failure:** no data is shown as if it were empty when the service is unavailable.

---

### UC-P-11 — View booking detail, manifest, and tickets

**Actor:** Passenger (owner), Admin, or the Operator who owns the trip
**Goal:** Inspect one booking's journey, manifest, tickets, and status within the caller's access scope.
**Requirements:** FR-BOOK-8, FR-BOOK-10; rules C-3
**Preconditions:** The caller is the booking owner, an admin, or the operator recorded on the booking's trip; the booking exists.
**Trigger:** The user opens `/bookings/[bookingId]` or an operator/admin booking detail.

**Main success flow**

1. The client calls `GET /api/v1/bookings/{bookingId}`.
2. The service authorizes owner, admin, or owning operator and returns the booking with trip summary and status.
3. The client calls `GET /api/v1/bookings/{bookingId}/passengers` and `GET /api/v1/bookings/{bookingId}/tickets`.
4. The manifest shows one entry per seat with name, coach, seat, fare, and phone; NID is shown only to the owner and admin and is masked for operators.
5. The ticket list is empty while `pending_payment` and contains issued tickets after confirmation.
6. The UI offers no edit, cancel, refund, or payment action on a confirmed booking beyond viewing tickets.

**Alternative and exception flows**

- **A1 — Operator view:** read-only; name and phone visible; NID masked; no payment or booking mutation actions.
- **A2 — Admin view:** full booking, manifest, and ticket visibility for oversight; still read-only.
- **A3 — Pending booking:** no tickets yet; the UI explains that tickets are issued after verified payment.
- **E1 — Another passenger's booking:** `403 FORBIDDEN` without confirming existence.
- **E2 — Operator not owning the trip:** `403 FORBIDDEN`.
- **E3 — Unknown booking:** `404 NOT_FOUND`.
- **E4 — Unauthenticated:** `401`.
- **E5 — Booking service unavailable:** `503`; no cached cross-session data is shown.

**Postconditions**

- **Success:** the caller sees only data permitted by role and ownership; no mutation occurs.
- **Failure:** no existence hint or PII is leaked.

---

### UC-P-12 — View and print an e-ticket

**Actor:** Passenger (owner), Admin, or the Operator who owns the trip
**Goal:** Present a valid e-ticket with journey, passenger, seat, PNR, and status.
**Requirements:** FR-PAY-7, FR-BOOK-8
**Preconditions:** The booking is `confirmed` and a ticket has been issued; the caller is the owner, an admin, or the owning operator.
**Trigger:** The user opens `/tickets/[ticketNumber]`.

**Main success flow**

1. The client calls `GET /api/v1/tickets/{ticketNumber}`.
2. The service authorizes the owner, admin, or owning operator and returns the ticket with status and seat.
3. The owner receives the opaque `qrPayload`; the operator receives a limited view without QR; the admin receives the documented admin view.
4. The UI renders ticket number, journey, passenger, coach/seat, fare, PNR, status, and a QR for the owner.
5. The user may print or save as PDF through the browser print dialog.

**Alternative and exception flows**

- **A1 — Ticket status `used`:** the QR is replaced by a "Used" stamp; printing remains available for records.
- **A2 — Ticket status `void`:** the ticket is shown as no longer valid; the QR is hidden.
- **A3 — QR generation fails:** the ticket number and a fallback instruction are shown; the page is still usable.
- **E1 — Booking still `pending_payment`:** no ticket exists; `404` with a link to the booking.
- **E2 — Wrong owner or operator:** `403` without confirming the ticket exists.
- **E3 — Unknown ticket number:** `404`.
- **E4 — Unauthenticated:** `401`.
- **E5 — Ticket service unavailable:** `503`; no stale ticket from another session is shown.

**Postconditions**

- **Success:** the authorized caller views or prints the ticket; no ticket state changes and no "mark as used" action exists.
- **Failure:** no ticket data or QR is disclosed.

## 4. Operator Use Cases

### UC-O-01 — Register as an operator

**Actor:** Visitor (becomes Operator with `pending` status)
**Goal:** Apply for an operator account so the company can publish schedules after admin approval.
**Requirements:** FR-AUTH-7; rule C-1
**Preconditions:** The visitor is not signed in; the email is unused; name, company name, phone, email, and password satisfy the approved validation rules.
**Trigger:** The visitor submits `/register/operator`.

**Main success flow**

1. The visitor enters full name, company name, mobile number, email, password, and confirmation.
2. The client validates the fields for UX only and calls `POST /api/v1/auth/register-operator`.
3. `auth-service` validates with Zod, normalizes the email, and calls Better Auth's server-side sign-up to create the identity.
4. In a second server-side write, it sets `role = operator`, `operatorStatus = pending`, and `companyName`; `phone` is stored on the user.
5. The API returns `201` with the user and does **not** create a session.
6. The UI shows "Application submitted. Sign in to check your approval status."

**Alternative and exception flows**

- **A1 — Duplicate email:** `409 CONFLICT`; the UI offers "Sign in instead"; no second identity is created.
- **A2 — Invalid field:** name or company name outside 2–120 characters, phone outside the approved pattern, invalid email, or password outside 8–72 characters returns `400 VALIDATION_FAILED`; no identity.
- **A3 — Rate limited:** `429 RATE_LIMITED` with `Retry-After`.
- **E1 — Second write fails:** the service deletes the just-created identity as compensation; the API returns a failure and no partial operator account remains.
- **E2 — Auth service unavailable:** `503 SERVICE_UNAVAILABLE`; no identity or operator application remains.

**Postconditions**

- **Success:** an operator user exists with `operatorStatus = pending`, role `operator`, and a company name; no session exists; operator writes are denied until approval.
- **Failure:** no partial operator identity remains.

---

### UC-O-02 — Sign in with operator status handling

**Actor:** Operator
**Goal:** Sign in and reach the correct operator-console state for the account's approval status.
**Requirements:** FR-AUTH-3, FR-AUTH-8, FR-AUTH-9
**Preconditions:** An operator account exists; the account is not rejected or deactivated.
**Trigger:** The operator signs in at `/login`.

**Main success flow**

1. The operator signs in with email and password and receives a 24-hour session as in UC-P-02.
2. The API returns the user with `role = operator` and the current `operatorStatus`.
3. If the status is `approved`, the operator console is fully available and operator writes are authorized by the owning service.
4. If the status is `pending`, the console opens read-only with an approval banner; write controls are disabled and the API would return `403 OPERATOR_NOT_APPROVED`.
5. If the status is `suspended`, the console opens read-only with a suspension banner; operator writes return `403 OPERATOR_SUSPENDED`, while passenger-level access remains.

**Alternative and exception flows**

- **A1 — Status changes during the session:** the next authorized request reflects the current status; a newly approved operator can write without a new sign-in, subject to session validity.
- **E1 — Rejected operator:** sign-in is denied with `403 OPERATOR_NOT_APPROVED`; no session is created.
- **E2 — Deactivated user:** sign-in is denied with a generic authentication failure; sessions are already revoked.
- **E3 — Wrong credentials:** `401` with a generic message; no session.
- **E4 — Rate limited:** `429` after 10 attempts per minute per IP.
- **E5 — Expired session:** `401`; the operator signs in again.

**Postconditions**

- **Success:** a session exists; the console reflects the current operator status; write authorization is enforced by the service on every call.
- **Failure:** no session exists; no operator capability is granted.

---

### UC-O-03 — Manage own trains

**Actor:** Approved Operator
**Goal:** Create, update, and deactivate trains owned by the operator.
**Requirements:** FR-CAT-2, FR-CAT-6
**Preconditions:** The operator is signed in with `operatorStatus = approved`; the train belongs to the caller for update/deactivate.
**Trigger:** The operator opens `/operator/trains`.

**Main success flow**

1. The operator lists own trains with `GET /api/v1/trains`; the service scopes results by the caller's operator ID.
2. The operator creates a train with `POST /api/v1/trains` supplying `code`, `name`, and `totalSeats`.
3. The service validates the code pattern, name length, and `totalSeats` 1–65, and records `operatorId` from the authenticated identity, not from the body.
4. The API returns `201` with the train; the UI adds it to the list.
5. The operator updates `name`, `totalSeats`, or `isActive` with `PATCH /api/v1/trains/{id}`.
6. The operator soft-deactivates a train with `DELETE /api/v1/trains/{id}` when it is not referenced by a non-cancelled trip.
7. Each mutation writes an audit record.

**Alternative and exception flows**

- **A1 — Admin creates a train:** the admin must supply `operatorId`; operators must omit it.
- **A2 — Reduce seat count:** allowed only if the new `totalSeats` is not below the seat count of an active trip using the train.
- **E1 — Pending or suspended operator:** `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED`; no write.
- **E2 — Another operator's train:** `403 FORBIDDEN` on read or write; ownership is never inferred from a client-supplied ID.
- **E3 — Invalid code, name, or `totalSeats`:** `400 VALIDATION_FAILED` with field details.
- **E4 — Duplicate train code for the same operator:** `409 CONFLICT`.
- **E5 — Delete or deactivate a train referenced by a non-cancelled trip:** `409 RESOURCE_IN_USE`.
- **E6 — Attempt to change `operatorId`:** rejected; ownership transfer is not an MVP capability.
- **E7 — Unknown train:** `404 NOT_FOUND`.

**Postconditions**

- **Success:** the train exists or is updated/deactivated with the caller as owner; the change is audited; no other operator's data changes.
- **Failure:** the train is unchanged.

---

### UC-O-04 — Manage own routes

**Actor:** Approved Operator
**Goal:** Define and maintain reusable routes with ordered stops for use by own trips.
**Requirements:** FR-CAT-3, FR-CAT-6; approved `Route` model in `docs/03` and `docs/05`
**Preconditions:** The operator is approved; all referenced stations are active; the route belongs to the caller for update/delete.
**Trigger:** The operator opens `/operator/routes`.

**Main success flow**

1. The operator lists own routes with `GET /api/v1/routes`.
2. The operator creates a route with `code`, `name`, `originStationId`, `destinationStationId`, and 2–20 ordered stops with non-decreasing offsets.
3. The service validates the code pattern, name length, active stations, unique stops, contiguous sequence, offsets, and that the first stop is the origin and the last is the destination.
4. The service records `operatorId` from the authenticated identity and returns `201`.
5. The operator updates `name`, `stops`, `distanceKm`, or `isActive` with `PATCH /api/v1/routes/{id}` while no published trip references a structural change.
6. The operator soft-deactivates an unused route with `DELETE /api/v1/routes/{id}`.
7. Each mutation writes an audit record.

**Alternative and exception flows**

- **A1 — Admin manages a route:** the admin must supply `operatorId` on create and may manage any operator's route for oversight.
- **E1 — Pending or suspended operator:** `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED`.
- **E2 — Another operator's route:** `403 FORBIDDEN`.
- **E3 — Invalid route:** fewer than two or more than the approved stop bound, duplicate station, non-contiguous sequence, decreasing offset, or mismatched first/last station returns `400 VALIDATION_FAILED`.
- **E4 — Inactive or unknown station:** `400` or `404`; no route is saved.
- **E5 — Duplicate route code for the operator:** `409 CONFLICT`.
- **E6 — Change stops while a published trip references the route:** `409 RESOURCE_IN_USE`.
- **E7 — Delete a route referenced by a non-cancelled trip:** `409 RESOURCE_IN_USE`.
- **E8 — Attempt to change `code` or `operatorId`:** rejected.

**Postconditions**

- **Success:** the route exists or is updated/deactivated with the caller as owner; stops and offsets are valid; the change is audited.
- **Failure:** the route is unchanged.

---

### UC-O-05 — Create a draft trip

**Actor:** Approved Operator
**Goal:** Create a dated departure for an own train and route, with coaches, seat classes, fares, and seat inventory.
**Requirements:** FR-CAT-3, FR-CAT-4, FR-CAT-5
**Preconditions:** The operator is approved; the train and route are active and owned by the operator; departure is in the future; arrival is after departure.
**Trigger:** The operator submits `/operator/trips/new`.

**Main success flow**

1. The operator selects an own active train and route and enters departure and arrival date-times.
2. The operator defines 1–10 coaches, each with a unique short code, travel class, integer fare in BDT, and seat count.
3. The client validates the shape for UX only and calls `POST /api/v1/trips`.
4. `trip-service` validates with Zod, confirms ownership and active status through `catalog-service`, and enforces a future departure, `arrivalAt > departureAt`, coach count 1–10, and total seats 1–65.
5. The service derives `operatorId`, origin and destination from the route, `seatCount` as the sum of coach seats, and contiguous `seatOrdinalStart` values.
6. It copies train, route, station, and operator display names into the schedule as snapshots.
7. It creates a `draft` schedule and its seat configuration atomically and returns `201`.
8. The trip is not searchable and has no booking-side inventory until published.

**Alternative and exception flows**

- **A1 — Multiple coaches:** each coach has its own class and fare; seat numbers restart per coach while the ordinal is global to the schedule.
- **A2 — Admin creates a trip:** allowed for oversight; the operator is derived from the selected train, and ownership rules still apply.
- **E1 — Train or route belongs to another operator:** `403 FORBIDDEN`.
- **E2 — Past departure or arrival not after departure:** `400 VALIDATION_FAILED` or `400 INVALID_DATE_RANGE`.
- **E3 — Duplicate train, route, and departure:** `409 CONFLICT`.
- **E4 — Zero coaches, more than ten coaches, zero seats, or more than 65 total seats:** `400 VALIDATION_FAILED`.
- **E5 — Invalid coach code, class, or fare:** `400` with field details.
- **E6 — Inactive or unknown train/route/station:** `400` or `404`.
- **E7 — Pending or suspended operator:** `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED`.

**Postconditions**

- **Success:** a `draft` schedule exists with the operator as owner, a validated coach/seat/fare configuration, and snapshotted display names; no inventory or public availability exists.
- **Failure:** no schedule or seat configuration is created.

---

### UC-O-06 — View own trips and edit or delete a draft

**Actor:** Approved Operator
**Goal:** Review own trips in all statuses and correct or remove a draft before publishing.
**Requirements:** FR-CAT-3, FR-CAT-6; rule I-11
**Preconditions:** The operator is approved and owns the trip.
**Trigger:** The operator opens `/operator/trips` or `/operator/trips/[tripId]`.

**Main success flow**

1. The operator lists own trips with `GET /api/v1/trips?mine=true`, including drafts; the service scopes by the caller's operator ID.
2. The operator opens a trip with `GET /api/v1/trips/{id}` and sees status, times, route, coaches, fares, and seat count.
3. For a `draft`, the operator edits departure, arrival, or coaches with `PATCH /api/v1/trips/{id}`.
4. Changing coaches replaces the seat configuration; the service allows this only while no booking exists.
5. The operator may hard-delete a draft with `DELETE /api/v1/trips/{id}`; unsold seats are removed with it.
6. Each mutation writes an audit record.

**Alternative and exception flows**

- **A1 — View a published trip:** read-only structure; the operator may still view bookings or cancel through UC-O-08.
- **A2 — Admin views or edits:** allowed for oversight, including another operator's draft.
- **E1 — Structural edit of a published trip:** `409 TRIP_PUBLISHED`; coaches, fares, stations, times, and snapshots are immutable after publish.
- **E2 — Edit a draft that already has a booking:** `409` or `400` per contract; the seat configuration is not replaced.
- **E3 — Another operator's trip:** `403 FORBIDDEN`.
- **E4 — Delete a published trip:** `409 TRIP_PUBLISHED`.
- **E5 — Delete a trip with bookings:** `409 TRIP_HAS_BOOKINGS`.
- **E6 — Unknown trip:** `404`.
- **E7 — Pending or suspended operator:** writes return `403`; reads follow the read-only console rules.

**Postconditions**

- **Success:** the draft is updated or deleted; published structures remain unchanged; the change is audited.
- **Failure:** the trip is unchanged.

---

### UC-O-07 — Publish a trip

**Actor:** Approved Operator or Admin
**Goal:** Make a validated draft bookable by creating booking-side inventory and marking the schedule published.
**Requirements:** FR-CAT-7, FR-CAT-5; architecture §6.2
**Preconditions:** The caller owns the trip or is an admin; the trip is `draft`; it has at least one coach and seat, a positive fare, and a future departure.
**Trigger:** The operator selects "Publish" on `/operator/trips/[tripId]`.

**Main success flow**

1. The client calls `POST /api/v1/trips/{id}/publish`.
2. `trip-service` validates ownership and draft state and re-checks at least one coach, one seat, a positive fare, and a future departure.
3. It calls `booking-service` `POST /internal/v1/inventory` with an immutable snapshot of trip, operator, train, stations, times, and coaches, using the idempotency key `publish:<tripId>:<version>`.
4. `booking-service` upserts `trip_inventory` and creates one seat document per coach seat in one transaction, relying on unique `scheduleId + seatOrdinal` and `scheduleId + coachCode + seatNumber`.
5. On success, `trip-service` sets `status = published` and `publishedAt`, then returns `200` with the trip.
6. The trip becomes searchable and seat availability is derived from the new seats.

**Alternative and exception flows**

- **A1 — Retry after an ambiguous failure:** the inventory upsert is idempotent; retrying converges without duplicate seats, and the status update completes.
- **A2 — Admin publishes another operator's trip:** allowed for oversight; the audit record names the admin actor.
- **E1 — Missing coach, seat, or positive fare:** `400 VALIDATION_FAILED`; the trip stays `draft`.
- **E2 — Departure not in the future:** `400`; the trip stays `draft`.
- **E3 — Inventory call fails or times out:** `503 SERVICE_UNAVAILABLE`; the trip stays `draft`; retry is safe.
- **E4 — Trip is already published or cancelled:** `409 INVALID_STATE_TRANSITION`.
- **E5 — Caller does not own the trip and is not an admin:** `403 FORBIDDEN`.
- **E6 — Duplicate publish request arrives concurrently:** the idempotency key and conditional status transition allow one effective publish; the other returns the same published state or a conflict without duplicate inventory.

**Postconditions**

- **Success:** the trip is `published`; one `OPEN` inventory exists; seats are `AVAILABLE`; the trip is searchable and bookable.
- **Failure:** the trip remains `draft`; no partially published inventory is visible; retry is safe.

---

### UC-O-08 — Cancel a published trip

**Actor:** Approved Operator (own trip) or Admin
**Goal:** Stop sales and release holds on a trip that has no confirmed bookings.
**Requirements:** FR-CAT-8; architecture §6.6
**Preconditions:** The caller owns the trip or is an admin; the trip is `published`; no `confirmed` booking exists for it.
**Trigger:** The operator selects "Cancel trip" and confirms the consequence.

**Main success flow**

1. The client calls `POST /api/v1/trips/{id}/cancel`.
2. `trip-service` authorizes the owner or admin and calls `booking-service` `POST /internal/v1/inventory/{tripId}/close`.
3. `booking-service`, in one transaction, checks for any `confirmed` booking for the trip.
4. With no confirmed booking, it sets the inventory to `CLOSED`, marks all `pending_payment` bookings `expired`, and releases their `HELD` seats to `AVAILABLE`.
5. Only after the close succeeds, `trip-service` sets the trip to `cancelled`.
6. The UI shows the cancelled state and explains that no automatic refund is available in the MVP.

**Alternative and exception flows**

- **A1 — Cancel with only pending holds:** allowed; holds are expired and seats released.
- **A2 — Admin cancels another operator's trip:** allowed for oversight; audited with the admin actor.
- **E1 — At least one confirmed booking exists:** `409 TRIP_HAS_BOOKINGS`; the inventory and trip are unchanged.
- **E2 — Inventory close fails or times out:** `503 SERVICE_UNAVAILABLE`; the trip stays `published`; there is no partial cancellation.
- **E3 — Caller is not owner or admin:** `403 FORBIDDEN`.
- **E4 — Trip is already cancelled or completed:** `409 INVALID_STATE_TRANSITION`.
- **E5 — Concurrent booking while cancelling:** the booking transaction re-reads the local inventory `OPEN` flag; after close, no new booking can be created.
- **E6 — Concurrent cancel requests:** the conditional state transition allows one effective cancellation; the other returns a conflict.

**Postconditions**

- **Success:** the trip is `cancelled`; inventory is `CLOSED`; all pending holds are `expired` and their seats released; confirmed bookings did not exist; no refund is executed in the MVP.
- **Failure:** the trip remains `published` and inventory remains `OPEN`; no partial cancellation.

---

### UC-O-09 — View bookings on own trips

**Actor:** Approved Operator
**Goal:** Read bookings made on the operator's own trips for operational support.
**Requirements:** FR-BOOK-8, FR-ADM-3; permission "View all bookings: own schedules only"
**Preconditions:** The operator is approved; bookings exist on trips whose `operatorId` matches the caller.
**Trigger:** The operator opens `/operator/bookings`.

**Main success flow**

1. The client calls `GET /api/v1/operator/bookings` with optional `tripId`, `status`, `from`, `to`, `page`, and `limit`.
2. `booking-service` scopes results to bookings whose recorded `operatorId` equals the caller.
3. The API returns a paginated list with PNR, trip, status, seat count, and total.
4. The operator opens a booking detail within the same scope.

**Alternative and exception flows**

- **A1 — Filter by trip or status:** supported; results remain scoped to the caller's trips.
- **A2 — Empty result:** the UI shows an empty state, not another operator's data.
- **E1 — Pending operator:** `403 OPERATOR_NOT_APPROVED`; the console item is disabled.
- **E2 — Suspended operator:** `403 OPERATOR_SUSPENDED`.
- **E3 — Booking on another operator's trip:** not returned; direct access returns `403`.
- **E4 — Invalid pagination or filter:** `400 VALIDATION_FAILED`.
- **E5 — Unauthenticated:** `401`.

**Postconditions**

- **Success:** the operator sees only read-only bookings on own trips.
- **Failure:** no booking from another operator is disclosed.

---

### UC-O-10 — View manifest and tickets on own trips

**Actor:** Approved Operator
**Goal:** Read the passenger manifest and issued tickets for a booking on an own trip, without changing them.
**Requirements:** FR-BOOK-3, FR-BOOK-8; rules C-3, PII masking
**Preconditions:** The operator is approved; the booking's recorded `operatorId` matches the caller; the booking exists.
**Trigger:** The operator opens a booking from `/operator/bookings`.

**Main success flow**

1. The client calls `GET /api/v1/bookings/{id}`; the service authorizes the owning operator read-only.
2. The client calls `GET /api/v1/bookings/{id}/passengers` and sees name, phone, coach, seat, and fare per passenger.
3. NID is masked for the operator; it is not returned in full.
4. The client calls `GET /api/v1/bookings/{id}/tickets` and sees issued tickets with status and seat.
5. The operator may open `GET /api/v1/tickets/{ticketNumber}` for a limited view without the QR payload.

**Alternative and exception flows**

- **A1 — Pending booking:** the ticket list is empty; the manifest is still visible.
- **A2 — Admin view:** the admin sees the full documented admin view, not the operator-limited view.
- **E1 — Booking on another operator's trip:** `403 FORBIDDEN`.
- **E2 — Attempt to create, edit, cancel, or pay:** no operator endpoint exists for these actions; any attempted mutation returns `403`.
- **E3 — Unknown booking or ticket:** `404`.
- **E4 — Unauthenticated:** `401`.
- **E5 — Pending or suspended operator:** `403` per operator-status rules.

**Postconditions**

- **Success:** the operator has a read-only manifest and ticket view scoped to own trips; NID remains masked.
- **Failure:** no passenger or ticket data is disclosed.

## 5. Admin Use Cases

### UC-A-01 — List and search users

**Actor:** Admin
**Goal:** Find users by name, email, role, or active state for oversight and support.
**Requirements:** FR-ADM-1
**Preconditions:** The caller is authenticated with role `admin`.
**Trigger:** The admin opens `/admin/users`.

**Main success flow**

1. The client calls `GET /api/v1/admin/users` with optional `q`, `role`, `isActive`, `page`, and `limit`.
2. `auth-service` validates the filters and returns a paginated list with user ID, name, email, role, operator status, and active state.
3. The admin opens a user with `GET /api/v1/admin/users/{id}`.
4. The detail shows identity, role, operator status, company name when applicable, active state, and timestamps.

**Alternative and exception flows**

- **A1 — Filter by role or active state:** supported within the approved enum and boolean values.
- **A2 — Empty result:** the UI shows an empty state with a clear-filter action.
- **E1 — Non-admin caller:** `403 FORBIDDEN`; no user list is returned.
- **E2 — Unauthenticated:** `401 UNAUTHENTICATED`.
- **E3 — Invalid filter or pagination:** `400 VALIDATION_FAILED` with field details.
- **E4 — Unknown user ID:** `404 NOT_FOUND`.

**Postconditions**

- **Success:** the admin sees the requested user data; no user record changes.
- **Failure:** no user data is disclosed to a non-admin.

---

### UC-A-02 — Change a user's role

**Actor:** Admin
**Goal:** Move a user between `passenger`, `operator`, and `admin` while preserving system safety.
**Requirements:** FR-ADM-1, FR-AUTH-9; API §9.12
**Preconditions:** The caller is an admin; the target user exists; the target is not the caller; the change does not demote the last active admin.
**Trigger:** The admin selects a new role on `/admin/users/[userId]` and confirms.

**Main success flow**

1. The admin submits `PATCH /api/v1/admin/users/{id}/role` with `{ "role": "passenger" | "operator" | "admin" }`.
2. `auth-service` validates the enum and the safety rules: no self-role change and no demotion of the last active admin.
3. Setting `role = operator` also sets `operatorStatus = approved`, per the approved contract.
4. In one transaction on `railway_auth`, the service updates the user and deletes all of that user's sessions.
5. The API returns `200` with the updated user.
6. An audit entry records actor, action, entity, before/after role, and timestamp.

**Alternative and exception flows**

- **A1 — Role change to `operator`:** the account becomes an approved operator and can use operator tools after signing in again.
- **E1 — Admin changes their own role:** `409 CONFLICT` or `403 FORBIDDEN` per contract; no change.
- **E2 — Demoting the last active admin:** `409 CONFLICT`; no change.
- **E3 — Invalid role value:** `400 VALIDATION_FAILED`.
- **E4 — Non-admin caller:** `403 FORBIDDEN`.
- **E5 — Unknown user:** `404 NOT_FOUND`.
- **E6 — Concurrent demotions of the last two admins:** the conditional update allows at most one; the other returns `409`.
- **E7 — Audit write fails after the role change commits:** the role change remains; the audit failure is logged and retried; it never rolls back the role change.

**Postconditions**

- **Success:** the user's role is changed; all prior sessions are deleted; the next request returns `401` and the user must sign in again; an audit entry exists.
- **Failure:** the role and sessions are unchanged.

---

### UC-A-03 — Activate or deactivate a user account

**Actor:** Admin
**Goal:** Enable or disable a user's access, revoking sessions immediately on deactivation.
**Requirements:** FR-ADM-1, FR-AUTH-9
**Preconditions:** The caller is an admin; the target user exists.
**Trigger:** The admin toggles account status on `/admin/users/[userId]` and confirms the consequence.

**Main success flow**

1. The admin submits `PATCH /api/v1/admin/users/{id}/status` with `{ "isActive": true | false }`.
2. `auth-service` validates the payload and updates `isActive`.
3. When `isActive` becomes `false`, the service deletes all of the user's sessions in the same transaction.
4. The API returns `200` with the updated user.
5. An audit entry records the actor, action, entity, and new status.

**Alternative and exception flows**

- **A1 — Reactivation:** sets `isActive = true`; the user can sign in again, subject to role and operator status.
- **A2 — Deactivation of an operator:** also ends operator access; a suspended or deactivated operator cannot perform operator writes.
- **E1 — Non-admin caller:** `403 FORBIDDEN`.
- **E2 — Unknown user:** `404 NOT_FOUND`.
- **E3 — Invalid `isActive` value:** `400 VALIDATION_FAILED`.
- **E4 — Self-deactivation:** the approved documents do not define this case; it is recorded as an open question in `docs/09` §12 and is not invented here.
- **E5 — Audit write fails:** the status change remains; the failure is logged and retried.

**Postconditions**

- **Success:** the account's active state changes; on deactivation all sessions are deleted and the next request returns `401`; sign-in is denied while inactive.
- **Failure:** the account state and sessions are unchanged.

---

### UC-A-04 — Review operator applications

**Actor:** Admin
**Goal:** Approve or reject pending operator applications with a recorded reason.
**Requirements:** FR-ADM-2, FR-AUTH-7; rule C-1
**Preconditions:** The caller is an admin; the target user has role `operator` and `operatorStatus = pending`.
**Trigger:** The admin opens `/admin/operators`.

**Main success flow**

1. The client calls `GET /api/v1/admin/operators?status=pending`; the queue defaults to pending applications.
2. The admin opens an application and reviews name, company name, phone, email, and status.
3. The admin selects **Approve** or **Reject** and optionally supplies a reason.
4. The service performs a conditional transition: `pending → approved` or `pending → rejected`.
5. The API returns `200` with the updated user; an audit entry records actor, action, entity, reason, and timestamp.
6. The approved operator may sign in and use operator tools; a rejected operator is denied sign-in.

**Alternative and exception flows**

- **A1 — Approve:** `operatorStatus = approved`; the operator can create trains, routes, and trips.
- **A2 — Reject:** `operatorStatus = rejected`; sign-in returns `403 OPERATOR_NOT_APPROVED`; no operator capability.
- **E1 — Application already decided:** `409 INVALID_STATE_TRANSITION`; no second decision.
- **E2 — Concurrent approve and reject:** the conditional transition allows exactly one; the other returns `409`.
- **E3 — Non-admin caller:** `403 FORBIDDEN`.
- **E4 — Unknown operator:** `404 NOT_FOUND`.
- **E5 — Invalid reason or payload:** `400 VALIDATION_FAILED`; no transition.
- **E6 — Audit write fails:** the decision remains; the failure is logged and retried.

**Postconditions**

- **Success:** the operator status is `approved` or `rejected`; an audit entry exists; the operator's access matches the new status.
- **Failure:** the status remains `pending`; no partial decision.

---

### UC-A-05 — Suspend or reactivate an operator

**Actor:** Admin
**Goal:** Remove or restore operator write capability for an approved operator without deleting the account.
**Requirements:** FR-ADM-2, FR-AUTH-8
**Preconditions:** The caller is an admin; the target operator is `approved` (to suspend) or `suspended` (to reactivate).
**Trigger:** The admin selects **Suspend** or **Reactivate** on `/admin/operators/[operatorId]`.

**Main success flow**

1. The admin submits `POST /api/v1/admin/operators/{id}/suspend` or `/reactivate`, optionally with a reason.
2. The service performs the allowed transition: `approved → suspended` or `suspended → approved`.
3. On suspension, all of the operator's sessions are deleted in the same transaction as the status update.
4. The API returns `200` with the updated user; an audit entry records actor, action, entity, reason, and timestamp.
5. A suspended operator may sign in with passenger-level access only; every operator write returns `403 OPERATOR_SUSPENDED`.
6. A reactivated operator regains approved operator capabilities after signing in.

**Alternative and exception flows**

- **A1 — Reactivate:** `suspended → approved`; the operator console becomes writable again.
- **E1 — Invalid transition, such as suspending a pending or rejected operator:** `409 INVALID_STATE_TRANSITION`.
- **E2 — Double suspension or double reactivation:** the second call returns `409`; no duplicate state change.
- **E3 — Non-admin caller:** `403 FORBIDDEN`.
- **E4 — Unknown operator:** `404 NOT_FOUND`.
- **E5 — Audit write fails:** the status change remains; the failure is logged and retried.

**Postconditions**

- **Success:** the operator status is `suspended` or `approved`; suspension revokes sessions and blocks operator writes; reactivation restores the approved capability.
- **Failure:** the operator status and sessions are unchanged.

---

### UC-A-06 — Manage the station catalog

**Actor:** Admin
**Goal:** Create, update, and deactivate the stations used by routes and trips.
**Requirements:** FR-CAT-1, FR-ADM-4; rule C-2
**Preconditions:** The caller is an admin.
**Trigger:** The admin opens `/admin/stations`.

**Main success flow**

1. The admin lists stations with `GET /api/v1/stations`; the public list shows active stations only.
2. The admin creates a station with `POST /api/v1/stations` supplying `code`, `name`, and `city`.
3. `catalog-service` validates the uppercase code pattern, name length, and city length, and checks code uniqueness.
4. The API returns `201` with the station and a `Location` header.
5. The admin updates `name`, `city`, or `isActive` with `PATCH /api/v1/stations/{id}`.
6. The admin soft-deactivates a station with `DELETE /api/v1/stations/{id}` when no active route references it.
7. Each mutation writes an audit entry with actor, action, entity, and timestamp.

**Alternative and exception flows**

- **A1 — Rename a station:** future schedules snapshot the new name; existing schedule snapshots remain unchanged (accepted trade-off DB-A3).
- **E1 — Operator or passenger attempts a station write:** `403 FORBIDDEN`; operators cannot create stations.
- **E2 — Duplicate station code:** `409 CONFLICT`.
- **E3 — Invalid code, name, or city:** `400 VALIDATION_FAILED` with field details.
- **E4 — Deactivate a station referenced by an active route:** `409 RESOURCE_IN_USE`.
- **E5 — Unknown station:** `404 NOT_FOUND`.
- **E6 — Unauthenticated:** `401`.
- **E7 — Audit write fails:** the station change remains; the failure is logged and retried.

**Postconditions**

- **Success:** the station is created, updated, or soft-deactivated; public reads show active stations only; the change is audited.
- **Failure:** the station is unchanged.

---

### UC-A-07 — Oversee and manage operator resources

**Actor:** Admin
**Goal:** Inspect and, when necessary, correct any operator's trains, routes, and trips for oversight.
**Requirements:** FR-CAT-8, FR-ADM-4; permission "Manage other operators' resources"
**Preconditions:** The caller is an admin; the target resource exists.
**Trigger:** The admin opens `/admin/trains`, `/admin/routes`, or `/admin/trips`.

**Main success flow**

1. The admin lists and filters trains, routes, and trips across operators.
2. The admin opens a resource and reviews ownership, status, configuration, and related trips or bookings.
3. For a train or route, the admin may update or soft-deactivate it; on create, the admin supplies the target `operatorId`.
4. For a trip, the admin may edit a draft, publish, cancel, or delete a draft under the same structural rules as the owner.
5. Every mutation is authorized by role and audited with the admin as actor.

**Alternative and exception flows**

- **A1 — Admin creates a train or route for an operator:** `operatorId` is required in the body; ownership is recorded for that operator.
- **A2 — Admin publishes or cancels another operator's trip:** allowed for oversight; the audit actor is the admin.
- **E1 — Non-admin caller:** `403 FORBIDDEN`.
- **E2 — Invalid payload:** `400 VALIDATION_FAILED`.
- **E3 — Unknown resource:** `404 NOT_FOUND`.
- **E4 — Resource in use:** `409 RESOURCE_IN_USE` for a train, route, or station referenced by a non-cancelled trip.
- **E5 — Structural edit of a published trip:** `409 TRIP_PUBLISHED`.
- **E6 — Cancel a trip with confirmed bookings:** `409 TRIP_HAS_BOOKINGS`.
- **E7 — Audit write fails:** the business change remains; the failure is logged and retried.

**Postconditions**

- **Success:** the admin's change is applied under the same invariants as an owner's change and is audited.
- **Failure:** the resource is unchanged.

---

### UC-A-08 — View all bookings

**Actor:** Admin
**Goal:** Find and inspect any booking for support, dispute resolution, and oversight.
**Requirements:** FR-ADM-3
**Preconditions:** The caller is an admin.
**Trigger:** The admin opens `/admin/bookings`.

**Main success flow**

1. The client calls `GET /api/v1/admin/bookings` with optional `status`, `pnr`, `userId`, `tripId`, `from`, `to`, `page`, and `limit`.
2. `booking-service` returns a paginated list with PNR, user email, trip summary, status, seat count, total, and timestamps.
3. The admin opens a booking with `GET /api/v1/bookings/{id}`.
4. The admin may view the manifest and tickets with `GET /api/v1/bookings/{id}/passengers` and `/tickets`.
5. The admin view is read-only; no manual confirmation, cancellation, or refund action exists in the MVP.

**Alternative and exception flows**

- **A1 — Search by PNR or user:** supported by the approved filters.
- **A2 — Empty result:** the UI shows an empty state.
- **E1 — Non-admin caller:** `403 FORBIDDEN`.
- **E2 — Invalid filter or pagination:** `400 VALIDATION_FAILED`.
- **E3 — Unknown booking:** `404 NOT_FOUND`.
- **E4 — Unauthenticated:** `401`.
- **E5 — Booking service unavailable:** `503`; the UI shows a retry state.

**Postconditions**

- **Success:** the admin sees the requested booking data within the approved admin scope; no state changes.
- **Failure:** no booking data is disclosed to a non-admin.

---

### UC-A-09 — View payments and reconciliation flags

**Actor:** Admin
**Goal:** Review payment attempts and identify late or ambiguous payments that need manual attention.
**Requirements:** FR-ADM-3, FR-PAY-8; architecture §6.7
**Preconditions:** The caller is an admin.
**Trigger:** The admin opens `/admin/payments`.

**Main success flow**

1. The client calls `GET /api/v1/admin/payments` with optional `status`, `needsReview`, `bookingId`, `from`, `to`, `page`, and `limit`.
2. `booking-service` returns a paginated list with payment ID, booking ID, `tranId`, amount, currency, status, `needsReview`, and timestamps.
3. The admin filters `needsReview = true` to see late successes or ambiguous events.
4. The admin opens the related booking for context.
5. The view is read-only; no manual confirm, refund, or reversal endpoint exists in the MVP.

**Alternative and exception flows**

- **A1 — Late payment after expiry:** the payment may be `success` with `needsReview = true` while the booking remains `expired`; the admin sees both facts.
- **A2 — Failed or cancelled payment:** visible with its status; no action is offered.
- **E1 — Non-admin caller:** `403 FORBIDDEN`.
- **E2 — Invalid filter:** `400 VALIDATION_FAILED`.
- **E3 — Unknown booking or payment:** `404` or an empty list per contract.
- **E4 — Unauthenticated:** `401`.
- **E5 — Payment service unavailable:** `503`; no stale data is presented as current.

**Postconditions**

- **Success:** the admin has a read-only reconciliation view; no payment or booking state changes.
- **Failure:** no payment data is disclosed to a non-admin.

---

### UC-A-10 — View the audit log

**Actor:** Admin
**Goal:** Inspect the append-only record of security-relevant and catalog mutations.
**Requirements:** FR-ADM-4; rules C-8, AD-10
**Preconditions:** The caller is an admin; audit entries exist.
**Trigger:** The admin opens `/admin/audit-logs`.

**Main success flow**

1. The client calls `GET /api/v1/admin/audit-logs` with optional `entityType`, `entityId`, `actorId`, `action`, `from`, `to`, `page`, and `limit`.
2. `audit-service` returns a paginated list with actor ID, actor role, action, entity type, entity ID, before/after summary, IP where recorded, and timestamp.
3. The admin filters by entity, actor, action, or date to investigate a change.
4. The admin opens an entry's detail; the payload is redacted of secrets and sensitive PII.
5. No edit or delete action is available.

**Alternative and exception flows**

- **A1 — Role or ownership change:** visible with before/after values.
- **A2 — Station, train, route, or schedule mutation:** visible with actor and entity.
- **E1 — Non-admin caller:** `403 FORBIDDEN`.
- **E2 — Invalid filter:** `400 VALIDATION_FAILED`.
- **E3 — No matching entries:** empty list, not an error.
- **E4 — Audit service unavailable:** `503`; the UI does not show incomplete data as complete.
- **E5 — Attempt to mutate an audit entry:** no endpoint exists; the collection is append-only.

**Postconditions**

- **Success:** the admin sees the requested audit history; no audit entry changes.
- **Failure:** no audit data is disclosed to a non-admin.

---

## 6. Traceability: Use Cases to Functional Requirements

| Requirement group | Covered by |
|---|---|
| FR-AUTH-1–FR-AUTH-4 | UC-P-01, UC-P-02, UC-O-01 |
| FR-AUTH-5 | UC-P-04 |
| FR-AUTH-6 | UC-P-02, UC-P-03, all protected use cases |
| FR-AUTH-7 | UC-O-01, UC-A-04 |
| FR-AUTH-8 | UC-P-02, UC-O-02, UC-A-05 |
| FR-AUTH-9 | UC-P-02, UC-A-02, UC-A-03, UC-A-05 |
| FR-CAT-1 | UC-A-06 |
| FR-CAT-2 | UC-O-03, UC-A-07 |
| FR-CAT-3 | UC-O-04, UC-O-05, UC-O-06, UC-A-07 |
| FR-CAT-4 | UC-O-05 |
| FR-CAT-5 | UC-O-05, UC-O-07 |
| FR-CAT-6 | UC-O-03, UC-O-04, UC-O-06, UC-A-07 |
| FR-CAT-7 | UC-O-07, SF-03 |
| FR-CAT-8 | UC-O-08, UC-A-07 |
| FR-SRCH-1–FR-SRCH-4 | UC-P-05, UC-P-06 |
| FR-BOOK-1 | UC-P-06, UC-P-07 |
| FR-BOOK-2 | UC-P-07, SF-01 |
| FR-BOOK-3 | UC-P-07, UC-O-10, UC-P-11 |
| FR-BOOK-4–FR-BOOK-6 | UC-P-07 |
| FR-BOOK-7 | SF-01, UC-P-08 |
| FR-BOOK-8 | UC-P-10, UC-P-11, UC-O-09, UC-O-10, UC-A-08 |
| FR-BOOK-9 | UC-P-07 |
| FR-BOOK-10 | UC-P-06, UC-P-10, UC-P-11 |
| FR-BOOK-11 | UC-P-07, UC-P-08, SF-01, SF-02, SF-03 |
| FR-PAY-1–FR-PAY-3 | UC-P-08 |
| FR-PAY-4–FR-PAY-8 | UC-P-08, UC-P-09, SF-02 |
| FR-PAY-9 | UC-P-08 |
| FR-PAY-10–FR-PAY-11 | UC-P-08, SF-02 |
| FR-ADM-1 | UC-A-01, UC-A-02, UC-A-03 |
| FR-ADM-2 | UC-A-04, UC-A-05 |
| FR-ADM-3 | UC-A-08, UC-A-09 |
| FR-ADM-4 | UC-A-06, UC-A-07, UC-A-10 |
| FR-ADM-5 | All admin use cases |

---

## 7. Supporting System Flows

### SF-01 — Expire holds and release seats

**Actor:** `booking-service` worker (system)
**Goal:** Release seats whose 10-minute hold has expired and mark the bookings `expired`.
**Requirements:** FR-BOOK-6, FR-BOOK-7, FR-BOOK-11; rule C-4
**Preconditions:** The worker is running; a `JobLock` lease is available; at least one booking is `pending_payment` with `holdExpiresAt <= now`.
**Trigger:** The worker interval fires every 60 seconds.

**Main success flow**

1. The worker acquires or renews the `hold-cleanup` job lease so overlapping instances cannot run the same batch.
2. It queries `pending_payment` bookings with `holdExpiresAt <= now`, oldest first, in batches of 100.
3. For each booking, in one transaction, it conditionally updates the booking from `pending_payment` to `expired`.
4. Only if that update claims the booking, it releases that booking's `HELD` seats to `AVAILABLE`, clearing `bookingId` and `holdExpiresAt`.
5. It continues with the next booking and releases the lease at the end of the run.

**Alternative and exception flows**

- **A1 — No expired holds:** the run is a no-op.
- **A2 — Lease held by another instance:** the worker skips this cycle.
- **E1 — A booking is confirmed concurrently:** the conditional claim fails; no seats are released; the confirmed booking and its seats are untouched.
- **E2 — A booking is already expired:** the conditional claim fails; the job is idempotent.
- **E3 — Database error:** the current booking transaction rolls back; the worker retries on the next cycle; no partial release.
- **E4 — Worker outage:** booking traffic continues; expired seats may remain held until the worker resumes; no oversell occurs because booking creation still checks seat status.
- **E5 — Two workers run:** the lease allows one effective run; conditional updates make duplicate release impossible.

**Postconditions**

- **Success:** every claimed expired booking is `expired`; only its seats are `AVAILABLE`; confirmed bookings and their seats are unchanged.
- **Failure:** no partial release; the next cycle retries.

---

### SF-02 — Verify and process a payment IPN

**Actor:** SSLCommerz (external) and `booking-service` (system)
**Goal:** Confirm a booking exactly once from a verified payment notification, or record a failure or late payment safely.
**Requirements:** FR-PAY-4–FR-PAY-8, FR-PAY-10
**Preconditions:** A payment attempt exists with a unique `tranId`; an IPN or callback reaches `POST /api/v1/payments/ipn`.
**Trigger:** SSLCommerz posts a form-encoded notification.

**Main success flow**

1. `booking-service` parses the form body and records the event with a unique `dedupeKey`.
2. It validates the notification server-side with SSLCommerz and compares `tranId`, amount, and currency to the stored payment and booking.
3. On verified success, in one transaction, it marks the payment `success`, claims the booking from `pending_payment` to `confirmed` while `holdExpiresAt > now`, moves the booking's seats from `HELD` to `BOOKED`, issues one ticket per passenger, and updates the inventory booked count.
4. It returns `200` to the provider so retries stop.

**Alternative and exception flows**

- **A1 — Duplicate IPN:** the unique `dedupeKey` rejects the duplicate; the handler returns `200` with no state change.
- **A2 — Verified failure notification:** the booking becomes `failed` and its held seats are released atomically.
- **A3 — Late verified success after expiry:** the booking stays `expired`; the payment is marked `needsReview = true`; seats are not changed; an admin alert is recorded.
- **A4 — Browser redirect only:** success/fail/cancel landing pages never change booking state.
- **E1 — Forged or invalid notification:** the event is recorded as unverified; no state change; `200` is returned to stop provider retries.
- **E2 — Amount, currency, or `tranId` mismatch:** no confirmation; the event is recorded; an alert is logged.
- **E3 — Provider validation timeout:** no confirmation; the booking remains pending; the provider may retry.
- **E4 — Malformed body that cannot be recorded:** `400`; nothing changes.
- **E5 — Concurrent duplicate IPNs:** exactly one claims the payment and booking; the other observes the terminal state and returns `200` without a second ticket set.

**Postconditions**

- **Success:** at most one payment is `success`; the booking is `confirmed` with one ticket per passenger and seats `BOOKED`, or the failure/late path is recorded without changing seats.
- **Failure:** no double confirmation, no double charge, and no seat change on an unverified or late event.

---

### SF-03 — Publish or close trip inventory

**Actor:** `trip-service` and `booking-service` (system)
**Goal:** Keep booking-side inventory consistent with the published or cancelled schedule without a distributed transaction.
**Requirements:** FR-CAT-7, FR-CAT-8, FR-BOOK-11; architecture §6.2, §6.6
**Preconditions:** A draft is being published, or a published trip is being cancelled; the caller is authorized.
**Trigger:** `POST /trips/{id}/publish` or `POST /trips/{id}/cancel`.

**Main success flow — publish**

1. `trip-service` validates the draft and calls `booking-service` with an immutable snapshot and idempotency key `publish:<tripId>:<version>`.
2. `booking-service` upserts `trip_inventory` by `tripId` and creates one seat per coach seat in one transaction.
3. Unique indexes on `scheduleId + seatOrdinal` and `scheduleId + coachCode + seatNumber` prevent duplicates.
4. On success, `trip-service` marks the schedule `published`.

**Main success flow — cancel**

1. `trip-service` calls `booking-service` to close the inventory.
2. `booking-service`, in one transaction, rejects the close if any `confirmed` booking exists; otherwise it sets the inventory `CLOSED`, expires pending bookings, and releases their held seats.
3. On success, `trip-service` marks the schedule `cancelled`.

**Alternative and exception flows**

- **A1 — Retry publish:** the upsert is idempotent; a retry creates no duplicate seats and converges to published.
- **A2 — Orphan inventory for a deleted draft:** removed by `DELETE /internal/v1/inventory/{tripId}` when the draft is deleted.
- **E1 — Booking service unavailable during publish:** `503`; the trip stays `draft`; retry is safe.
- **E2 — Booking service unavailable during cancel:** `503`; the trip stays `published`; no partial cancellation.
- **E3 — Confirmed bookings exist at cancel:** `409 TRIP_HAS_BOOKINGS`; inventory remains `OPEN`.
- **E4 — Concurrent booking and cancel:** the booking transaction re-reads the local inventory `OPEN` flag; after close, no new booking succeeds.
- **E5 — Concurrent publish requests:** the idempotency key and conditional status transition allow one effective publish.

**Postconditions**

- **Success:** published trips have one `OPEN` inventory and a complete seat set; cancelled trips have a `CLOSED` inventory with no active holds.
- **Failure:** the schedule status and inventory remain consistent; no partial publish or cancel.

---

## 8. Coverage and Open Issues

### 8.1 Coverage

All 48 functional requirements (FR-AUTH-1–9, FR-CAT-1–8, FR-SRCH-1–4, FR-BOOK-1–11, FR-PAY-1–11, FR-ADM-1–5) are represented by at least one use case or supporting flow. The acceptance criteria for each requirement are in `docs/09-acceptance-criteria.md`.

### 8.2 Conflicts encountered while writing

These are recorded, not resolved:

1. **Operator login wording:** FR-AUTH-8 says a rejected or suspended operator cannot log in to perform operator actions, while `docs/05` §2.2 allows pending and suspended operators to sign in with passenger-level access and denies only rejected operators at login.
2. **Payment callback semantics:** FR-PAY-4 says success, failure, and cancellation callbacks update booking state; `docs/02` §6.4, `docs/05` §9.9, and `docs/07` §7.5 say browser redirects never change state and only a verified IPN confirms or fails a booking.
3. **Failure versus retry:** FR-PAY-8 releases seats and marks a booking `failed` on failure, while FR-PAY-9 permits retry on the same `pending_payment` booking while the hold is valid. The approved UI resolves cancellation as "pending until expiry", but the exact verified-failure IPN path is not specified as a transaction.
4. **Route stop bound:** `docs/04` §7.1 allows 2–30 stops; `docs/05` §9.4 allows 2–20. UC-O-04 uses the REST contract bound and flags the discrepancy.
5. **Fare bound:** `docs/04` §7.1 allows fares 1–100000; `docs/05` §9.6 allows 0–1,000,000 BDT, while FR-CAT-7 requires a positive fare to publish. This document treats publish as requiring a positive fare.
6. **Phone, NID, and station code bounds:** `docs/04` §7.1 says phone 11–15 digits, NID 10–17 alphanumeric, and station code `^[A-Z]{2,8}$`; `docs/05` §10 and `docs/07` use phone `^\+?[0-9]{10,15}$`, NID 10–20 alphanumeric, and station code `^[A-Z0-9]{2,8}$`.
7. **Own-bookings access:** `docs/01` §5 and `docs/07` UI-10 allow any authenticated role to view their own bookings, while `docs/05` §9.8 labels `GET /bookings` as Passenger (own) only. UC-P-10 notes both readings.
8. **Routes in the permission table:** operator-owned routes exist in `docs/03`–`docs/05`, but the `docs/01` §5 capability table does not list route management explicitly.
9. **Audit coverage of routes:** FR-ADM-4 and C-8 name stations, trains, and schedules; the audit enum includes `ROUTE`, and `docs/05` audits route mutations. UC-A-10 includes route mutations.
10. **Admin "deactivate schedule":** FR-CAT-8 says admin can deactivate a schedule; the API exposes cancel and draft delete rather than a separate deactivate operation. UC-O-08 and UC-A-07 treat cancellation as the published-trip equivalent.

Full impact and proposed resolution questions are in `docs/09-acceptance-criteria.md` §12.


