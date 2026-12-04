# 07 — UI Specification (MVP)

**Project:** Railway Ticket Booking System
**Status:** Draft for review
**Version:** 1.0
**Date:** 2026-12-04
**References:** `AGENTS.md`, `docs/PROJECT-CONTEXT.md`, `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-database-design.md`, `docs/05-api-specification.md`, `docs/openapi.yaml`

> **Scope.** This document specifies the responsive web UI for the Next.js frontend: information architecture, navigation, page sections, reusable components, responsive behaviour, and loading/empty/error states. It contains no frontend code.
>
> **Source of truth.** Approved behaviour in `docs/01`–`docs/05` and `docs/openapi.yaml` wins. This document does not add business rules, endpoints, or permissions. Product-level suggestions that would change behaviour are isolated in §9 and marked **Proposed** or **Needs confirmation**.
>
> **Terminology.** A **trip** is one dated departure (the API resource is `/trips`; the persisted entity is `Schedule`). A **PNR** is the human-readable booking reference. A **hold** is the 10-minute seat reservation created with a booking. "Passenger" is both the role and a person on a manifest; the UI uses "passenger" for a person only where the meaning is clear from context.

---

## 1. UX Strategy

### 1.1 Design principles

| ID | Principle | What it means in this product |
|---|---|---|
| UX-1 | **Confidence before speed** | Show real seat availability, server-calculated totals, the hold countdown, and the verified payment state. Never imply a booking is confirmed before the API says `confirmed`. |
| UX-2 | **One decision per screen** | Home → search; results → choose a trip; trip → choose seats; passenger form → enter people; checkout → pay; confirmation → verify outcome. |
| UX-3 | **Always show the next step** | A persistent stepper, a primary action, and a clear back path. A user should never wonder whether to pay, wait, or start again. |
| UX-4 | **Real state, never optimistic** | Booking, payment, trip, and operator statuses come from the server. The UI does not pre-confirm, fake availability, or hide a failure behind a success animation. |
| UX-5 | **Recovery over dead ends** | Every error names what happened and offers the next action: refresh seats, retry payment, choose another date, or return to bookings. |
| UX-6 | **Calm, civic visual tone** | A professional railway service: deep navy, paper white, restrained amber, timetable-like alignment, generous spacing. No hype, confetti, fake urgency, or stock-photo carousel. |
| UX-7 | **Accessible by default** | WCAG 2.1 AA, keyboard-complete flows, visible focus, labelled forms, non-colour status cues, and reduced-motion support. |
| UX-8 | **Mobile-first, desktop-efficient** | The booking flow is designed at 320–480 px first. Operator and admin consoles use desktop density without becoming unusable on a tablet. |

### 1.2 Audiences and context

| Audience | Typical device | Mindset | Primary needs |
|---|---|---|---|
| Visitor | Mobile, intermittent connection | Comparing options; not ready to register | Fast search, clear fares and times, no forced account. |
| Passenger | Mobile, often under time pressure | Wants a specific seat and a trustworthy payment | Seat choice, 10-minute hold clarity, payment recovery, easy ticket access. |
| Operator staff | Desktop or tablet at an office | Managing schedules and manifests | Fast data entry, guardrails on published trips, read-only booking support. |
| Administrator | Desktop | Oversight and exception handling | Queues, clear consequences, role/ownership control, immutable audit trail. |
| Admin on support duty | Desktop | Investigating a booking or payment | Find by PNR, ticket number, user, trip, or payment reference without exposing secrets. |

### 1.3 Experience rules

1. **Search before account.** Anyone can search and inspect seats; sign-in is required only when a passenger continues to booking (AD-8).
2. **Station names, station codes in the URL.** Inputs display "Dhaka (DHK)"; links and API calls use `DHK`. This keeps search results shareable and stable (API-1).
3. **Fares are server-owned.** The UI displays the fare returned by the API and labels the total as calculated at booking time. No client-side price editing.
4. **Hold starts at booking creation.** Seat selection does not reserve seats. The passenger form should say that continuing creates a 10-minute hold.
5. **Payment is verified, not redirected.** The success landing page is a hint; the booking state is read from the API. The UI never confirms from query parameters (FR-PAY-5).
6. **Show only supported actions.** No cancel/refund, password reset, email delivery promise, live tracking, or seat-map scanning in the MVP.
7. **Status is always visible.** Booking, trip, payment, ticket, and operator states use a consistent badge and plain-language label.
8. **No dark patterns.** Low-availability warnings appear only when the count is genuinely low. No pre-checked extras, no fake countdowns, no "only one seat left" unless the API says one.
9. **Privacy by default.** NID is optional, masked for operators, and never placed in a URL. Passenger details are not written to analytics.
10. **One primary action per view.** Secondary actions are visually quieter; destructive actions are isolated and confirmed.

### 1.4 UX success measures

| Measure | Target for MVP review |
|---|---|
| Search completion | A first-time visitor can run a valid search without help. |
| Booking comprehension | In usability testing, users can explain the 10-minute hold and why a redirect is not confirmation. |
| Payment recovery | A failed or cancelled payment offers retry only while the booking is still `pending_payment` and within its hold; otherwise it offers a clear "book again" path. |
| Accessibility | All MVP flows completable keyboard-only; no critical axe violations; 200% zoom without loss of function. |
| Performance perception | Route-level skeletons, no layout shift from late-loading summaries, LCP ≤ 2.5 s on a mid-range mobile connection. |
| Trust | No screen states "confirmed" or "paid" before the API returns the corresponding state. |

---

## 2. Visual Language

### 2.1 Direction

**"Calm civic railway."** The interface should feel like a well-run public service, not a travel marketplace.

- A deep rail-navy brand surface for the header, console sidebar, and key primary actions.
- Warm paper-white content areas with fine borders instead of heavy shadows.
- Amber used as a signal colour for attention and low availability, never as the only cue.
- Timetable alignment: times, fares, and seat counts use tabular numerals and consistent columns.
- One typeface family, strong hierarchy, and plenty of vertical rhythm.
- At most one editorial image on the homepage; the product UI itself is data-first.
- Light theme only in the MVP. Dark mode is out of scope.
- No gradients as decoration, no glassmorphism, no animated backgrounds.

### 2.2 Colour tokens

The implementation must verify every text/background pair against WCAG 2.1 AA (4.5:1 for normal text, 3:1 for large text and UI boundaries).

| Token | Value | Use |
|---|---|---|
| `rail-950` | `#071E33` | Deepest brand surface, console sidebar edge |
| `rail-900` | `#0B2C4D` | Header, hero, primary button, console sidebar |
| `rail-800` | `#123C61` | Primary hover, selected timeline node |
| `action-700` | `#084C86` | Primary hover on light surfaces |
| `action-600` | `#0B5FA5` | Links, focus-adjacent actions, informational emphasis |
| `action-50` | `#E8F2FB` | Informational tint |
| `signal-500` | `#D97706` | Attention accent, low-availability marker, selected seat accent line |
| `signal-50` | `#FFF4E0` | Warning tint |
| `paper` | `#F6F8FA` | Page background |
| `surface` | `#FFFFFF` | Cards, forms, sheets |
| `surface-2` | `#EDF2F7` | Table header, disabled input, subtle band |
| `border` | `#D7E0E8` | Default border, divider |
| `border-strong` | `#A9B7C5` | Input border, seat boundary, focus-adjacent outline |
| `ink` | `#12212E` | Primary text |
| `ink-2` | `#43566A` | Secondary text, labels |
| `ink-3` | `#66788A` | Metadata, helper text, disabled text |
| `inverse` | `#FFFFFF` | Text on navy |
| `success-700` | `#0F6B43` | Confirmed/paid text and icon |
| `success-50` | `#E8F5EE` | Success tint |
| `danger-700` | `#A3211B` | Failure, destructive action |
| `danger-50` | `#FDECEA` | Failure tint |
| `warning-800` | `#7A4A00` | Warning text on tint |
| `neutral-700` | `#44576A` | Neutral status text |
| `neutral-100` | `#EEF2F5` | Neutral status tint, unavailable seat |

Additional rules:

- Never use amber text on white for small text; use `warning-800` on `signal-50`.
- Status colour is always paired with an icon and a label.
- Selected navigation and selected seats use navy fill with white text, not amber.
- Focus ring: 2 px `action-600` with a 2 px white offset on light surfaces; on navy surfaces use 2 px `signal-500` with a 2 px navy offset. Focus must remain visible at 200% zoom.
- Disabled controls use `surface-2` background, `ink-3` text, and `border`; disabled text is never used for information the user needs.

### 2.3 Typography

| Role | Size / line height | Weight | Use |
|---|---|---|---|
| Display | 40 / 48 px (mobile 32 / 40) | 700 | Homepage H1, confirmation headline |
| H1 | 32 / 40 px (mobile 28 / 36) | 700 | One per page |
| H2 | 24 / 32 px | 600 | Major page sections |
| H3 | 20 / 28 px | 600 | Card and form-group titles |
| Body large | 18 / 28 px | 400 | Hero supporting text, important explanations |
| Body | 16 / 24 px | 400 | Default copy, forms, tables |
| Body small | 14 / 20 px | 400 | Secondary metadata, table cells, helper text |
| Caption | 12 / 16 px | 500 | Badges, timestamps, overline labels |
| Overline | 12 / 16 px | 600, 0.04 em tracking, uppercase | Sidebar group labels, eyebrow text |

Rules:

- Font: **Inter** (self-hosted), falling back to `system-ui`. Use tabular numerals for times, fares, PNRs, seat numbers, and counts.
- Maximum body line length: 70 characters; forms and prose max 720 px wide.
- Headings use sentence case. No all-caps headings except sidebar group labels.
- Do not use font weight below 400 for body text or below 500 for interactive labels.
- Bangla and other Unicode names must render without truncation in form fields, manifests, and tickets.

### 2.4 Spacing, grid, and shape

| Token | Value | Use |
|---|---|---|
| `space-1` | 4 px | Icon-to-label, badge padding |
| `space-2` | 8 px | Tight stacks, table cell padding |
| `space-3` | 12 px | Input inner spacing, compact stacks |
| `space-4` | 16 px | Default gap, mobile card padding |
| `space-5` | 24 px | Card padding, section gap |
| `space-6` | 32 px | Form group separation |
| `space-7` | 48 px | Major section spacing |
| `space-8` | 64 px | Page section spacing (desktop) |
| `space-9` | 96 px | Hero breathing room (desktop only) |

- **Container:** max 1200 px, 24 px gutters on desktop, 16 px on mobile. Prose/forms max 720 px. Dashboard content max 1280 px.
- **Grid:** 12 columns; 24 px gutter desktop, 16 px tablet/mobile. Checkout uses 8 content + 4 summary columns on desktop.
- **Header height:** 64 px desktop, 56 px mobile. Console top bar: 64 px. Console sidebar: 248 px, collapsed drawer below 1024 px.
- **Radius:** 8 px inputs/buttons, 12 px cards, 16 px modals/sheets, pill for badges and filter chips.
- **Elevation:** three levels only. Level 0 = flat with border; level 1 = sticky header or raised card (`0 1px 2px rgba(11,44,77,0.06)`); level 2 = overlay (`0 8px 24px rgba(11,44,77,0.12)`). Content cards default to level 0 with a border.
- **Iconography:** 20/24 px line icons, 1.75 px stroke, rounded caps. Icons support text; they never replace a label for a critical action.
- **Motion:** 150 ms for micro-interactions, 200 ms for panels, 250 ms for page-level entrances. Ease-out. No parallax, no looping animation. Respect `prefers-reduced-motion`; remove transforms and shimmer.

### 2.5 Status system

| Domain | API value | UI label | Badge style | Icon cue |
|---|---|---|---|---|
| Booking | `pending_payment` | Awaiting payment | Warning tint | Clock |
| Booking | `confirmed` | Confirmed | Success tint | Check circle |
| Booking | `expired` | Expired | Neutral tint | Clock with slash |
| Booking | `failed` | Payment failed | Danger tint | Alert circle |
| Trip | `draft` | Draft | Neutral tint | Pencil |
| Trip | `published` | Published | Info tint | Broadcast |
| Trip | `cancelled` | Cancelled | Danger tint (muted) | X circle |
| Trip | `completed` | Completed | Neutral tint | Flag |
| Seat | `available` | Available | White with strong border | None |
| Seat | `held` | On hold | Warning tint | Lock |
| Seat | `booked` | Booked | Neutral fill | Lock/X |
| Payment | `initiated` | Started | Neutral tint | Clock |
| Payment | `success` | Paid | Success tint | Check |
| Payment | `failed` | Failed | Danger tint | Alert |
| Payment | `cancelled` | Cancelled | Neutral tint | X |
| Ticket | `issued` | Valid | Success tint | Ticket |
| Ticket | `used` | Used | Neutral tint | Check-double |
| Ticket | `void` | Void | Danger tint | Ban |
| Operator | `pending` | Pending approval | Warning tint | Hourglass |
| Operator | `approved` | Approved | Success tint | Check |
| Operator | `rejected` | Rejected | Danger tint | X |
| Operator | `suspended` | Suspended | Danger tint | Pause |
| Payment flag | `needsReview = true` | Needs review | Warning tint + left border | Flag |

Rules:

- Badges use a dot or icon plus text. Colour alone never communicates state.
- `needsReview` is displayed as a separate flag next to the payment status, not as a replacement status.
- Internal enum values are never shown to users. A developer-facing detail view may show the API value only in an admin "Technical details" disclosure.

### 2.6 Formatting and localisation

| Item | Rule |
|---|---|
| Language | English only in the MVP; Unicode names are fully supported. No RTL or Bangla UI localisation. |
| Time zone | All journey times are Asia/Dhaka (GMT+6). Show "Asia/Dhaka" in checkout, confirmation, and ticket fine print. |
| Time format | 24-hour, e.g. `06:00`. Do not use AM/PM in timetable data. |
| Date format | `Thu, 10 Dec 2026` in prose; `10 Dec` in compact rows; `YYYY-MM-DD` only in URLs and date inputs. |
| Duration | `6h 30m`; never `6.5 hours`. |
| Money | `৳450` with no space; totals as `৳1,350`. Use `BDT` in admin tables and fine print. Do not show decimals. |
| Phone | Display as entered after normalisation; helper example `01712345678` or `+8801712345678`. |
| PNR | Uppercase, monospace, letter-spaced: `RT7QK2M9XZ`. Label "Booking reference (PNR)". |
| Ticket number | Uppercase, monospace: `TKT-8F3K2M9Q`. |
| Counts | `1 seat`, `2 seats`; `1 passenger`, `2 passengers`; `1 ticket`, `2 tickets`. |
| Relative time | Only for the hold: `9m 42s left`. Do not use "in 2 minutes" for departure times. |
| Truncation | Truncate long names in tables with a title/tooltip; never truncate a PNR, ticket number, time, or fare. |

### 2.7 Accessibility standard

The MVP targets **WCAG 2.1 AA**.

| Area | Requirement |
|---|---|
| Structure | One H1 per page; landmarks (`header`, `nav`, `main`, `footer`); logical heading order; skip link to main content. |
| Keyboard | Every action reachable by keyboard in a logical order; no keyboard trap; Esc closes overlays; focus returns to the trigger. |
| Focus | Visible 2 px ring on every interactive element, including seats, tabs, chips, and table row actions. |
| Forms | Visible label above every input; required marker; helper text; inline error associated with the field; error summary at the top of long forms with links to each error. |
| Status messages | Booking/payment changes announced politely; errors announced assertively. Countdown announcements only at 5 minutes, 2 minutes, 1 minute, and expiry — not every second. |
| Colour | Status uses icon + label + colour. Links are underlined on hover/focus, not colour-only in body text. |
| Touch | Interactive targets at least 44 × 44 px, with at least 8 px spacing. |
| Zoom/reflow | Usable at 200% zoom and 320 px width without horizontal scrolling, except a deliberate data table fallback that becomes cards. |
| Motion | Honour reduced motion; no essential information conveyed by animation. |
| Time limits | The 10-minute hold is a real server limit. Warn at 2 minutes; never pretend it can be extended. Session expiry (24 h) redirects to sign-in with a clear message. |
| Tables | Real table semantics with header associations on desktop; card semantics with labelled fields on mobile. |
| Media | Decorative images have empty alt text; the hero image (if used) has a concise description only if it conveys meaning. |
| Print | Ticket page prints legibly in black and white; navigation, actions, and footer hidden. |

---

## 3. Information Architecture and Navigation

### 3.1 Sitemap

**Public**

- `/` — Public homepage with quick search (UI-01)
- `/search` — Search results (UI-02)
- `/trips/[tripId]` — Trip detail and seat selection (UI-03)
- `/login` — Sign in (UI-04)
- `/register` — Passenger registration (UI-05)
- `/register/operator` — Operator registration (UI-06)

**Passenger (authenticated)**

- `/checkout/passengers?tripId=&seats=` — Passenger information (UI-07)
- `/checkout/[bookingId]` — Payment checkout (UI-08)
- `/checkout/[bookingId]/result` — Booking confirmation and payment verification (UI-09)
- `/bookings` — Passenger dashboard (UI-10)
- `/bookings/[bookingId]` — Booking detail (UI-11)
- `/tickets/[ticketNumber]` — Ticket details (UI-12)
- `/account` — Account and profile (UI-26)

**Operator (authenticated; approved for writes)**

- `/operator` — Operator overview (UI-13)
- `/operator/trains` — Train list (UI-14)
- `/operator/trains/new` — Create train
- `/operator/trains/[trainId]` — Edit train
- `/operator/routes` — Route list (UI-15)
- `/operator/routes/new` — Create route
- `/operator/routes/[routeId]` — Edit route
- `/operator/trips` — Trip list (UI-16)
- `/operator/trips/new` — Create draft trip
- `/operator/trips/[tripId]` — Trip detail, publish, cancel
- `/operator/bookings` — Bookings on own trips (UI-17)
- `/operator/bookings/[bookingId]` — Read-only booking detail

**Admin (authenticated)**

- `/admin` — Admin overview (UI-18)
- `/admin/users` — User list (UI-19)
- `/admin/users/[userId]` — User detail and role/status actions
- `/admin/operators` — Operator approval queue (UI-20)
- `/admin/operators/[operatorId]` — Operator detail and transitions
- `/admin/stations` — Station catalog (UI-21)
- `/admin/stations/new` — Create station
- `/admin/stations/[stationId]` — Edit station
- `/admin/routes` — Route oversight (UI-22)
- `/admin/routes/new` — Create route
- `/admin/routes/[routeId]` — Admin route detail
- `/admin/trains` — Train oversight (UI-22)
- `/admin/trains/[trainId]` — Admin train detail
- `/admin/trips` — Trip oversight (UI-22)
- `/admin/trips/[tripId]` — Admin trip detail
- `/admin/bookings` — All bookings (UI-23)
- `/admin/bookings/[bookingId]` — Read-only booking detail
- `/admin/payments` — Payment reconciliation (UI-24)
- `/admin/audit-logs` — Audit log (UI-25)

**System states (not navigation destinations)**

- 403 — Wrong role or ownership
- 404 — Unknown or invisible resource
- 500 — Unexpected failure
- Offline / service unavailable banner
- Session-expired modal

### 3.2 Routes, access, and guards

| ID | Route | Access | Guard behaviour |
|---|---|---|---|
| UI-01 | `/` | Public | None. Signed-in users see the account menu; the search is unchanged. |
| UI-02 | `/search` | Public | Requires valid `origin`, `destination`, `date` in the URL. Missing/invalid parameters show the search form with inline errors; do not call the API with invalid input. |
| UI-03 | `/trips/[tripId]` | Public for `published`/`completed`; owner/admin for draft/cancelled | Unknown or invisible trip → 404 state with search link. Departed trip → "This trip has departed" state. |
| UI-04 | `/login` | Public | Signed-in users are redirected to their role home. `next` must be a same-origin relative path. |
| UI-05 | `/register` | Public | Signed-in users are redirected to their role home. |
| UI-06 | `/register/operator` | Public | Signed-in users are redirected to their role home; role changes are not available through registration. |
| UI-07 | `/checkout/passengers` | Passenger session | Signed out → `/login?next=…` preserving trip and seat selection. Operator/admin → explanatory 403 "Only passenger accounts can book tickets." Missing/invalid selection → trip page with a notice. |
| UI-08 | `/checkout/[bookingId]` | Booking owner (passenger) | Signed out → login with return URL. Not owner → 403. Confirmed booking → confirmed state with links to the booking and ticket; no payment form. Expired/failed → state screen, not a dead end. |
| UI-09 | `/checkout/[bookingId]/result` | Booking owner (passenger) | Signed out → login with return URL; never render booking data from query parameters. Not owner → 403. Unknown → 404. |
| UI-10 | `/bookings` | Any authenticated role (own bookings only) | Signed out → login with return URL. Non-passengers do not see a "Book a trip" CTA but may view historical bookings. |
| UI-11 | `/bookings/[bookingId]` | Owner, admin, or operator who owns the trip | Signed out → login. Wrong role/ownership → 403 without confirming the booking exists. |
| UI-12 | `/tickets/[ticketNumber]` | Booking owner, admin, or operator owning the trip | Signed out → login. Wrong ownership → 403. Unknown ticket number → 404 with a My bookings link; pending bookings have no ticket page. |
| UI-13–17 | `/operator/*` | Operator session (admin uses `/admin/*`) | Signed out → login. Passenger → 403. Pending/suspended operator → console opens **read-only** with a status banner; resource writes are disabled and would return `403 OPERATOR_NOT_APPROVED`/`OPERATOR_SUSPENDED`; `/operator/bookings` is unavailable (403). Rejected operator cannot sign in (`403` at login). |
| UI-18–25 | `/admin/*` | Admin session | Signed out → login. Non-admin → 403 with "This area is for administrators." Admin cannot change their own role; the API enforces this and the UI hides the action. |
| UI-26 | `/account` | Any authenticated role | Signed out → login. Email and role are read-only. |
| UI-27 | Error states | Contextual | 403 explains the role boundary without revealing whether a record exists. 404 offers search/dashboard. 500 shows a request reference and retry. |

Additional route rules:

- `/operator/*` is not shown to admins; admins use `/admin/trains` and `/admin/trips`, which reuse the operator management components in an admin-scoped variant.
- `/tickets/[ticketNumber]` is never public. The QR payload is opaque and is not a URL.
- Unknown nested routes render the 404 page inside the current shell (public or console) so navigation remains available.

### 3.3 Navigation model

**Public header** (all public and passenger pages)

- Desktop, 64 px, sticky, white surface with a 1 px border on scroll.
- Left: wordmark "Railway" with a minimal track mark. The wordmark links to `/`.
- Centre/right navigation: **Search trains** (`/search`), **My bookings** (`/bookings`, only when signed in).
- Right: signed out → "Sign in" (text) and "Create account" (primary button); signed in → account menu.
- Active item: 2 px navy underline and `ink` text. Hover: `action-600` text, no background shift.
- Mobile, 56 px: wordmark left, account icon or menu button right. Menu opens a full-height sheet with Search, My bookings, Sign in/Create account, Register as operator, role console (if any), and Sign out.
- The header never contains a full search input; search lives on the homepage and results page to avoid duplicate state.

**Account menu**

- Shows name, email, and role badge.
- Passenger: My bookings, Account, Sign out.
- Operator: Operator console, My bookings, Account, View public site, Sign out.
- Admin: Admin console, My bookings, Account, View public site, Sign out.
- Pending operator: Operator console with a "Pending approval" badge.
- Uses a labelled popover; Esc closes; focus returns to the trigger. On mobile it becomes a sheet.

**Passenger mobile tab bar**

- Visible below 768 px on `/`, `/search`, `/bookings`, `/account`.
- Four items: Home, Search, Bookings, Account. 56 px plus safe-area padding.
- Hidden on `/checkout/*`, `/checkout/*/result`, `/login`, `/register`, `/register/operator`, and `/tickets/*` to protect focus and avoid accidental navigation during payment.
- Active item: navy icon and label; inactive: `ink-2`.

**Console shell** (operator and admin)

- Deep navy sidebar, 248 px, full height; content on `paper`.
- Sidebar header: wordmark + console name ("Operator console" / "Admin console").
- Group labels in uppercase overline style. Items 44 px tall with 20 px icons.
- Active item: white text, `rail-800` background, 3 px amber left bar.
- Hover: lighten background; focus ring visible against navy.
- Bottom of sidebar: signed-in user summary and "View public site".
- Top bar, 64 px, white: breadcrumb on the left; status summary (pending/suspended) and account menu on the right.
- Below 1024 px: sidebar becomes a left drawer opened by a menu button; 280 px wide; focus trap; Esc closes; closes on navigation.

**Operator sidebar groups**

| Group | Items |
|---|---|
| Overview | Overview |
| Operations | Trips; Bookings (approved operators only; disabled with an explanation otherwise) |
| Resources | Trains, Routes |
| Account | Account, View public site |

**Admin sidebar groups**

| Group | Items |
|---|---|
| Overview | Overview |
| People | Users, Operators |
| Catalog | Stations, Routes, Trains, Trips |
| Commerce | Bookings, Payments |
| Governance | Audit log |
| Account | Account, View public site |

**Breadcrumbs**

- Public: `Home / Search / Trip` or `Home / My bookings / RT7QK2M9XZ`.
- Console: `Operator / Trips / TR-01 · 10 Dec` or `Admin / Users / name`.
- Maximum three levels; the current page is plain text; earlier levels are links.
- Use human labels (train name, PNR, user name), not raw ObjectIds. If a label is unavailable, use the shortened ID.

**Footer**

- Public pages only, not checkout and not consoles.
- Brand summary: "Search schedules, reserve a seat, and pay securely."
- Columns: **Book** (Search trains, My bookings), **Operators** (Register as operator, Operator sign in), **Account** (Sign in, Create account).
- Fine print: "Fares and availability are confirmed by the server. Bookings are subject to availability." plus copyright.
- No invented phone numbers, social links, or certifications.

### 3.4 URL and state rules

| Concern | Rule |
|---|---|
| Search state | `origin`, `destination`, `date`, `travelClass`, `minAvailableSeats`, `sort`, `page` live in the URL. Search is shareable and back/forward-safe. |
| Station values | URL uses station **codes**; inputs display "Name (CODE)". |
| Seat selection | Selected seat IDs may be carried in the URL (`seats=…`) or equivalent client state. No names, phone numbers, NID, or email in any URL. |
| Return URLs | `next` accepts only same-origin relative paths starting with `/`, max 512 chars. External URLs are rejected and replaced with the role home. |
| Pagination | `page` in the URL for all paginated lists. Changing page scrolls to the top of the list, not the top of the page. |
| Filters/sort | Reflected in the URL. "Clear all" returns to the unfiltered list without losing the core search parameters on `/search`. |
| Unsaved work | Console forms and the passenger form warn before leaving when dirty. Browser back/refresh uses the native confirmation only after a change. |
| Modals | Not deep-linkable. Closing returns focus to the trigger. A modal never owns the only copy of unsaved input. |
| Error references | Show the API `requestId` in 500/503 states and admin technical details. Never show stack traces, driver messages, or internal paths. |
| Analytics | Never send PII, NID, phone, email, PNR-to-email pairs, QR payloads, or full booking payloads. Page and funnel events only. |

### 3.5 Primary journeys

**Passenger: search to ticket**

| Step | Screen | User sees | System guarantee | Failure branch |
|---|---|---|---|---|
| 1 | Home | Origin, destination, date | Public search; no account | Station list unavailable → inline retry; search stays disabled |
| 2 | Results | Matching trips, fares, seats left | Only published, future trips with seats | 503 → fail closed with retry, never false availability |
| 3 | Trip | Coach tabs, seat grid/list, fare summary | Availability is current at page load; refresh available | Seats taken → refresh map and explain |
| 4 | Auth (if needed) | Login/register; return path | Sessions are 24 h absolute | Wrong credentials → generic error; rate limit → countdown |
| 5 | Passenger information | One form per seat | Names/phones required; NID optional; max 6 | Validation → field-level errors and summary |
| 6 | Booking created | Checkout with hold timer | Seats held 10 minutes; total server-computed | `SEAT_TAKEN` / existing pending booking → recovery dialog |
| 7 | SSLCommerz | Hosted payment page | No card data in the app | Provider error → hold remains and retry is offered |
| 8 | Confirmation | Verification progress, then result | Booking state read from API; redirect never trusted | Pending/timeout → "confirmation pending", never "pay again" |
| 9 | Ticket | E-ticket with QR (owner) | Ticket issued atomically on confirmation | Not issued → explanatory state |

**Operator: register to publish**

| Step | Screen | User sees | System guarantee | Failure branch |
|---|---|---|---|---|
| 1 | Operator registration | Company, contact, password | Account created `pending`; no operator writes | Duplicate email → sign-in link |
| 2 | Sign in | Passenger-level access | Pending operator can sign in; writes blocked | Rejected → login denied; suspended → read-only |
| 3 | Operator overview | Approval banner and checklist | Status from session/user record | Pending → CTAs disabled |
| 4 | Trains / Routes | Create own train and route | Ownership derived from token | 409 in use → explain and refresh |
| 5 | Trip draft | Coaches, classes, fares, seats | Draft is editable; total seats ≤ 65 | Validation → inline and summary |
| 6 | Publish | Confirmation with consequences | Inventory saga; failure leaves draft | 503 → retry safely; trip stays draft |
| 7 | Published trip | Read-only structure, cancel option | Structural edits return `409 TRIP_PUBLISHED` | Confirmed bookings → cancel blocked `409 TRIP_HAS_BOOKINGS` |
| 8 | Bookings | Read-only manifest on own trips | Ownership scoped by operator | NID masked; no payment actions |

**Admin: operator approval and oversight**

| Step | Screen | User sees | System guarantee | Failure branch |
|---|---|---|---|---|
| 1 | Admin overview | Pending approvals, payment review queue, today's bookings | Counts from list totals only | Empty queues → clear empty state |
| 2 | Operator queue | Pending applications | Only `pending` transitions offered | Double decision → 409, refresh |
| 3 | Operator detail | Identity, company, status, reason | Reason and actor audited | Invalid transition → action hidden and 409 handled |
| 4 | Users / roles | Role and active state | Self-role change blocked; last admin protected | 409 → explain and refresh |
| 5 | Stations / catalog | Admin-owned master data | Soft deactivate; in-use checks | 409 → explain dependencies |
| 6 | Payments | `needsReview` flags | Read-only reconciliation in MVP | No manual confirm/refund action shown |
| 7 | Audit log | Actor, action, entity, time, diff | Append-only, redacted payloads | No edit/delete actions exist |

## 4. Page Specifications

### 4.0 Shared page templates

| Template | Regions | Used by | Rules |
|---|---|---|---|
| Public | Public header, main (max 1200 px), footer | Home, search, trip, auth, account, bookings | Marketing footer only; one H1; content starts below the sticky header. |
| Auth | Brand panel + form card on desktop; single column on mobile | Login, registrations | No main navigation beyond "Back to search"; form width 420 px; brand panel is decorative and hidden on mobile. |
| Checkout | Minimal header (wordmark + "Secure checkout"), stepper, main, minimal footer | Passenger information, payment, confirmation | No marketing nav or tab bar; one primary action; hold timer always visible near the action. |
| Console | Navy sidebar, top bar, content, no footer | Operator and admin | Breadcrumb in top bar; status banner under top bar; content max 1280 px. |
| Document | Minimal header, centred document card, print action | Ticket details | Print styles; no tab bar; page is useful without colour. |

Common page rules:

- Every page has exactly one H1. The page header contains an optional breadcrumb, an optional status badge, the H1, one sentence of supporting text, and at most two actions.
- Primary action placement: top-right on desktop page headers, sticky bottom bar on mobile checkout flows, inline at the end of forms.
- Loading, empty, and error regions reserve the same space as the final content to avoid layout shift.
- Destructive actions are never the primary button colour and always open a confirmation dialog with the consequence stated.
- Success feedback is inline near the changed content; a toast is used only when the content is no longer visible.

---

### 4.1 Public homepage (UI-01)

**Route:** `/`
**Access:** Public
**Primary API:** `GET /stations` for the station combobox; search navigates to `/search`.

**Purpose:** Explain the service in one screen, start a search with three inputs, and give operators a clear entry point.

**Sections**

| # | Section | Content and behaviour | Components |
|---|---|---|---|
| 1 | Public header | Wordmark, Search trains, My bookings (signed in), account actions | Header, account menu |
| 2 | Hero and search | H1, one-sentence value proposition, search card with From, To, Date, Search | Hero, StationCombobox, DateField, Button |
| 3 | Trust strip | Four short, factual assurances | Icon + text row |
| 4 | How it works | Three steps: search, choose seats, pay and receive a PNR/e-ticket | Numbered steps |
| 5 | Operator band | "Run trains? Register your company and publish schedules after approval." CTA to operator registration | Callout, Button |
| 6 | FAQ | 4–5 short answers: account timing, hold duration, NID, cancellation policy | Accordion |
| 7 | Footer | Book, Operators, Account links; fine print | Footer |

**Hero and search**

- Desktop: navy hero band with copy on the left (5 columns) and a white search card on the right (7 columns). The card overlaps the hero edge by 24 px.
- H1: **"Book your train journey with confidence."**
- Supporting copy: "Compare schedules, choose a specific seat, and pay securely. Search is free — sign in only when you're ready to book."
- Search fields:
  - **From** and **To**: station comboboxes. Display "Dhaka (DHK)". The swap button sits between them, labelled "Swap origin and destination".
  - **Date**: date picker, minimum today in Asia/Dhaka. Quick choices Today and Tomorrow are allowed, but the field remains editable.
  - **Search trains**: primary button, full width on mobile, fixed 160 px on desktop.
- Validation before navigation: origin and destination required and different; date required, valid, and not in the past. Errors appear inline under the field; the first invalid field receives focus.
- Submitting navigates to `/search?origin=DHK&destination=CTG&date=2026-12-10`. The homepage does not call the search API itself.
- Below the fields: "Fares are set by the operator. Availability is checked when results load."

**Trust strip content**

1. **Seat-level choice** — pick a coach and seat, not just a class.
2. **10-minute hold** — seats are held while you pay.
3. **Secure checkout** — payment is completed on SSLCommerz.
4. **E-ticket** — your ticket and QR are available after confirmation.

Do not claim "instant confirmation", "real-time", or "email delivery".

**How it works**

1. **Search** — choose origin, destination, and travel date.
2. **Choose seats** — compare fares and pick up to six seats.
3. **Pay and travel** — complete payment, receive a PNR, and open your e-ticket.

**FAQ**

| Question | Answer |
|---|---|
| Do I need an account to search? | No. You need an account when you continue to booking. |
| How long are seats held? | Seats are held for 10 minutes after the booking is created. The checkout page shows the exact time remaining. |
| Can I choose a seat? | Yes. Seats are selected per coach, such as Coach A, Seat 12. |
| Is NID required? | No. Name and mobile number are required for each passenger; NID is optional. |
| Can I cancel or get a refund? | Cancellation and refunds are not available in this release. |

**Responsive**

- **< 640 px:** hero copy, then search card stacked; fields full width; swap button becomes a circular button between stacked fields; trust items 2 × 2; steps stacked; FAQ full width.
- **640–1023 px:** hero copy above the search card; fields 2 × 2 with Search spanning the row.
- **≥ 1024 px:** two-column hero as described; trust strip in one row of four; steps in three columns.
- The hero is never taller than the viewport on a laptop; content below the fold is hinted by the trust strip.

**Loading**

- The homepage shell is static. Station suggestions show a small inline spinner inside the combobox.
- No full-page skeleton.

**Empty/error**

- Station list fails: the combobox shows "Station list is unavailable. Try again." with a Retry button. Search is disabled rather than accepting free text that cannot be validated. The rest of the page remains usable.
- Invalid search input: inline errors; no navigation.

**Accessibility**

- Combobox follows the ARIA combobox pattern with keyboard selection, announced result counts, and an accessible "no results" message.
- The swap button has a text label for screen readers; it does not rely on the icon.
- The hero H1 is the only H1; the search card is a labelled form with a visible legend or heading.

---

### 4.2 Login (UI-04)

**Route:** `/login`
**Access:** Public; signed-in users are redirected to their role home.
**Primary API:** `POST /api/auth/sign-in/email`; `GET /api/auth/get-session`.

**Purpose:** Sign in quickly, recover from common errors, and return to the exact place the user left.

**Layout**

- Desktop: navy brand panel (5 columns) with the wordmark, one value statement, and a "Back to search" link; white form card (7 columns, max 420 px) vertically centred.
- Mobile: compact wordmark and H1 above the form; the brand panel is hidden.

**Sections**

| # | Section | Content and behaviour | Components |
|---|---|---|---|
| 1 | Brand panel | "Your seat, your ticket, one clear journey." plus a short privacy note | Brand panel |
| 2 | Form | H1 "Sign in"; email, password, submit; inline error alert | FormField, PasswordField, Button |
| 3 | Secondary actions | "New here? Create an account"; "Register as an operator" | Text links |
| 4 | Help note | Session lasts 24 hours; password reset is not available in this release | Fine print |
| 5 | Back link | "Back to search" | Link |

**Fields**

| Field | Rules | Behaviour |
|---|---|---|
| Email | Required; valid email; normalised lowercase | `autocomplete="email"`, `inputmode="email"`; preserve value after an error |
| Password | Required | `autocomplete="current-password"`; show/hide toggle with accessible label; clear the value after a failed sign-in and focus the field |

**Submit behaviour**

- Button label "Sign in"; pending label "Signing in…"; form disabled during the request.
- Success: redirect to the validated `next` path, or the role home: passenger `/bookings`, operator `/operator`, admin `/admin`.
- Pending operator: sign-in succeeds; `/operator` shows the approval banner. Suspended operator: sign-in succeeds; `/operator` shows the suspended banner and read-only state.
- Rejected operator: sign-in is denied with `403 OPERATOR_NOT_APPROVED`; show "This operator account can't sign in. If you think this is a mistake, contact the railway administrator." Do not offer a retry loop.
- Wrong credentials: generic alert "Email or password is incorrect." Never reveal whether the email exists.
- Existing session: redirect immediately; do not flash the login form.

**Error states**

| Condition | Presentation |
|---|---|
| `VALIDATION_FAILED` / missing fields | Inline under each field; error summary above the button if more than one. |
| Better Auth invalid credentials | Form-level alert; focus password; keep email. |
| `429 RATE_LIMITED` | Alert: "Too many sign-in attempts. Try again in {countdown}." Button disabled until the countdown ends; use `Retry-After`. |
| `403 OPERATOR_NOT_APPROVED` | Form-level alert with the rejected-operator explanation. |
| `503 SERVICE_UNAVAILABLE` / network | Alert: "Sign-in is temporarily unavailable. Try again." Retry preserves the email. |
| Unknown error | "Something went wrong. Try again." plus request reference if available. |

**Responsive**

- Single column below 1024 px; card max 420 px; full-width button; 16 px page gutter.
- No mobile autofocus that opens the keyboard before the user taps a field.

**Accessibility**

- Form has a visible H1 and labels; error alert has `role="alert"`.
- Password toggle is a button with `aria-pressed` and a changing accessible name.
- "Back to search" is the first focusable element after the skip link.

---

### 4.3 Passenger registration (UI-05)

**Route:** `/register`
**Access:** Public; signed-in users redirected.
**Primary API:** `POST /api/auth/sign-up/email`.

**Purpose:** Create a passenger account without ambiguity about what happens next.

**Sections**

| # | Section | Content | Components |
|---|---|---|---|
| 1 | Form header | H1 "Create your account"; "Book seats and keep all your tickets in one place." | Page header |
| 2 | Account fields | Full name, email, password, confirm password | FormField, PasswordField |
| 3 | Password guidance | "8–72 characters, including a letter and a number." Strength meter | Helper, strength meter |
| 4 | Submit | "Create account"; note that sign-in is required next | Button |
| 5 | Alternate paths | "Already have an account? Sign in"; "Running a railway? Register as an operator" | Links |

**Fields**

| Field | Rules | Notes |
|---|---|---|
| Full name | 2–120 characters, trimmed | Unicode allowed; `autocomplete="name"` |
| Email | Valid, ≤ 254 characters, unique | `autocomplete="email"`; normalised lowercase |
| Password | 8–72 characters, at least one letter and one digit | `autocomplete="new-password"`; show/hide |
| Confirm password | Must match | Client-side only; never sent to the API |

Phone is collected later in **Account**; it is not part of passenger sign-up in the MVP.

**Submit and success**

- Pending label "Creating account…"; disable the form to prevent double submit.
- Because the approved API does not auto-sign-in after registration, success shows a dedicated state: "Account created. Sign in to continue." with a primary "Go to sign in" action.
- Carry the email to the sign-in screen through short-lived client state only; never put an email in the URL.
- Do not say "You're signed in" or "Welcome back".

**Error states**

| Condition | Presentation |
|---|---|
| Validation | Inline field errors; summary at the top on submit; focus first invalid. |
| `USER_ALREADY_EXISTS` (422) | "An account with this email already exists." with "Sign in instead" and "Use a different email". |
| `429` | Countdown message; disable submit. |
| `503` / network | Retry alert; preserve all fields except passwords. |

**Responsive:** single column, 420 px max; password guidance remains visible on mobile; no horizontal scrolling at 320 px.

**Accessibility:** password strength is conveyed by text, not colour alone; the meter has an accessible description; the success state moves focus to its heading.

---

### 4.4 Operator registration (UI-06)

**Route:** `/register/operator`
**Access:** Public; signed-in users redirected.
**Primary API:** `POST /api/v1/auth/register-operator`.

**Purpose:** Collect a credible operator application and set accurate expectations about approval.

**Sections**

| # | Section | Content | Components |
|---|---|---|---|
| 1 | Intro | H1 "Register as an operator"; "Create schedules for your trains after an administrator approves your company." | Page header |
| 2 | What happens next | Three steps: submit application → admin review → sign in and publish | Numbered steps |
| 3 | Application fields | Full name, company name, mobile number, email, password, confirm password | FormField, PhoneInput, PasswordField |
| 4 | Submit | "Submit application"; no session is created | Button |
| 5 | Alternate paths | "Already registered? Sign in"; "Book a ticket instead" | Links |

**Fields**

| Field | Rules |
|---|---|
| Full name | 2–120 |
| Company name | 2–120; appears on search results as the operator name |
| Phone | `^\+?[0-9]{10,15}$`; accept spaces/dashes in input and normalise |
| Email | Valid, unique, lowercase |
| Password / confirm | As passenger registration |

**Explanatory copy**

- "Applications are reviewed by an administrator. You'll be able to sign in while your application is pending, but operator tools stay locked until approval."
- "Rejected applications cannot sign in. Suspended operators can sign in with passenger-level access only."
- Do not promise a review time.

**Success**

- "Application submitted. Sign in to check your approval status."
- Primary "Go to sign in"; secondary "Back to home".
- Pending operators can sign in; do not imply they must wait for an email.

**Error states**

- Duplicate email → 409: "An account with this email already exists. Sign in instead."
- Validation, rate limit, and 503 follow the passenger registration patterns.
- If the second server-side write fails, the API compensates; the UI shows a generic "We couldn't create the operator application. Try again." No partial success message.

**Responsive:** single column; company/phone group in two columns at ≥768 px; single column on mobile.

**Accessibility:** the approval explanation is associated with the submit area, not hidden in a tooltip; error summary links to fields.

---

### 4.5 Train search and results (UI-02)

**Route:** `/search?origin=&destination=&date=&travelClass=&minAvailableSeats=&sort=&page=`
**Access:** Public
**Primary API:** `GET /trips`, `GET /stations`

**Purpose:** Turn three inputs into a scannable timetable and get the passenger to seat selection with the fewest possible steps.

**Page structure**

| # | Section | Content and behaviour |
|---|---|---|
| 1 | Compact search band | From, To, Date, Search; sticky below the header on desktop; collapsed summary on mobile with "Edit search" |
| 2 | Route summary | "Dhaka → Chattogram · Thu, 10 Dec 2026" and result count; "Change search" link on mobile |
| 3 | Controls | Sort: Departure (earliest) / Lowest fare. Filter: minimum available seats. Active class filter chip when present. |
| 4 | Filter panel | Desktop left rail; mobile bottom sheet triggered by "Filter" |
| 5 | Results list | One card per trip, ordered by the selected sort |
| 6 | Pagination | 20 per page; previous/next and page numbers on desktop; previous/next on mobile |
| 7 | Result states | Loading, empty, filtered-empty, availability error |

**Compact search band**

- Same field rules as the homepage, but denser: one row at ≥1024 px; 2 × 2 at 640–1023 px; stacked at <640 px.
- The Search button label is "Update search" after the first search.
- Changing a field does not fetch until Search is pressed. Pressing Enter submits.
- If the user opens a result and returns, the search band and filters must be restored exactly from the URL.

**Result card anatomy**

| Region | Content | Rules |
|---|---|---|
| Identity | Train name, train code, operator company | Train name is the strongest text; operator is secondary. |
| Times | Departure → arrival, duration | Tabular numerals; show `+1 day` next to arrival when it crosses midnight; show the travel date once in the header. |
| Stations | Origin and destination names with cities | Use the snapshotted display names from the API; do not fetch the catalog per card. |
| Classes and fares | Chips for each class: class name, `from ৳fare`, seats left | Clicking a class chip applies `travelClass` and keeps the route/date. The active chip is visually selected and appears in the filter summary. |
| Availability | "18 seats left" or "Only 3 left" when ≤5 | Never show a count derived on the client. Held/booked seats are already excluded by the API. |
| Action | "Select seats" | Primary button; whole card is not clickable to avoid accidental navigation. |

**Filters**

- **Minimum seats:** a stepper or select from 1–6 (the booking cap), mapping to `minAvailableSeats`. Label "At least {n} seats together".
- **Travel class:** represented by the result class chips rather than an open-ended text filter, because class names are operator-defined. An active class shows as a removable chip above the results.
- **Sort:** departure time ascending (default) or lowest fare. Direction is fixed by the API.
- Do not add departure-window, operator, or price-range filters; the public API does not support them.
- "Clear all" removes class and minimum-seat filters but preserves origin, destination, and date.

**Empty states**

| Condition | Message and action |
|---|---|
| No trips for route/date | "No trains found for this route on this date." Suggestions: previous day, next day (links), check the station names, or search again. |
| No trips after filters | "No trips match these filters." Action: "Clear filters". |
| All matching trips have no seats | Should not occur because the API drops zero-availability trips; if it does, show the no-trips state and a retry. |

**Error states**

| Condition | Presentation |
|---|---|
| Missing/invalid search params | The search band shows field errors; results area shows "Enter an origin, destination, and travel date to search." No API call. |
| `INVALID_DATE_RANGE` | Date field error: "Choose today or a later date." Keep other inputs. |
| `503 SERVICE_UNAVAILABLE` | Full results-area error: "Seat availability is temporarily unavailable, so we can't show trips without live seat counts." Buttons: Retry, Change search. Never show trips without availability. |
| Network error | Same as 503 with "Check your connection and try again." |
| `429` | "Too many searches. Try again in {countdown}." Keep the current results visible if already loaded. |

**Loading**

- Keep the search band interactive with its pending state.
- Results area shows three skeleton cards matching the final card height. Do not show a full-page spinner.
- Announce "Searching for trains" and, on completion, "{n} trips found" in a polite live region.
- Filter and sort changes show a subtle top progress bar and keep the previous list visible until the new list arrives; the controls are disabled during the request.

**Responsive**

- **< 768 px:** search band collapsed to a two-line summary with Edit; filter button opens a bottom sheet; cards full width; class chips wrap; CTA full width; pagination is previous/next.
- **768–1023 px:** search band 2 × 2; filters in a sheet; cards full width.
- **≥ 1024 px:** 240 px filter rail + results column; sticky search band; pagination with page numbers.

**Accessibility**

- Results are a list, not a grid of divs. Each card has a heading (train name).
- Times use machine-readable date/time semantics; the visual label remains human-readable.
- Class chips are links/buttons with an accessible name that includes the fare and seats left, e.g. "Economy, from 450 taka, 12 seats left".
- The result count is announced; filter changes do not steal focus.
- Do not use colour alone for "only a few seats left".

---

### 4.6 Trip detail and seat selection (UI-03)

**Route:** `/trips/[tripId]`
**Access:** Public for published/completed trips; owner/admin for draft/cancelled (public UI shows published only; consoles have their own detail views).
**Primary API:** `GET /trips/{id}`, `GET /trips/{id}/seats`

**Purpose:** Let the passenger confirm the journey and choose specific coach-scoped seats with complete clarity about fare, availability, and the hold.

**Sections**

| # | Section | Content and behaviour |
|---|---|---|
| 1 | Breadcrumb and back | `Home / Search / Trip`; back link returns to the results with filters intact |
| 2 | Trip header | Train name and code, date, status badge (owner/admin only), route |
| 3 | Journey summary | Departure → arrival times, duration, origin/destination names and cities, "next day" marker |
| 4 | Seat selection | Availability timestamp and refresh, coach tabs, seat grid/list, legend, selection counter |
| 5 | Fare summary | Selected seats grouped by coach, per-seat fare, total, Continue |
| 6 | Trip information | Coach/class/fare table, route stops if returned, booking policy |
| 7 | Mobile action bar | Total and "Continue" when at least one seat is selected |

**Trip header copy**

- H1 is the train name, e.g. "Padma Express".
- Subline: train code and travel date.
- Do not show internal IDs. The URL may contain the trip ID.

**Seat selection**

- Availability line: "Availability last refreshed at 10:42" with a Refresh button. This is the client's last fetch time, not a server guarantee. If it is older than 60 seconds, show "Availability may have changed — refresh."
- **Coach tabs:** one tab per coach showing code, class, fare, and available count. Example: "Coach A · Economy · ৳450 · 12 left". Coach tabs are horizontally scrollable on mobile with a visible scroll affordance, but the seat list itself is not horizontally scrollable.
- **Desktop grid:** seats grouped by coach, four per row in a 2 + aisle + 2 arrangement. Seat buttons are at least 44 × 44 px. The aisle is visual only and does not create a keyboard stop.
- **Mobile list fallback (AD-6):** below 768 px, each coach becomes a section with rows: seat number, class, fare, status, and a checkbox-style control. This is the approved fallback, not an alternative design.
- **Seat states:**
  - Available: white surface, strong border, `ink` text.
  - Selected: navy fill, white text, check icon.
  - Held: warning tint, lock icon, disabled, label "On hold".
  - Booked: neutral fill, muted text, disabled, label "Booked".
- **Selection limit:** maximum 6 seats per booking. Selecting a seventh shows "You can select up to 6 seats per booking." and leaves the selection unchanged. Selected seats remain deselectable.
- **Cross-coach selection is allowed** because the booking API accepts any set of seats on the trip. The summary groups them by coach so the passenger can see the split.
- **Counter:** "2 of 6 seats selected" near the legend, announced politely when it changes.
- **Legend:** Available, Selected, On hold, Booked. Always visible, including on mobile.
- **Refresh:** preserves selected seats that are still available; seats that became unavailable are removed with a visible notice listing coach/seat.
- **No real-time push:** availability is refreshed on load, on manual refresh, and when the browser tab regains focus. Do not imply a live socket.

**Fare summary**

- Desktop: 320 px sticky card in the right column. Mobile: sticky bottom bar; tapping the total opens a summary sheet.
- Shows each selected seat as "Coach A · Seat 12 · ৳450", subtotal, and total. The total is labelled "Total (calculated by the server when the booking is created)".
- Continue button: "Continue to passenger details". Disabled when no seats are selected, with helper "Select at least one seat."
- Hold explanation: "Your seats are held for 10 minutes once you continue and create the booking."
- If the user is signed out: Continue goes to sign-in with a return URL that preserves the trip and selected seats. After sign-in, the page restores the selection and revalidates availability.
- If the user is an operator or admin: Continue shows an explanatory dialog "Only passenger accounts can book tickets." Do not hide the seat map.

**Trip information**

- Coach table: coach, class, fare, seats.
- Route: origin, destination, and intermediate stops if the API returns them; otherwise show only the endpoints and route name.
- Policy: "Names and mobile numbers can't be changed after booking. Cancellation and refunds are not available in this release."

**Loading**

- Header and journey summary skeleton with the same height as the final content.
- Coach tabs and seat grid skeleton: 3 tab blocks and 32 seat blocks; do not render a full-page spinner.
- The fare summary skeleton is disabled and labelled "Loading seats".
- If the trip loads but seats fail, keep the trip summary and show a seat-section error with Retry.

**Empty/error**

| Condition | Presentation |
|---|---|
| Trip not found / not published | 404-style state inside the public shell: "This trip isn't available." Actions: Back to search, Home. |
| Trip departed | "This trip has already departed." Disable seat selection; offer search. |
| No seats available | Banner: "No seats are available on this trip." Offer "See other dates" (back to results) and "Search again". |
| Seat fetch 503 | Seat-section error, Continue disabled, Retry. |
| Selected seat becomes unavailable on refresh | Inline warning listing the seat; update the summary and total. |

**Accessibility**

- Coach tabs follow the ARIA tabs pattern with arrow-key navigation.
- The desktop seat grid is a group of toggle buttons: Space toggles, arrow keys move between seats, Home/End jump within a coach, and focus remains on the seat. Each seat's accessible name includes coach, seat number, class, fare, and status.
- The mobile list uses native checkboxes or switches with visible labels; the whole row is a target.
- The selection counter and total are polite live regions, but not on every keystroke.
- The hold explanation is associated with the Continue button.

---

### 4.7 Passenger information (UI-07)

**Route:** `/checkout/passengers?tripId=&seats=`
**Access:** Passenger session
**Primary API:** `POST /bookings` (with `Idempotency-Key`)

**Purpose:** Collect the manifest accurately, make the immutability clear, and create the 10-minute hold with no surprises.

**Entry guard**

- Missing/invalid trip or seats → redirect to the trip page with "Choose your seats again."
- Signed out → `/login?next=…` preserving the trip and seat selection.
- Operator/admin → 403 page: "Only passenger accounts can book tickets." Link to the public site.
- Seats no longer available → dialog before rendering the form: "Some seats are no longer available." Action returns to the trip with the remaining selection.

**Sections**

| # | Section | Content and behaviour |
|---|---|---|
| 1 | Checkout header and stepper | Steps: Seats (complete), Passengers (current), Payment (upcoming) |
| 2 | Order summary | Trip, date/time, route, selected seats, total; sticky on desktop, collapsible at the top on mobile |
| 3 | Passenger forms | One fieldset per seat; name, mobile, optional NID; seat and fare shown in the legend |
| 4 | Contact note | Account email is the contact record; it is read-only here |
| 5 | Confirmation checkbox | Required acknowledgement that the manifest cannot be changed |
| 6 | Submit bar | Total, "Continue to payment", hold explanation |
| 7 | Policy note | No cancellation/refund in the MVP; NID optional and masked for operators |

**Passenger fields**

| Field | Required | Rules | Notes |
|---|---|---|---|
| Full name | Yes | 2–120 characters, trimmed | Unicode; do not force Latin characters or title case |
| Mobile number | Yes | `^\+?[0-9]{10,15}$` after removing spaces/dashes | `inputmode="tel"`; helper example; per-passenger, not assumed shared |
| NID / identity document | No | 10–20 alphanumeric characters | Helper: "Optional. Used only on the passenger manifest." Never place in a URL |
| Seat | — | Fixed from selection | Display "Coach A · Seat 12 · Economy · ৳450" |

**Form behaviour**

- Passenger 1 card is labelled "Passenger 1"; do not assume the account holder is travelling.
- "Use my details" fills the first passenger's name and phone from the account when available. It never overwrites a field without the user's action.
- "Use the same mobile number for all passengers" copies the first valid phone to the remaining forms. It can be turned off; each field remains editable.
- Maximum 6 passenger cards, matching the seat selection.
- The page shows the account email as the contact record but does not accept email edits; email changes are out of MVP scope.

**Confirmation checkbox**

Label: **"I've checked the names and mobile numbers. The passenger manifest can't be changed after booking."**

- Required. Submit is disabled until checked.
- If a field changes after checking, keep the checkbox checked but revalidate on submit; the acknowledgement is about accuracy, not field state.

**Submit**

- Button: "Continue to payment"; pending label "Creating booking…".
- On submit: validate all fields, show an error summary at the top with links to each invalid field, and focus the summary.
- The UI generates and reuses one idempotency key for an unchanged manifest. On an ambiguous network failure, it retries with the same key before allowing edits; it does not create a second booking.
- On success (`201`): navigate to `/checkout/[bookingId]`. The hold starts now. If the response includes a payment session, keep its `checkoutUrl` in memory for the first Pay click; if `payment` is null, the checkout page creates a session through `POST /bookings/{id}/payments` when Pay is clicked. Never auto-redirect from the create response.
- On success but a slow response: do not let the user submit again; show the pending state until the request resolves or times out, then direct them to **My bookings** to check for a pending booking.

**Error states**

| Condition | Presentation |
|---|---|
| `VALIDATION_FAILED` | Inline errors + summary; preserve all values except passwords (none here). |
| `409 SEAT_TAKEN` | Dialog: "Some seats were just taken." Refetch availability and diff against the selected seat IDs to list the lost coach/seat; if the diff cannot be computed, say "Some of your selected seats were taken" without naming them. Actions: "Review seats" (back to trip with remaining selection) and "Refresh availability". |
| `409 CONFLICT` (existing pending booking for this trip, A-8) | Dialog: "You already have a booking awaiting payment for this trip." Actions: "View that booking" and "Wait for the hold to expire". Do not create a second booking. |
| `409 IDEMPOTENCY_CONFLICT` | "We couldn't safely repeat this request." Action: check **My bookings** before trying again. Do not auto-retry with a new key. |
| `401` | Session expired: explain that seat selection is saved but passenger details must be re-entered after sign-in; redirect to login with return URL. |
| `429` | Countdown; keep the form values. |
| `502` | Should not occur on booking creation; show the generic service error and retry. |
| `503` | "Booking is temporarily unavailable. Your seats are not held yet." Retry. |
| `500` | Error panel with request reference; retry; link to My bookings to check for an accidental booking. |

**Responsive**

- **< 1024 px:** order summary is a collapsible card above the forms; total in a sticky bottom bar; passenger cards full width.
- **≥ 1024 px:** 8-column form + 4-column sticky summary.
- The confirmation checkbox and submit button stay together at the end of the form; do not hide the policy note behind a tooltip.

**Accessibility**

- Each passenger is a `fieldset` with a `legend` naming the seat.
- `autocomplete="name"` and `autocomplete="tel"` on the first passenger; subsequent passengers use off/appropriate values to avoid filling the same person into every card.
- The error summary receives focus on submit failure; each error links to its field.
- The hold explanation is visible before submit, not only after.

---

### 4.8 Checkout and payment (UI-08)

**Route:** `/checkout/[bookingId]`
**Access:** Booking owner (passenger)
**Primary API:** `GET /bookings/{id}`, `POST /bookings/{id}/payments`

**Purpose:** Convert a held booking into a paid one with a clear countdown, a trustworthy payment handoff, and a recovery path for every provider outcome.

**Layout**

- Minimal header: wordmark, "Secure checkout", and a quiet "Back to my bookings" link. No marketing navigation.
- Stepper: Seats (complete), Passengers (complete), Payment (current).
- Two columns on desktop: order details left (8), payment panel right (4). Single column on mobile with a sticky pay bar.

**Sections**

| # | Section | Content and behaviour |
|---|---|---|
| 1 | Hold banner | "Seats held for 09:42" with a clock icon; warning state under 2 minutes; expired state at zero |
| 2 | Order summary | PNR, trip, date/time, route, passengers and seats, total |
| 3 | Manifest | Read-only passenger names, seats, and fares; "Passenger details can't be changed after booking." |
| 4 | Payment panel | Amount due, SSLCommerz explanation, "Pay ৳{total} securely" |
| 5 | Payment help | "You'll be redirected to SSLCommerz. Card details are never stored by this application." |
| 6 | Expiry/failure panel | Explains released seats and offers "Book again" or retry while valid |

**State matrix**

| Booking state | What the page shows | Primary action |
|---|---|---|
| `pending_payment`, hold valid | Countdown, manifest, payment panel | Pay securely |
| `pending_payment`, ≤ 2 minutes left | Amber countdown; "Seats release soon." | Pay securely (still enabled) |
| `pending_payment`, clock reached zero | "Hold ending…" while refetching, then expired state | Refresh status |
| `confirmed` | Confirmed summary; no payment form | View booking / View ticket |
| `failed` | Failure explanation; seats released | Book again |
| `expired` | Expired explanation; seats released | Book again |

**Countdown**

- The server's `holdExpiresAt` is authoritative. The client countdown is advisory.
- On reaching zero, refetch the booking before showing "Expired". Never let the UI extend the hold.
- Recompute on tab focus/visibility change to correct clock drift.
- Announced at 5 minutes, 2 minutes, 1 minute, and expiry only.
- Copy: "Seats held for 09:42" → "Seats release in 1:58" → "Hold expired".

**Payment handoff**

- Clicking Pay uses a payment session held in memory from booking creation when one is present and not expired; otherwise it calls `POST /bookings/{id}/payments`. After a page refresh, always create a fresh session through the API; never reuse an unverified URL from storage.
- Button pending label "Opening secure checkout…"; disable the button and prevent double submission.
- On success, navigate the current tab to `checkoutUrl`. Show a fallback link "Continue to secure checkout" if navigation is blocked.
- Do not open a popup by default. Do not auto-redirect on page load; payment requires an explicit click.
- The amount shown is the server total. No convenience fees, no client-side amount.

**Payment errors**

| Condition | Presentation |
|---|---|
| `409 HOLD_EXPIRED` | Switch to expired state: "Your 10-minute hold has ended. Seats were released." Action: Book again. |
| `409 INVALID_STATE_TRANSITION` | Refetch booking; show the current state. "This booking has already been updated." |
| `502 PAYMENT_PROVIDER_ERROR` | Inline alert: "The payment provider is unavailable. Your seats are still held for {time}. Try again." Keep Pay enabled. |
| `429 RATE_LIMITED` | Countdown from `Retry-After`; Pay disabled until it ends. Copy: "Too many payment attempts. Try again in {seconds}." |
| `503 SERVICE_UNAVAILABLE` | "We couldn't start the payment. Your seats are still held. Try again." Retry. |
| Network failure | Same as 503; do not claim payment failed. |
| `401` | Session expired: sign in again to return to this booking. |

**Expired/failed copy**

- Expired: "The 10-minute hold ended before payment was completed. The seats are available to other passengers now."
- Failed: "The payment wasn't completed and the seats were released."
- Both: "Start a new booking" primary; "Back to my bookings" secondary.
- Do not offer cancellation or refunds.

**Responsive**

- **< 768 px:** hold banner at the top, summary, manifest, payment panel; sticky bottom bar with total and Pay; timer also in the bar so it remains visible.
- **≥ 1024 px:** order details left, sticky payment panel right.
- The sticky bar must not cover the last form control; add bottom padding equal to its height plus safe area.

**Loading**

- Page skeleton for summary and payment panel; no full-page spinner after the initial load.
- During Pay, keep the page visible; show the button pending state and a small progress indicator.
- If the booking refetch fails, keep the last known state with a warning rather than switching to a false success.

**Accessibility**

- Countdown is not announced every second; provide a visible and accessible label.
- The Pay button's accessible name includes the amount.
- The redirect is described before it happens; focus is not moved unexpectedly.
- Error alerts use `role="alert"`.

---

### 4.9 Booking confirmation (UI-09)

**Route:** `/checkout/[bookingId]/result?outcome=success|fail|cancel`
**Access:** Booking owner (passenger); the page renders no booking data from query parameters.
**Primary API:** `GET /bookings/{id}`, `GET /bookings/{id}/tickets`

**Purpose:** Tell the passenger the verified outcome, remove ambiguity after the payment redirect, and prevent duplicate payment.

**Critical rule:** `outcome` is only a hint for which progress copy to start with. The displayed state is always derived from the booking API.

**States**

| State | Trigger | Screen | Actions |
|---|---|---|---|
| Verifying | Arrived with `outcome=success`; booking still `pending_payment` | Three-step progress: Returned from SSLCommerz → Verifying payment → Issuing tickets | None; "This usually takes a few seconds." |
| Confirmed | API returns `confirmed` | Success headline, PNR, trip, passengers, tickets | View ticket, View booking, Book another trip |
| Confirmation pending | Poll timed out; booking still `pending_payment` | Amber: "We're still confirming your payment." | Refresh status, View booking; **no Pay again** |
| Payment failed | Booking `failed` | "Payment wasn't completed." | Book again; Back to my bookings |
| Payment cancelled | `outcome=cancel` and booking still pending | "Payment was cancelled." | Try payment again while held; Back to booking |
| Expired | Booking `expired` | "The hold expired before payment was confirmed." | Book again; Back to bookings |
| Not found / not owner | 404/403 | "We couldn't find this booking." | My bookings, Search |
| Session expired | 401 | Sign-in prompt with return URL | Sign in |

**Polling**

- Start after the booking fetch if the state is `pending_payment` and the outcome hint was success.
- Poll every 2 seconds for up to 30 seconds, pausing when the tab is hidden and resuming on focus.
- Stop immediately on `confirmed`, `failed`, or `expired`.
- On timeout, show **Confirmation pending**, not failure. The payment may still be verified by IPN.
- Provide a manual "Refresh status" action. Never start a new payment from an ambiguous state.
- If the user has arrived with `outcome=fail` or `cancel`, do not poll for success; show the corresponding state but still trust the API over the query.

**Confirmed screen**

| Section | Content |
|---|---|
| Result header | Check icon, "Booking confirmed", one-sentence reassurance |
| Reference | PNR in a copyable monospace field; ticket numbers when available |
| Journey | Train, date, departure/arrival, origin/destination |
| Passengers | Name, coach/seat, class, fare per passenger |
| Total | `৳{total}` with "BDT" fine print |
| Tickets | One row per passenger with "View ticket"; QR thumbnail only if the API returns it and the viewer is the owner (or an admin receiving `qrPayload`) |
| Actions | View booking (primary), Book another trip (secondary) |
| Fine print | "Keep your PNR and ticket ready when requested. No email or SMS is sent in this release." |

**Pending screen copy**

- "We're still confirming your payment with SSLCommerz. You don't need to pay again."
- "Your booking will update automatically when confirmation completes."
- Actions: Refresh status, View booking.
- If the hold has expired while pending, refetch the booking and show the verified expired state instead of implying seats are still held. The passenger UI does not claim a payment is "under review"; that flag belongs to the admin payment view.

**Failure/cancel copy**

- Failed: "The payment wasn't completed. Your seats were released."
- Cancelled: "You cancelled the payment. Your seats are still held until {time} if the hold is valid."
- Primary action depends on the verified booking state: **Try payment again** (checkout link) only while the booking is still `pending_payment` and the hold is valid; **Book again** once the API shows `failed` or `expired`, because those states have released the seats.
- A cancelled or failed redirect hint does not override a pending API state; the page may offer a retry only after the booking refetch confirms `pending_payment`.

**Loading**

- Initial fetch skeleton with the result card shape.
- Verifying state uses a three-step progress list, not a spinner alone; the current step has a text label.
- Do not animate a success check before the API confirms.

**Responsive**

- Centred card, max 720 px; single column; ticket actions stack; no sticky bar.
- PNR and ticket numbers wrap only at separators; never truncate.

**Accessibility**

- On state change, move focus to the result H1 and announce the outcome in a polite live region.
- Progress steps use a list with `aria-current="step"`.
- Do not use confetti or a flashing animation; a single check transition is enough and is removed under reduced motion.

### 4.10 Ticket details (UI-12)

**Route:** `/tickets/[ticketNumber]`
**Access:** Booking owner, admin, or the operator who owns the trip
**Primary API:** `GET /tickets/{ticketNumber}`, then `GET /bookings/{ticket.bookingId}` and `GET /trips/{booking.tripId}` for PNR, journey, passenger, fare, and class context.

**Data dependency:** the ticket endpoint alone does not include PNR, journey, passenger name, or fare. Fetch the booking detail after the ticket resolves. Fetch the trip only for coach/class enrichment; a `cancelled` or `draft` trip is not readable by a passenger, so omit the class when that call returns `403` instead of blocking the ticket.

**Purpose:** Provide a clear, printable e-ticket that can be presented when requested, while protecting the QR payload and passenger data.

**Layout:** centred document card, max 760 px, on a light page. The card looks like a ticket, not a marketing panel. On desktop, journey details sit left and the QR/actions right; on mobile everything stacks.

**Sections**

| # | Section | Content |
|---|---|---|
| 1 | Document header | Wordmark, "E-Ticket", ticket number, status badge |
| 2 | Journey | Train name and code, date, origin → destination, departure/arrival, duration |
| 3 | Passenger and seat | Passenger name, coach, seat number, fare; class when the trip detail is readable |
| 4 | Booking reference | PNR with copy action; booking link |
| 5 | QR (owner; admin if returned) | QR code, short instruction, ticket number |
| 6 | Status notice | Valid, used, or void explanation |
| 7 | Actions | Print / Save as PDF, copy ticket number, view booking |
| 8 | Fine print | Issued date, "Present this ticket when requested." |

**Ticket states**

| Status | Display | QR | Actions |
|---|---|---|---|
| `issued` | Valid badge; normal ticket | Owner; admin only if `qrPayload` is returned | Print, copy, view booking |
| `used` | "Used" badge; muted ticket | Replace QR with a "Used" stamp; do not invite presentation | Print still allowed for records |
| `void` | Red/neutral notice: "This ticket is no longer valid." | Hidden | View booking; no print of QR |

**Access variants**

- **Owner:** full ticket, QR payload rendered as a QR image, passenger name, PNR.
- **Admin:** full ticket data with a small "Admin view" label; the QR is shown only if the API returns `qrPayload` for an admin (see UD-12).
- **Operator owning the trip:** limited ticket: ticket number, journey, coach/seat, status. No QR, no passenger NID. A banner reads "Operator view — QR code hidden."
- **Other roles / not owner:** 403 state without confirming the ticket exists.

**QR rules**

- Render at least 160 × 160 px on screen (200 px preferred) with a quiet zone; do not overlay the logo inside the code.
- The raw payload is never printed as text, placed in a URL, or sent to analytics.
- Alt text: "QR code for ticket TKT-8F3K2M9Q".
- If QR generation fails, show the ticket number and "QR unavailable — use the ticket number at the station" rather than a broken image.
- Do not add a scanner, validation button, or "mark as used" action; no such endpoint exists.

**Actions**

- **Print / Save as PDF:** uses the browser print dialog. No PDF generation endpoint exists, so the label must not promise a downloaded file.
- **Copy ticket number:** shows a confirmation toast.
- **View booking:** links to the owning booking detail.
- The ticket page does not offer cancellation, refund, passenger edits, or payment.

**Print specification**

- A4 or Letter, portrait, one page per ticket.
- Hide the global header, footer, account menu, tab bar, and action buttons.
- White background; black text; borders remain visible in grayscale.
- Keep the QR at least 35 mm square.
- Show PNR, ticket number, passenger, train, date, route, coach/seat, fare, and status.
- Add a print timestamp and the ticket number in small type in the footer.

**Loading/empty/error**

| Condition | Presentation |
|---|---|
| Loading | Ticket-shaped skeleton; QR area reserved. |
| `404` | "Ticket not found." Check the ticket number or open **My bookings**. |
| `403` | Generic "You don't have access to this ticket." |
| `503` | Retry panel; do not show a cached ticket from another session. |

**Responsive**

- < 768 px: header, journey, passenger/seat, PNR, QR, actions stacked; QR centred; print button full width.
- ≥ 768 px: two columns; QR and actions on the right; journey details on the left.
- Long passenger names wrap; PNR and ticket numbers never truncate.

**Accessibility**

- Use a definition list or table for labelled ticket fields; do not rely on visual position.
- QR has descriptive alt text; the ticket remains usable if the image fails.
- Status has text, not only colour or a stamp.

---

### 4.11 Passenger dashboard (UI-10)

**Route:** `/bookings`
**Access:** Any authenticated role (own bookings only)
**Primary API:** `GET /bookings`

**Purpose:** Give the passenger one place to finish a pending payment, find an upcoming trip, and open past tickets.

**Sections**

| # | Section | Content and behaviour |
|---|---|---|
| 1 | Page header | H1 "My bookings"; supporting text; "Book a trip" CTA for passengers only |
| 2 | Attention banner | The most urgent pending-payment booking, otherwise the nearest upcoming confirmed trip |
| 3 | Status tabs | All, Awaiting payment, Confirmed, Expired, Failed |
| 4 | Booking list | Cards in reverse chronological order, 20 per page |
| 5 | Pagination | Previous/next; page number on desktop |
| 6 | Empty state | No bookings vs no results for the selected status |

**Attention banner**

- Priority 1: a `pending_payment` booking with a valid hold. Show route, date, "Awaiting payment", countdown, and **Complete payment**.
- Priority 2: the nearest `confirmed` booking with a future departure among the loaded bookings. If none is loaded, omit the banner rather than paging through history; do not build an unsupported departure-date filter. Show route, date, PNR, and **View booking**; show **View ticket** only when that booking's ticket list is already loaded for the banner.
- If neither exists, the banner is omitted; do not reserve an empty card.
- The banner is not dismissible; it disappears when the state changes.
- Do not expose another passenger's booking or a booking the user cannot access.
- Do not fetch booking detail or tickets for every card to populate the banner; at most, resolve tickets for the single banner booking.

**Status tabs**

- Each tab maps to the API `status` filter: `pending_payment`, `confirmed`, `expired`, `failed`.
- "All" uses no status filter.
- Tabs show counts only if they can be obtained without extra misleading queries; the MVP may omit counts. Do not show a count for "All" unless the total is known.
- Horizontal scroll on mobile with a visible fade; active tab has a navy underline and `ink` text.

**Booking card anatomy**

| Region | Content |
|---|---|
| Top row | PNR (monospace), status badge |
| Journey | Origin → destination, travel date, departure/arrival, train |
| Meta | Seat count, total in BDT |
| Action | State-dependent primary action |

**State-dependent actions**

| Status | Primary action | Secondary |
|---|---|---|
| `pending_payment` (hold valid) | Complete payment | View booking |
| `pending_payment` (hold ending) | Complete payment (still enabled until server expiry) | View booking |
| `confirmed`, future departure | View booking | — |
| `confirmed`, past departure | View booking | — |
| `expired` | View booking | Book again (search) |
| `failed` | View booking | Book again (search) |

- Do not show "Cancel booking" or "Refund".
- "Book again" links to search prefilled with the route and a future date only if the original date is in the future; otherwise it opens a plain search.
- The card links to booking detail; the primary action must not trigger the card link twice.

**Empty states**

| Condition | Content |
|---|---|
| No bookings at all | "No bookings yet." "Search trains and reserve your first seat." Primary: Search trains. |
| No bookings for a status | "No {status} bookings." Secondary: Show all bookings. |
| Signed-out / expired session | Redirect to login; do not render an empty dashboard. |

**Loading/error**

- Three booking-card skeletons plus banner skeleton; no full-page spinner.
- `503`: "Your bookings are temporarily unavailable." Retry; keep the page header.
- `401`: sign-in redirect with return URL.
- Unknown pagination page: show the nearest valid page or a "Page not found" state with a link to page 1.

**Responsive**

- < 768 px: cards full width; status tabs scroll; actions full width inside the card; banner stack.
- ≥ 1024 px: list remains a single column for scanability; the banner spans the content width.
- No dense table on mobile; use the same card at all sizes.

**Accessibility**

- Status tabs follow the ARIA tabs pattern or are links with `aria-current`; arrow keys move between tabs.
- Each booking card is an article with a heading containing the route or PNR.
- The countdown is announced at the same thresholds as checkout, not every second.
- The primary action has an accessible name that includes the PNR or route.

---

### 4.12 Booking detail (UI-11)

**Route:** `/bookings/[bookingId]`
**Access:** Owner, admin, or operator owning the trip (read-only for non-owners)
**Primary API:** `GET /bookings/{id}`, `GET /bookings/{id}/passengers`, `GET /bookings/{id}/tickets`

**Purpose:** The persistent record of one booking: status, journey, manifest, tickets, and the next valid action.

**Sections**

| # | Section | Content |
|---|---|---|
| 1 | Header | H1 "Booking {PNR}", status badge, back link, role-specific actions |
| 2 | Status panel | State-specific explanation and primary action |
| 3 | Journey | Train, date, departure/arrival, origin/destination, duration |
| 4 | Passengers | One row per passenger: name, phone, coach/seat, class, fare; NID masked |
| 5 | Tickets | One row per ticket with status and "View ticket" |
| 6 | Timeline | Booking created → payment → tickets issued, based on available timestamps |
| 7 | Policy | No cancellation/refund in MVP; manifest immutable after booking |

**Status panel**

| State | Content | Primary action |
|---|---|---|
| `pending_payment` | "Awaiting payment" + hold countdown + total | Complete payment (owner only) |
| `pending_payment`, hold ended by clock | "Hold ending — refreshing status" | Refresh |
| `confirmed` | "Confirmed on {date}" + total + ticket availability | View ticket |
| `expired` | "The hold expired and the seats were released." | Book again |
| `failed` | "Payment failed and the seats were released." | Book again |

- Non-owner viewers (admin/operator) see the state but no Pay action.
- If confirmation is pending after a payment redirect, show the same reassurance as the confirmation page: do not pay again.
- Do not show internal seat states (`held`, `booked`) on the passenger detail; show the passenger-visible booking status only.

**Passenger manifest**

- Columns: passenger name, mobile, coach/seat, class, fare, NID. Class is derived from the trip coaches when the trip detail is readable; omit it for cancelled trips the viewer cannot read rather than blocking the manifest.
- Owner sees their own NID masked by default with a "Show" toggle; never print it on the ticket.
- Operator sees name, phone, and masked NID (`****1234`); admin sees full data with a clear "Admin view" label.
- No edit controls; the manifest is immutable (API-6). If an edit is requested, the copy explains that changes are not available and a new booking is required.
- Long names wrap; the table becomes a stacked list on mobile.

**Tickets**

- Show ticket number, passenger, seat, status, issued time.
- Each row links to the ticket page if the viewer is authorized.
- If the booking is confirmed but the ticket list is empty, show "Tickets not available yet — refresh" rather than a blank section. This should be rare because tickets are issued in the confirmation transaction.
- Operator view: status and seat only, no QR.

**Timeline**

- Three to four steps: Booking created → Payment verified → Tickets issued.
- Use timestamps where available (`createdAt`, `confirmedAt`, `issuedAt`); do not fabricate missing times.
- Pending: current step is "Awaiting payment"; future steps are muted.
- Expired: "Hold expired" terminal step; failed: "Payment failed" terminal step.
- No editable timeline, no comments.

**Actions by role**

| Role | Actions |
|---|---|
| Owner | Complete payment (pending), View ticket, Copy PNR, Back to bookings |
| Operator (own trip) | View ticket (limited), Back to operator bookings; no pay/edit |
| Admin | View ticket (full when `qrPayload` is returned), View payments filtered by booking, Back to admin bookings; no pay/edit |

**Loading/error**

- Header + status + journey skeleton; manifest and ticket rows reserved.
- `403`: generic access message; do not reveal whether the booking exists.
- `404`: "Booking not found"; link to My bookings.
- `503`: retry panel; keep the last known summary with a warning if already loaded.
- `401`: login with return URL.

**Responsive**

- < 768 px: status panel, journey, passengers, tickets stacked; manifest as labelled cards; sticky action only for pending payment.
- ≥ 1024 px: 8-column details + 4-column status/action card; manifest table full width below.
- Print is not offered for the whole booking, only individual tickets.

**Accessibility**

- The status region is a labelled section, not only a badge.
- The manifest table uses header associations; the mobile version uses a definition list per passenger.
- The NID reveal control has an accessible name and states whether the value is hidden.
- The timeline is an ordered list with current/completed states conveyed by text.

---

### 4.13 Operator console (UI-13 to UI-17)

**Access:** Operator session. Passenger → 403. Pending/suspended operator → read-only console with a status banner. Rejected operator cannot sign in.
**Shell:** Navy sidebar + top bar (§3.3). No public footer.
**Purpose:** Manage only the operator's own trains, routes, trips, and read-only booking support, with strong guardrails around published trips.

**Operator status banners**

| Status | Banner | Effect |
|---|---|---|
| `pending` | Amber: "Your operator account is awaiting approval. You can view this console, but creating or changing resources is locked." | All create/edit/publish/cancel buttons disabled with an explanation; trains, routes, and trips remain readable. The bookings list is unavailable. |
| `approved` | No banner; a small "Approved" badge in the overview header | Full operator writes and booking oversight. |
| `suspended` | Red: "Operator access is suspended. You can view your account and resources, but operator changes are blocked." | Same read-only treatment as pending; the bookings list is unavailable. |
| `rejected` | Not reachable: sign-in is denied | — |

- Do not show a generic 403 page for pending/suspended operators; show the console with the banner. This keeps their data understandable.
- `GET /operator/bookings` returns `403` for pending and suspended operators. For those statuses, hide the **Bookings** navigation item (or show it disabled with "Available after approval") and never call the endpoint; show the explanation in the bookings section if reached directly.
- Any write attempted by a stale tab returns `403 OPERATOR_NOT_APPROVED` or `OPERATOR_SUSPENDED`; show the banner message in a modal and refresh the session state.

#### 4.13.1 Operator overview (UI-13)

**Route:** `/operator`

**Sections**

| # | Section | Content |
|---|---|---|
| 1 | Header | "Operator console", company name, approval badge |
| 2 | Status banner | Pending/suspended explanation when applicable |
| 3 | Stat tiles | Draft trips, Published trips, Pending-payment bookings, Bookings on your trips |
| 4 | Setup checklist | Complete profile, create a train, create a route, create and publish a trip |
| 5 | Upcoming trips | Next five published departures with route, date, seats, status |
| 6 | Recent bookings | Five most recent bookings on own trips with PNR, date, status, total |
| 7 | Quick links | New trip, New route, New train, View bookings |

- Counts come from the `total` of the corresponding list endpoints, not from a dashboard analytics endpoint. Label each tile with its scope: "Draft trips" (all drafts), "Published trips" (all published), "Pending-payment bookings" (all own bookings with that status), "Bookings on your trips" (all time).
- Booking tiles and the recent-bookings section are shown only for approved operators. For pending/suspended operators, replace them with "Booking oversight is available after approval." Do not call `/operator/bookings` for those statuses.
- Do not show revenue, conversion, or seat-sold charts; no such endpoint exists.
- Setup checklist items are links. Completed items show a check; incomplete items show the next action. Pending operators see the checklist but actions are disabled with the banner explanation.
- Empty overview: "No trips yet. Create a train and route, then add your first trip." Do not show blank tiles without explanation.

#### 4.13.2 Trains (UI-14)

**Routes:** `/operator/trains`, `/operator/trains/new`, `/operator/trains/[trainId]`

**List**

| Column | Content |
|---|---|
| Code | Uppercase code, monospace |
| Name | Train name |
| Seats | `totalSeats` (1–65) |
| Status | Active / inactive badge |
| Updated | Last update date |
| Actions | Edit, Deactivate/Reactivate |

- Filters: active status; sort by created date, code, or name.
- Create button: "New train".
- No search/filter by free text; the API does not support it.
- Empty state: "No trains yet." CTA "Create your first train"; pending operator sees the CTA disabled.

**Create/edit form**

| Field | Required | Rules |
|---|---|---|
| Code | Yes on create | 2–12 uppercase letters, digits, or hyphens; unique per operator; read-only on edit |
| Name | Yes | 2–120 characters |
| Total seats | Yes | Integer 1–65; cannot be reduced below the seat count of an active trip |
| Active | Edit only | Toggle; deactivating a train with non-cancelled trips is blocked |

- The form has a single primary "Save train"; pending label "Saving…"; cancel returns to the list with an unsaved-changes guard.
- Helper: "A train can have at most 65 seats across all coaches."
- Admin variant: operator selector required on create; show an "Admin action" note that the change is audited. Ownership cannot be changed after creation.

**Errors**

- `409 RESOURCE_IN_USE`: "This train is used by a trip and can't be deactivated." Show a link to Trips; the operator can locate affected trips from the trip list.
- `409 CONFLICT` duplicate code: inline under Code.
- `403 OPERATOR_NOT_APPROVED`/`SUSPENDED`: banner + modal; refresh.
- `503`: retry; preserve values.

#### 4.13.3 Routes (UI-15)

**Routes:** `/operator/routes`, `/operator/routes/new`, `/operator/routes/[routeId]`

**List**

- Columns: code, name, origin → destination, stops count, active status, updated, actions.
- Filters: active status; sort by created date, code, name.
- Empty: "No routes yet." CTA "Create a route".

**Route builder**

| Field | Required | Rules |
|---|---|---|
| Code | Yes on create | 2–12 uppercase letters, digits, hyphens; unique per operator; read-only on edit |
| Name | Yes | 2–120 |
| Origin station | Yes | Active station; read-only after creation |
| Destination station | Yes | Active, different from origin; read-only after creation |
| Stops | Yes | 2–20 rows; first = origin, last = destination; unique stations; sequence 1..N |
| Stop arrival offset | Yes | 0–10,080 minutes from departure; non-decreasing |
| Stop departure offset | Yes | ≥ arrival offset; 0–10,080 |
| Distance | No | 0–5,000 km |

- Stop rows contain a station combobox, arrival/departure offset fields, and up/down/remove actions. Reordering is possible with buttons, not drag-only.
- Show a route timeline preview with station names and relative offsets.
- Validation summary at the top; inline errors on rows; first invalid row receives focus.
- Stops cannot be changed when a published trip references the route: `409 RESOURCE_IN_USE`. The UI disables the stops editor in that case and explains why.
- Admin variant: operator selector required on create; ownership is audited and cannot be changed.
- Unsaved-changes guard when leaving a dirty builder.

#### 4.13.4 Trips (UI-16)

**Routes:** `/operator/trips`, `/operator/trips/new`, `/operator/trips/[tripId]`

**Trip list**

- Status tabs: All, Draft, Published, Cancelled, Completed. Each maps to the API `status` filter with `mine=true`.
- Table columns: train, route, departure, seats, status, updated, actions.
- Default sort: departure ascending; pagination 20 per page.
- Row actions by state:
  - Draft: Edit, Publish, Delete.
  - Published: View, Cancel, View bookings.
  - Cancelled/Completed: View.
- Empty state by tab: "No draft trips", "No published trips", etc.; primary "Create a trip" for draft/all.
- Do not show booking counts per trip; no aggregate endpoint exists. Use "View bookings" to filter the bookings list.

**Create trip**

| Field | Required | Rules |
|---|---|---|
| Train | Yes | Owned, active; select from own trains |
| Route | Yes | Owned, active |
| Departure | Yes | Future date-time in Asia/Dhaka |
| Arrival | Yes | After departure |
| Coaches | Yes | 1–10 rows; total seats 1–65 |
| Coach code | Yes per row | 1–4 characters; unique within the trip |
| Travel class | Yes per row | 1–40 characters; operator-defined |
| Fare | Yes per row | Integer 0–1,000,000 BDT |
| Seat count | Yes per row | 1–65; running total ≤ 65 |

- The form shows a running total: "42 of 65 seats".
- Add/remove coach rows with buttons; no drag-only interaction.
- Origin, destination, operator, seat ordinals, and seat count are derived by the server; the UI only previews them.
- Submitting creates a **draft** and all seats atomically. Button: "Save draft trip".
- On success, go to trip detail with a success toast "Draft created — review and publish when ready."
- Duplicate train/route/departure → `409 CONFLICT`: inline on departure with a clear message.

**Trip detail**

| Section | Content |
|---|---|
| Header | Train, route, departure, status badge, actions |
| Summary | Operator, date/time, duration, station names, total seats |
| Coach inventory | Table of coach, class, fare, seats; published trips also show available/held/booked counts from `GET /trips/{id}/seats` |
| Booking link | "View bookings on this trip" for approved operators on published/cancelled/completed trips |
| Publishing note | Draft: "Publishing locks coaches, fares, times, and station details and creates seat inventory." |
| History | `publishedAt` when available; `updatedAt` as the last change time |

**State-specific actions**

| State | Actions | Confirmation |
|---|---|---|
| Draft | Edit, Publish, Delete | Publish: "Coaches, fares, times, and station details become read-only. Seat inventory is created now." Delete: "This permanently deletes the draft and its unsold seats." |
| Published | View bookings, Cancel | Cancel: "Only trips with no confirmed bookings can be cancelled. No refunds are issued in this release." |
| Cancelled | View bookings | None |
| Completed | View bookings | None |

- Publish success: status becomes `published`, structure locks, inventory is available. Publish failure `503`: "The trip is still a draft. Nothing was published. Try again." Retry is safe.
- Cancel failure `409 TRIP_HAS_BOOKINGS`: "This trip has confirmed bookings and can't be cancelled." Link to bookings on the trip.
- Structural edit of a published trip returns `409 TRIP_PUBLISHED`; replace the edit action with a read-only explanation rather than showing a disabled form.
- Cancelled trip: show "Cancelled" prominently; held seats have been released; no refund action.
- Do not show passenger identities in the trip inventory; use **Bookings** for the manifest.

#### 4.13.5 Operator bookings (UI-17)

**Routes:** `/operator/bookings`, `/operator/bookings/[bookingId]`

**Purpose:** Read-only support for bookings on the operator's own trips.

**Access guard:** Approved operators only. `GET /operator/bookings` returns `403 OPERATOR_NOT_APPROVED` or `403 OPERATOR_SUSPENDED` for pending/suspended operators. For those statuses, render "Booking oversight is available after approval." with a link to the account page; do not retry the request.

**List**

- Filters: trip (select from own trips), status, created-from, created-to; pagination.
- Table: PNR, trip, seat count, total, status, created.
- Default sort: newest first.
- All actions are read-only. Do not show Pay, Refund, Cancel, or Edit.
- Empty: "No bookings on your trips yet." If filters produced the empty state: "No bookings match these filters." Clear filters.

**Detail**

- Header: PNR, status, back link.
- Journey summary.
- Manifest: passenger name, mobile, coach/seat, class, fare; NID masked as `****1234`.
- Tickets: ticket number, passenger, seat, status; no QR.
- No payment controls, no refund, no cancellation.
- Operator sees only bookings whose trip `operatorId` matches; the API enforces this and the UI shows a generic 403 if a link is wrong.

**Shared operator responsive behaviour**

- < 1024 px: sidebar drawer; stat tiles 2 × 2; tables become stacked cards with labelled fields; page actions become a full-width row.
- < 768 px: forms single column; coach and stop builders stack with clear "Move up/down/Remove" buttons; sticky save bar; dialogs become full-screen sheets.
- Data tables never force horizontal scrolling; use a card fallback with priority fields and a "View details" action.
- Long coach/route builders use collapsible sections but keep validation errors visible.

**Shared operator states**

- Page skeleton: header, four stat tiles, five table rows.
- Write actions show inline pending states and disable duplicate submission; no optimistic status change.
- After publish/cancel/role-affecting actions, refetch the record and show the server's status.
- Every destructive or irreversible action uses a confirmation dialog with the consequence and the object name.

### 4.14 Admin console (UI-18 to UI-25)

**Access:** Admin session. Non-admin → 403. Admin cannot change their own role; the UI hides that action.
**Shell:** Navy sidebar + top bar. No public footer.

#### 4.14.1 Admin overview (UI-18)

**Route:** `/admin`

| # | Section | Content |
|---|---|---|
| 1 | Header | "Admin console", "Signed in as {name}" |
| 2 | Stat tiles | Pending operator approvals, Payments needing review, Bookings created today, Active users |
| 3 | Operator queue | Five pending applications with company, contact, created date, "Review" |
| 4 | Payment review | Five `needsReview` payments with booking ID, amount, created, "Inspect" |
| 5 | Recent audit | Five latest entries with actor, action, entity, time, "View log" |
| 6 | Quick actions | Review operators, Review payments, Add station, Open audit log |

- Counts come from list `total` values; no analytics endpoint exists. Label the time scope where relevant ("today" uses the Asia/Dhaka day).
- Do not show revenue, conversion, or charts.
- Empty queue: "No operator applications waiting." / "No payments need review." with a link to the full list.
- The overview must be useful on a laptop without horizontal scrolling; tables collapse to short lists.

#### 4.14.2 Users (UI-19)

**Routes:** `/admin/users`, `/admin/users/[userId]`

**List**

- Filters: search `q` (name/email), role, active status.
- Sort: newest, email, role.
- Table columns: name, email, role, operator status (for operators), active, created, actions.
- Row action: "View user". No delete action exists.
- Empty: "No users match these filters."

**User detail**

| Section | Content |
|---|---|
| Identity | Name, email, role badge, active status, joined date, phone |
| Operator data | Company name and operator status when role is operator |
| Role action | Select `passenger`, `operator`, or `admin`; confirmation explains the access change and session revocation |
| Status action | Activate/deactivate; confirmation explains that existing sessions are revoked |
| Related audit | Optional: recent audit entries where this user is the actor (`actorId`) or the entity (`entityType=USER&entityId={userId}`), loaded via `GET /admin/audit-logs`; omit the section if not loaded |

**Role change rules**

- Confirm dialog: "Change {name}'s role from {old} to {new}? Their existing sessions will be ended and access will change immediately."
- Changing a user to `operator` sets `operatorStatus: approved` per the API; state this in the dialog.
- An admin cannot change their own role. Hide the control on their own record; if the API returns `409`, explain and refresh.
- If demotion is rejected with `409 CONFLICT`, show "At least one active admin is required." and keep the current role.
- After success, update the record from the response and show a toast; do not assume the change.

**Status change rules**

- Deactivate: "Deactivate {name}? Existing sessions are revoked and protected actions are blocked."
- Reactivate: "Reactivate {name}? They will be able to sign in again."
- Do not offer self-deactivation in the UI (see UD-11 in §9; requires confirmation because the API currently restricts only self-role change).
- No password reset or email change actions exist in the MVP.

#### 4.14.3 Operators (UI-20)

**Routes:** `/admin/operators`, `/admin/operators/[operatorId]`
**Primary APIs:** `GET /admin/operators?status=` for the queue; `GET /admin/users/{operatorId}` for the detail record; `POST /admin/operators/{operatorId}/approve|reject|suspend|reactivate` for transitions. There is no operator-detail `GET` endpoint.

**Queue and list**

- Default tab: Pending. Tabs: Pending, Approved, Rejected, Suspended. Each maps to `status`.
- Table columns: company, contact name, email, phone, status, created date, actions.
- The operator list endpoint has no sort parameter. Keep the API order, do not offer a sort control, and show the created date (`createdAt`).
- Empty: "No pending operator applications." / "No operators with this status."
- Rejected operators are listed for oversight but have no transition action.

**Detail**

| Section | Content |
|---|---|
| Identity | Contact name, email, phone, company, account status |
| Operator status | Badge and plain-language explanation of what the state allows |
| Review action | Approve/Reject for pending; Suspend for approved; Reactivate for suspended |
| Reason | Optional textarea, max 500 characters, included in the audit entry |
| Related audit | Optional: audit entries where the operator is the actor (`actorId`) or the entity (`entityType=USER&entityId={operatorId}`), loaded via `GET /admin/audit-logs`; omit if not loaded |

**Transitions**

| Current | Offered actions | Effect |
|---|---|---|
| `pending` | Approve, Reject | Approve unlocks operator writes; reject denies sign-in |
| `approved` | Suspend | Operator can sign in with passenger-level access; operator writes blocked |
| `rejected` | None | Read-only oversight |
| `suspended` | Reactivate | Returns to approved; operator writes restored |

- Do not offer transitions outside this table. The API returns `409 INVALID_STATE_TRANSITION`; the UI should not make that error reachable in normal use.
- Confirmation dialog states the consequence in one sentence:
  - Approve: "Approve {company}? They will be able to create trains, routes, and trips."
  - Reject: "Reject {company}? They will not be able to sign in."
  - Suspend: "Suspend {company}? They can sign in with passenger-level access, but operator changes will be blocked."
  - Reactivate: "Reactivate {company}? Operator access will be restored."
- The reason field is optional; do not force a reason for MVP.
- Every transition writes an audit entry; show "Recorded in the audit log" after success.
- Double submission is prevented; a second decision in another tab returns 409 and refreshes the record.

#### 4.14.4 Stations (UI-21)

**Routes:** `/admin/stations`, `/admin/stations/new`, `/admin/stations/[stationId]`

**List**

- Filters: search `q` (code/name/city), active status.
- Table columns: code, name, city, active, updated, actions.
- Create: "New station".
- No bulk import; no such endpoint.

**Form**

| Field | Required | Rules |
|---|---|---|
| Code | Yes on create | 2–8 uppercase letters/digits; unique; read-only on edit |
| Name | Yes | 2–120 |
| City | Yes | 2–80 |
| Active | Edit only | Toggle |

- Delete is a **soft deactivate**; label the action "Deactivate", not "Delete".
- `409 RESOURCE_IN_USE`: "This station is used by an active route and can't be deactivated." Show a link to Routes; the admin can locate affected routes from the route list.
- Duplicate code: inline under Code.
- All changes are audited. Show a short "Admin changes are recorded" note near the save action.
- Empty: "No stations yet." CTA "Add the first station".

#### 4.14.5 Catalog oversight: routes, trains, and trips (UI-22)

**Routes:** `/admin/routes`, `/admin/routes/new`, `/admin/routes/[routeId]`, `/admin/trains`, `/admin/trains/[trainId]`, `/admin/trips`, `/admin/trips/[tripId]`

- Reuse the operator route, train, and trip components in an **admin-scoped variant**.
- List variants add an **Operator** column showing the operator ID, plus an operator filter (`operatorId`). The admin train/trip detail can resolve the company name through `GET /admin/users/{operatorId}`.
- Admin create forms require an operator selection. Routes and trains need `operatorId` in the create body; for trips, choose the operator, then a train and route owned by that operator; the server derives ownership from the train.
- Show an "Admin action" label near save/publish/cancel; the audit log records the actor.
- All structural rules are identical to §4.13.2–§4.13.4: published trips are immutable; cancellation requires zero confirmed bookings; draft deletion is permanent; 409 errors are explained inline.
- Admin does not get a separate booking-creation screen.

#### 4.14.6 All bookings (UI-23)

**Route:** `/admin/bookings`, `/admin/bookings/[bookingId]`

**List**

- Filters: status, PNR, user ID, trip ID, created-from, created-to; pagination.
- Table columns: PNR, user email, trip, seat count, total, status, created.
- Sort: newest first.
- No edit, cancel, refund, or delete actions exist.

**Detail**

- Read-only header: PNR, status, user (resolved from `userId` through `GET /admin/users/{userId}` when needed), trip, operator ID, total.
- Manifest: passenger name, phone, coach/seat, class, fare, NID (admin view).
- Tickets: number, passenger, seat, status; link to ticket.
- Payments: link to `/admin/payments?bookingId=…`; do not imply payment capture controls.
- No action that changes booking state.

#### 4.14.7 Payments (UI-24)

**Route:** `/admin/payments`

**Purpose:** Read-only reconciliation of payment attempts, including late or ambiguous payments.

**List**

- Filters: status, `needsReview`, booking ID, created-from, created-to.
- Table columns: transaction reference (`tranId`), booking ID, amount, currency, status, needs-review flag, created.
- Rows with `needsReview` use a warning tint and a left border; the flag is text + icon, not only colour.
- Sort: newest first.
- No "Confirm", "Refund", or "Retry" actions.

**Detail drawer**

| Field | Content |
|---|---|
| Reference | `tranId` in monospace with copy action |
| Booking | Booking ID with link to the booking |
| Amount | `৳{amount}` and `BDT` |
| Status | Payment status badge |
| Validated | Validation timestamp when present |
| Review flag | Explanation: "Late or ambiguous payment. Reconcile outside the system; manual confirmation/refund is out of MVP scope." |

- If `needsReview` is true, the page must not suggest that clicking a button will resolve it.
- Do not show provider secrets, full callback payloads, or customer card data.
- Empty: "No payments match these filters." / "No payments need review."

#### 4.14.8 Audit log (UI-25)

**Route:** `/admin/audit-logs`

**Purpose:** Immutable, searchable record of privileged changes.

**List**

- Filters: entity type, entity ID, actor ID, action, created-from, created-to; pagination.
- Table columns: time, actor ID, role, action, entity type, entity ID.
- Sort: newest first. No sort chooser beyond the API default.
- Row opens a detail drawer; no edit/delete actions anywhere.

**Detail drawer**

| Field | Content |
|---|---|
| Time | Full timestamp with timezone |
| Actor | Actor ID (or "System") and role |
| Action | Action code and human label |
| Entity | Type and ID with copy; link to the entity when a safe route exists |
| Changes | Before/after key–value diff, redacted by the server |
| Context | IP/request context only if returned and appropriate for admin display |

- Entity links use existing routes only: `USER` → user detail, `STATION` → station edit, `TRAIN` → train detail, `ROUTE` → route detail, `SCHEDULE` → trip detail, `BOOKING` → booking detail, `PAYMENT` → payments filtered by booking. Omit the link when the target record is unavailable.
- Never render unredacted secrets, password hashes, session tokens, service tokens, or full payment payloads. If the API returns a redacted value, show it as-is.
- Do not offer CSV/PDF export; no endpoint exists.
- Empty: "No audit entries match these filters."
- Explain in the page header: "Audit entries are append-only. They cannot be edited or deleted."

**Shared admin responsive behaviour**

- < 1024 px: sidebar drawer; stat tiles 2 × 2; queues stack; tables become cards.
- < 768 px: filters open in a sheet; table rows become stacked cards with the primary identifier and status first; detail drawers become full-screen sheets.
- Confirmation dialogs and reason fields are full-screen sheets on mobile.
- No horizontal scrolling for data tables.

**Shared admin states**

- Page skeleton: header, four stat tiles, five table rows.
- Queue counts refresh after a transition; do not decrement locally without refetching.
- After any mutation, refetch the affected record and the queue total.
- All destructive or access-changing actions require confirmation and show a success toast plus an audit confirmation.

---

### 4.15 Account and supporting pages (UI-26, UI-27)

#### 4.15.1 Account (UI-26)

**Route:** `/account`
**Access:** Any authenticated role
**Primary API:** `PATCH /users/me`

**Sections**

| # | Section | Content |
|---|---|---|
| 1 | Header | "Account", role badge, sign-in email |
| 2 | Profile form | Name, phone, company name (operators only) |
| 3 | Read-only identity | Email, role, account created date; company and operator status for operators only |
| 4 | Save | Primary save; inline success/error |
| 5 | Scope note | Email, password, and role changes are not available here |

**Fields**

| Field | Required | Rules |
|---|---|---|
| Name | Yes | 2–120 |
| Phone | No | Phone pattern; may be cleared |
| Company name | Operators only | 2–120; may be cleared |

- Email and role are read-only in the UI; the API rejects attempts to change them.
- Password change/reset is out of MVP scope; do not show a disabled password field. A short note explains that password reset is unavailable in this release.
- Success: inline "Profile updated" and a toast; keep the user on the page.
- Validation errors follow the shared form pattern.
- Pending/suspended operators may update their profile; this is the only write available to them.

#### 4.15.2 Error and guard states (UI-27)

| State | Layout | Content | Actions |
|---|---|---|---|
| 403 — role | Inside the current shell | "This area is for {role} accounts." Do not reveal whether a record exists. | Go to your home, Back |
| 403 — ownership | Inside the current shell | "You don't have access to this record." | My bookings / console home |
| 404 | Inside the current shell | "We couldn't find that page." | Search, Home, Back |
| 500 | Full page | "Something went wrong on our side." Request reference. | Try again, Home |
| 503 / maintenance | Full page or section | "The service is temporarily unavailable. Nothing was changed." | Retry, Home |
| Offline | Sticky banner + page content | "You're offline. Check your connection." | Retry |
| Session expired | Modal over the current page | "Your session expired. Sign in again to continue." | Sign in with return URL |
| Pending operator | Console banner | Approval explanation | View account, public site |
| Suspended operator | Console banner | Suspension explanation | View account, public site |
| Operator trying to book | Checkout guard | "Only passenger accounts can book tickets." | Back to search |
| Wrong role in auth | Redirect | Signed-in users do not see login/register forms | Role home |

- Error pages keep the global header or console shell so navigation remains available.
- 404 never says whether a resource exists but is invisible to the user.
- 500 exposes the request ID, never a stack trace.
- The offline banner is informational; mutations are disabled until connectivity returns. Do not auto-retry a payment.

---

## 5. Reusable Component Library

### 5.1 Component inventory

| Group | Components |
|---|---|
| Layout | PublicHeader, AccountMenu, PublicFooter, MobileTabBar, ConsoleShell, Sidebar, TopBar, Breadcrumbs, PageHeader, Container, Grid |
| Navigation | Tabs, SegmentedControl, Pagination, Stepper, Accordion, Breadcrumbs |
| Data display | DataTable, DataList, StatTile, StatusBadge, TripResultCard, ClassFareChip, FareSummary, PassengerManifest, TicketCard, Timeline, AuditDiff |
| Forms | FormField, Input, PhoneInput, PasswordField, Textarea, Select, StationCombobox, DateField, DateTimeField, StepperInput, Checkbox, RadioGroup, FormErrorSummary |
| Actions | Button, IconButton, Link, ButtonGroup, CopyButton |
| Feedback | Alert, Banner, Toast, InlineError, EmptyState, ErrorState, Skeleton, Spinner, ProgressSteps, OfflineBanner |
| Overlays | Modal, ConfirmDialog, Drawer, Sheet, Popover, Tooltip |
| Booking | CoachTabs, SeatGrid, SeatList, SeatButton, SeatLegend, SelectionSummary, HoldTimer, PaymentPanel, PNRField, QRPanel |
| Admin | OperatorStatusActions, RoleSelect, ReasonField, PaymentReviewFlag |

### 5.2 Buttons and links

- **Primary:** navy fill, white text; one per view or one per card.
- **Secondary:** white fill, border, navy text.
- **Ghost:** text only, for tertiary actions.
- **Danger:** red text/border for destructive actions; red fill only in the confirmation dialog.
- **Sizes:** small 36 px, medium 44 px, large 48 px. Mobile primary actions are at least 44 px tall and full width where they are the main action.
- **States:** hover, focus, active, disabled, loading. Loading keeps the button width and shows a spinner plus a label such as "Saving…"; the label does not change to a generic "Loading".
- **Disabled explanation:** if a button is disabled because of an approval or state rule, the reason is visible nearby, not only in a tooltip.
- **Links:** body links are underlined on hover/focus; navigation links are not styled as buttons unless they perform an action.

### 5.3 Forms and validation

- Label above the input, required marker, optional helper text, and error text below the field. Placeholder text never replaces a label.
- Validate on blur and on submit; do not show errors while the user is first typing. Revalidate a field after it has an error.
- On submit failure, show an error summary at the top of the form with links to each invalid field and move focus to the summary. For a single-field form, focus the field.
- Preserve all non-secret values after an error. Clear passwords after failed authentication.
- Required checkbox labels state the consequence, e.g. the immutable manifest acknowledgement.
- Character counters appear only where a limit is meaningful (reason, name) and never count down in a way that hides the limit.
- Phone input accepts spaces and dashes visually, strips them before submission, and shows the canonical format in the helper.
- Date/time fields show the timezone where confusion is possible; use native pickers on mobile.

### 5.4 Station combobox

- Async search over the public station list; minimum two characters; 250 ms debounce.
- Displays station name, code, and city; selected value shows "Dhaka (DHK)".
- Keyboard: arrow keys move, Enter selects, Esc closes, Backspace edits. Announce the result count and "no stations found".
- Shows a spinner in the field while loading and an inline retry on failure. Search is disabled if the station list cannot load.
- Used for origin, destination, route stops, and admin station selection. The selected station ID is never shown to the user.

### 5.5 Date and time fields

- Date only: `YYYY-MM-DD` input value, human-readable display; minimum today in Asia/Dhaka.
- Date-time: date picker plus 24-hour time; show the timezone label "Asia/Dhaka (GMT+6)" in console forms.
- Quick date choices are optional and never replace manual entry.
- Invalid dates show a specific message ("Choose today or a later date"), not a generic error.

### 5.6 Status badge

- Dot or icon + label, tinted background, dark accessible text; optional trailing detail (e.g. "Needs review").
- Never colour-only. Never show an internal enum value in the default UI.
- Badge size is consistent across tables and cards; long labels truncate only with a tooltip and accessible full text.

### 5.7 Data table and data list

- Desktop table: sticky header, clear column labels, row hover, row action menu or explicit action links, pagination footer, and a caption or heading.
- Mobile: the same data becomes a list of cards with labelled fields. Priority fields: identifier, status, date, amount, primary action.
- Loading: 5 skeleton rows matching the column layout.
- Empty: a single EmptyState row spanning the table, with a primary action when appropriate.
- Error: a single ErrorState row with retry; do not leave stale rows visible without a warning.
- Sorting: show the active sort and direction; only API-supported fields are offered.
- No horizontal scrolling for core tables. If a table must scroll, the first column stays visible and the scroll is keyboard-accessible.

### 5.8 Seat grid and seat list

- Grid: grouped by coach, 2 + aisle + 2; 44 px minimum seat target; seat number visible; state icon in the corner for held/booked.
- List fallback (< 768 px): one row per seat with seat number, class, fare, status, and a checkbox-style control (AD-6).
- States: available, selected, held, booked, focus, pressed, disabled.
- Maximum six selections; the counter and limit message are always available.
- Selected seats remain deselectable. A seventh selection is rejected with a message, not by silently ignoring the tap.
- Keyboard: arrows move, Home/End jump within a coach, Space toggles. The grid has a group label that includes the coach and class.
- Refresh preserves valid selections and announces removed seats.

### 5.9 Hold timer

- Source of truth: server `holdExpiresAt`; the UI never extends it.
- Displays "Seats held for mm:ss"; switches to "Seats release in mm:ss" under two minutes; then "Hold expired" only after a server refetch confirms expiry.
- Recalculates on tab focus; pauses visual updates when hidden but corrects on return.
- Announcements only at 5 minutes, 2 minutes, 1 minute, and expiry.
- Visual: neutral > 2 minutes, warning ≤ 2 minutes, danger at expiry. Always accompanied by text.
- The timer is repeated in the mobile sticky action bar during checkout.

### 5.10 Confirmation dialog

- Title names the object and action: "Publish Padma Express?" not "Are you sure?"
- Body states the consequence in one or two sentences, including irreversibility, access changes, or audit recording.
- Confirm button uses a specific verb: "Publish trip", "Deactivate train", "Reject operator". Cancel is the default focus.
- Destructive confirmation uses the danger button. The dialog remains open while the request is pending and shows an inline error if it fails.
- Esc closes unless a request is pending; focus returns to the trigger.
- No type-to-confirm in the MVP; consequences are explicit and the API enforces state.

### 5.11 Alerts, banners, and toasts

- **Inline alert:** form-level or section-level error/success; persists until resolved.
- **Banner:** page-level state such as pending approval, suspended access, offline, or a payment hold warning.
- **Toast:** transient confirmation for an action whose result is no longer visible; max three stacked, auto-dismiss after 5 seconds, never used for validation errors.
- Error alerts use `role="alert"`; success toasts use `role="status"`.
- Toasts do not contain the only copy of an error or the only route to recovery.

### 5.12 Skeleton and progress

- Skeletons mirror the final layout: card shapes, text bars, seat blocks, table rows.
- Show after 150 ms to avoid flashing; keep visible for at least 300 ms if shown.
- Use static neutral blocks under reduced motion; no shimmer.
- Page-level loads use skeletons; button-level actions use inline spinners.
- Progress steps (payment verification) use labelled steps with a current step, not an indeterminate spinner alone.

### 5.13 PNR, QR, and ticket

- PNR: uppercase monospace, letter-spaced, copy button with an accessible label; never editable.
- QR: at least 160 px on screen, quiet zone, no logo overlay, descriptive alt text, raw payload never displayed.
- Ticket card: document-like hierarchy with journey first, passenger/seat second, reference third.
- Print: hide actions and chrome; preserve borders in grayscale; one ticket per page.

---

## 6. Responsive Behaviour

### 6.1 Breakpoints

| Token | Width | Typical layout |
|---|---|---|
| `xs` | 320–479 px | Small phone; single column; stacked actions |
| `sm` | 480–767 px | Large phone; single column; 2-column trust/stat grids |
| `md` | 768–1023 px | Tablet; 2-column forms, card lists, console drawer |
| `lg` | 1024–1279 px | Desktop; sidebar, sticky summaries, tables |
| `xl` | ≥ 1280 px | Wide desktop; max-width content, extra whitespace |

Design at 320 px first for booking flows. No layout may require horizontal scrolling at 320 px.

### 6.2 Global adaptation

| Element | < 768 px | 768–1023 px | ≥ 1024 px |
|---|---|---|---|
| Public header | 56 px; menu sheet | 64 px; condensed nav | 64 px; full nav + account menu |
| Console sidebar | Drawer | Drawer | Persistent 248 px |
| Page gutter | 16 px | 24 px | 24 px |
| Page header actions | Full-width row | Inline | Top-right |
| Tables | Card list | Card list or compact table | Full table |
| Filters | Bottom sheet | Bottom sheet / inline | Left rail |
| Forms | Single column | 2 columns for related fields | 2 columns, max 720 px |
| Sticky summary | Bottom bar / top accordion | Bottom bar | Right column |
| Modals | Full-screen sheet | Centred dialog | Centred dialog |
| Toasts | Bottom, above tab bar | Bottom-right | Bottom-right |
| Type scale | Mobile sizes | Desktop sizes | Desktop sizes |
| Touch targets | ≥ 44 px | ≥ 44 px | ≥ 44 px |

### 6.3 Page matrix

| Page | Mobile | Tablet | Desktop |
|---|---|---|---|
| Home | Hero stack; 2 × 2 trust; stacked steps | Hero copy above search; 2 × 2 fields | Split hero; 4 trust items; 3 steps |
| Search results | Collapsed search; filter sheet; cards | 2 × 2 search; sheet; cards | Sticky search; filter rail; cards |
| Trip and seats | Seat list; bottom total bar | Seat list/grid; bottom bar | Grid + sticky summary |
| Passenger information | Summary accordion; cards; sticky CTA | Summary top; 2-column fields | 8 + 4 layout |
| Checkout | Summary, manifest, pay; sticky pay bar | Single column with pay card | Order left, pay right |
| Confirmation | Centred stack | Centred card | Centred card |
| Ticket | Stacked document; QR centred | Two-column document | Two-column document |
| Passenger dashboard | Cards; scrollable tabs | Cards | Cards + banner |
| Operator console | Drawer; cards; stacked builders | Drawer; cards; 2-column forms | Sidebar; tables; inline editors |
| Admin console | Drawer; cards; sheet filters | Drawer; cards | Sidebar; tables; drawers |

### 6.4 Layout rules

- Use CSS grid for page-level layout and flex for local alignment; no absolute positioning for content flow.
- Sticky elements: public header, search band on results (desktop), checkout action bar (mobile), console top bar. Never stack more than one sticky bar.
- Sticky bars include safe-area padding on iOS and do not cover focused inputs; scroll padding accounts for their height.
- Tables become cards below 768 px. Do not shrink font below 14 px to fit columns.
- Long words and IDs wrap with `overflow-wrap: anywhere` only for identifiers; names wrap normally.
- Modals/sheets trap focus and lock background scrolling; restoring scroll position is required.
- Print: ticket page only; hide navigation, actions, footer, and background fills; keep QR and reference legible in black and white.

### 6.5 Responsive content priorities

When space is constrained, remove in this order:

1. Decorative imagery and non-essential supporting copy.
2. Secondary metadata (train code, route name).
3. Secondary actions (move into an overflow menu).
4. Never remove: PNR, status, departure time, origin/destination, seat, fare, total, hold timer, primary action.

---

## 7. Loading, Empty, and Error States

### 7.1 State model

| State | Meaning | UI rule |
|---|---|---|
| Initial load | No data yet | Layout-matched skeleton; no full-page spinner. |
| Refreshing | Data exists but is being revalidated | Keep content visible; small progress indicator; disable conflicting actions. |
| Submitting | A mutation is in flight | Button pending label + disabled form; keep the page visible. |
| Polling | Waiting for payment confirmation | Labelled progress steps; stop at a terminal state or timeout; no duplicate payment. |
| Empty | Request succeeded with zero items | Explain why and offer the next useful action. |
| Error | Request failed | Explain what failed, whether anything changed, and how to recover. |
| Offline | Network unavailable | Banner; disable mutations; preserve form values. |

Rules:

- Never show a blank page. Every route has a loading, empty, and error treatment.
- Never show "0 results" before the first response arrives.
- Never show stale data as current after a failed refresh without a visible warning.
- Never show a success state based on a redirect query parameter.
- Distinguish "no bookings" from "no bookings for this filter" and "search returned no trips" from "search failed".
- Error copy says what happened, whether the action succeeded, and what to do next. It never blames the user.

### 7.2 Skeleton catalogue

| Screen | Skeleton |
|---|---|
| Search results | Search band stays; 3 result cards with time/route bars |
| Trip and seats | Trip header, 3 coach tabs, 32 seat blocks, summary card |
| Passenger information | Stepper, 2 passenger cards, summary card |
| Checkout | Hold banner, summary, payment panel |
| Confirmation | Result card with 3 progress rows |
| Ticket | Ticket-shaped card with QR placeholder |
| Passenger dashboard | Banner + 3 booking cards |
| Booking detail | Header, status panel, journey, 3 manifest rows |
| Operator overview | Header, 4 stat tiles, 5 rows |
| Operator lists | Header, filters, 5 table rows |
| Admin overview | 4 stat tiles, 3 queue cards |
| Admin lists | Header, filters, 5 table rows |

Skeleton rules: match final dimensions, use neutral blocks, no shimmer under reduced motion, hide from screen readers, and mark the region `aria-busy` until loaded.

### 7.3 Empty states

| Screen | Condition | Headline / body | Action |
|---|---|---|---|
| Search | No trips | "No trains found for this route and date." | Previous day, next day, change search |
| Search | Filters exclude all | "No trips match these filters." | Clear filters |
| Trip | No seats | "No seats are available on this trip." | See other dates |
| Passenger dashboard | No bookings | "No bookings yet." | Search trains |
| Passenger dashboard | Filter empty | "No {status} bookings." | Show all |
| Booking detail | No tickets yet | "Tickets aren't available yet." | Refresh / back |
| Operator trains | None | "No trains yet." | Create train (approved only) |
| Operator routes | None | "No routes yet." | Create route (approved only) |
| Operator trips | None | "No trips yet." | Create trip (approved only) |
| Operator bookings | None | "No bookings on your trips yet." | — |
| Admin operators | Queue empty | "No operator applications waiting." | View all operators |
| Admin payments | Review empty | "No payments need review." | View all payments |
| Admin audit | No matches | "No audit entries match these filters." | Clear filters |
| Any list | Filter empty | "No results match these filters." | Clear filters |

Empty states use one short sentence, one supporting sentence, and at most one primary action. No large illustrations that push the action below the fold.

### 7.4 Error mapping

| API condition | UI placement | Message | Recovery |
|---|---|---|---|
| `400 VALIDATION_FAILED` | Inline + summary | "Check the highlighted fields." | Fix fields; focus first error |
| `400 INVALID_DATE_RANGE` | Date field | "Choose today or a later date." | Adjust date |
| `401 UNAUTHENTICATED` | Redirect or modal | "Your session expired. Sign in again to continue." | Sign in; return to the same safe page |
| `403 FORBIDDEN` | Page/section | "You don't have access to this page." | Role home / back |
| `403 OPERATOR_NOT_APPROVED` | Banner/modal | "Your operator account is awaiting approval." | View account; retry after approval |
| `403 OPERATOR_SUSPENDED` | Banner/modal | "Operator access is suspended." | View account; contact administrator |
| `404 NOT_FOUND` | Page/section | "We couldn't find that record." | Search / back |
| `409 CONFLICT` | Contextual | "This action is no longer available. Refresh to see the latest state." | Refresh |
| `409 SEAT_TAKEN` | Dialog | "Some seats were just taken." | Review seats; refresh map |
| `409 IDEMPOTENCY_CONFLICT` | Dialog | "We couldn't safely repeat this request." | Check My bookings before retrying |
| `409 HOLD_EXPIRED` | State panel | "The 10-minute hold has ended." | Book again |
| `409 TRIP_PUBLISHED` | Inline/section | "This trip is published and can no longer be edited." | View trip; refresh |
| `409 TRIP_HAS_BOOKINGS` | Dialog | "This trip has confirmed bookings and can't be cancelled." | View bookings |
| `409 RESOURCE_IN_USE` | Inline/dialog | "This record is used by a trip and can't be changed." | View referencing trips |
| `409 INVALID_STATE_TRANSITION` | Inline/banner | "This action is no longer available." | Refresh the record |
| `413 PAYLOAD_TOO_LARGE` | Form-level | "The request is too large." | Shorten the text; retry |
| `415 UNSUPPORTED_MEDIA_TYPE` | Form-level | "The request format wasn't accepted." | Refresh and retry; usually a client bug |
| `429 RATE_LIMITED` | Inline/banner | "Too many attempts. Try again in {countdown}." | Wait; button disabled until `Retry-After` |
| `500 INTERNAL_ERROR` | Section/full page | "Something went wrong on our side." + request reference | Retry; Home |
| `502 PAYMENT_PROVIDER_ERROR` | Payment panel | "The payment provider is unavailable. Your seats are still held for {time}." | Retry payment |
| `503 SERVICE_UNAVAILABLE` | Section/full page | "The service is temporarily unavailable." | Retry; never fake data |
| Network/offline | Banner + section | "You're offline. Check your connection." | Retry when online |
| Better Auth invalid credentials | Login form | "Email or password is incorrect." | Retry; keep email |
| Better Auth `USER_ALREADY_EXISTS` | Registration | "An account with this email already exists." | Sign in |
| Better Auth rate limit | Login/registration | "Too many attempts. Try again in {countdown}." | Wait |

Global rules:

- For `401` during checkout, preserve the booking ID and return the user to the same booking; do not create a second booking.
- For `SEAT_TAKEN`, never auto-select replacement seats. Refetch availability, diff the selected seat IDs, show what was lost when the diff is available, and let the passenger choose.
- For `503` during search, do not show trips without live availability; this is a deliberate fail-closed behaviour (NFR-6).
- For `429`, always use the server's `Retry-After`; do not invent a wait time.
- For `500`, display the `requestId` in a copyable format and never display the stack trace.
- For payment ambiguity, never say "payment failed" unless the booking/payment state says so.

### 7.5 Payment and booking edge states

| Scenario | UI state |
|---|---|
| Payment succeeds, IPN delayed | Confirmation pending: "We're still confirming. Don't pay again." Refresh; stop polling after 30 s. |
| Payment succeeds after hold expiry | Booking stays `expired`; the payment is flagged `needsReview` for admins. The passenger sees the expired state, with no refund promise and no "under review" claim. |
| Payment fails | Booking `failed`; seats released; "Book again." |
| Payment cancelled | Booking may remain pending until expiry; "Try again while the hold is valid." If the verified state becomes `failed`, switch to the failed state and offer "Book again" instead. |
| Hold expires while on checkout | Refetch, then expired panel; Pay disabled; "Book again." |
| Seat taken between selection and booking | Refetch availability, diff the selected seat IDs, and list lost seats when possible; return to the refreshed trip and preserve remaining selection. |
| Second pending booking for same trip | Dialog with existing booking link; no duplicate. |
| Confirmed booking viewed again | Show confirmed summary and tickets; do not show payment form. |
| Ticket not issued for a confirmed booking | "Refresh tickets" with support note; do not imply payment failed. |

### 7.6 Authentication and session states

- Signed-out protected route: redirect to login with a validated `next` URL.
- The session cookie is httpOnly and is never read or written by client JavaScript; the UI resolves identity through `GET /api/auth/get-session` on the gateway and never stores a session token in browser storage.
- Signed-in wrong role: 403 page inside the current shell, with a link to the user's role home.
- Session expired mid-form: modal if the page can preserve state; otherwise redirect with a clear warning that unsaved passenger details will be lost.
- Rejected operator: login denied; no console access.
- Pending operator: console read-only.
- Suspended operator: console read-only.
- Deactivated user: sessions are revoked and the API rejects access with `401`. Sign-in is denied; show a generic "This account can't sign in" message and never reveal the administrative reason.
- After a role change, all sessions are revoked; the next request returns `401`. Ask the user to sign in again without exposing the role change in the error.

### 7.7 Offline and service availability

- Show a persistent offline banner below the header; do not replace the page.
- Disable mutations that require the network; keep readable cached content with a "last updated" warning.
- Forms preserve user input in memory; do not persist passenger PII to local storage.
- On reconnect, offer "Retry" rather than automatically resubmitting a booking or payment.
- Search unavailable (`503`): fail closed and explain that availability cannot be confirmed.
- Health/readiness pages are not part of the user UI; no "system status" link is required in the MVP.

### 7.8 Feedback rules

- Use inline success for forms and state changes; use a toast only when the affected content is no longer visible.
- Use inline errors for validation; never rely on a toast for an error that requires correction.
- Disable a submit button while its request is pending; prevent duplicate submissions at the UI layer.
- Do not optimistically change booking, payment, trip, or operator status.
- After a successful mutation, refetch the authoritative record before showing the new state.
- Announce important asynchronous changes (payment confirmed, hold expired) in a polite live region.

---

## 8. Content and Microcopy

### 8.1 Voice

- Calm, direct, and specific. Use plain English and short sentences.
- Address the user as "you"; use "we" only when explaining what the service does.
- Use sentence case for headings, labels, buttons, and statuses.
- Avoid hype, exclamation marks, slang, and blame. Never say "Invalid user" or "You failed".
- Say what happened, what it means, and what to do next.
- Do not promise email, SMS, instant confirmation, refunds, or live tracking.

### 8.2 Key copy

| Context | Copy |
|---|---|
| Hold | "Seats are held for 10 minutes while you pay." |
| Hold warning | "Seats release in 1:58." |
| Hold expired | "The 10-minute hold ended. The seats are available to other passengers now." |
| Payment redirect | "You'll continue to SSLCommerz to pay. Card details are never stored by this application." |
| Payment verification | "We're confirming your payment with SSLCommerz. You don't need to pay again." |
| Confirmed | "Booking confirmed. Your e-ticket is ready." |
| Confirmation pending | "We're still confirming your payment. This is taking longer than usual — refresh in a moment." |
| Expired after payment attempt | "The hold ended before the payment was confirmed. This booking is not confirmed." |
| Seat taken | "That seat was just taken. Choose another seat to continue." |
| No seats | "No seats are available on this trip. Try another date or train." |
| No trips | "No trains found for this route and date." |
| NID | "Optional. Used only on the passenger manifest." |
| Manifest immutable | "Names and mobile numbers can't be changed after booking." |
| No refunds | "Cancellation and refunds are not available in this release." |
| Operator pending | "Your operator account is awaiting approval. You can view the console, but changes are locked." |
| Operator rejected | "This operator account can't sign in. If you think this is a mistake, contact the railway administrator." |
| Admin role change | "Changing this role ends the user's sessions and changes access immediately." |
| Audit | "Audit entries are append-only. They cannot be edited or deleted." |
| Ticket | "Present this ticket when requested. Keep your PNR and ticket number ready." |
| Search unavailable | "Seat availability is temporarily unavailable, so we can't show trips without live seat counts." |
| 500 | "Something went wrong on our side. Nothing was confirmed. Try again or quote reference {requestId}." |

### 8.3 Validation messages

| Field | Message |
|---|---|
| Email | "Enter a valid email address." |
| Email exists | "An account with this email already exists." |
| Password | "Use 8–72 characters with at least one letter and one number." |
| Confirm password | "Passwords don't match." |
| Name | "Enter a name between 2 and 120 characters." |
| Phone | "Enter a mobile number with 10–15 digits." |
| NID | "Use 10–20 letters or numbers, or leave this blank." |
| Station | "Choose a station from the list." |
| Same stations | "Origin and destination must be different." |
| Date | "Choose today or a later date." |
| Seats | "Select at least one seat." |
| Seat limit | "You can select up to 6 seats per booking." |
| Coach total | "The total seats across coaches must be 65 or fewer." |
| Reason | "Keep the reason under 500 characters." |

### 8.4 Content rules for status and trust

- "Awaiting payment" is preferred over "pending payment". Admin tables use the same human labels; raw API values appear only in a technical details disclosure.
- "Payment received" is not the same as "Booking confirmed". Use them precisely.
- "Available" means the API says available now; do not say "guaranteed".
- "Held" is shown as "On hold" and never names another passenger.
- "Booked" is shown as "Booked"; never expose the booking owner.
- Low availability uses a real count; do not round 7 seats down to "only a few".
- The 10-minute hold is a service rule, not a marketing device; do not use a red flashing timer.

---

## 9. UI Decisions and Open Questions

These are UI-level decisions. Items marked **Proposed** do not change the approved API or business rules; they still need stakeholder confirmation before implementation.

| ID | Decision | Status | Impact |
|---|---|---|---|
| UD-1 | Add frontend routes `/checkout/passengers`, `/checkout/[bookingId]/result`, `/tickets/[ticketNumber]`, and `/account`; `docs/02` lists only a high-level route table. | Proposed | Frontend routing only; no API change. |
| UD-2 | Do not show a "Forgot password" link because password reset is out of MVP scope. | Following approved scope | Users cannot self-recover; copy says reset is unavailable. |
| UD-3 | Registration does not auto-sign-in; success screen sends the user to sign-in (API-4 unresolved). | Following current API contract | One extra step; email carried in ephemeral client state, not URL. |
| UD-4 | Passenger mobile tab bar on public/passenger pages; operator/admin use a sidebar drawer. | Proposed | Mobile navigation pattern. |
| UD-5 | Allow selecting seats across coaches, up to six total. | Following API | Summary groups by coach; confirm product preference for one coach only. |
| UD-6 | Search class filter is implemented through class chips on result cards, not a class dropdown. | Proposed | Handles operator-defined class names without a catalog endpoint. |
| UD-7 | Admin train/trip management reuses operator management components in an admin-scoped variant. | Proposed | Reduces duplicate UI; requires operator selector and audit labels. |
| UD-8 | Dashboard counts come from list `total` values; no charts or revenue metrics. | Following API | No analytics endpoint in the MVP. |
| UD-9 | "Download ticket" is labelled "Print / Save as PDF" because no PDF endpoint exists. | Following API | Browser print is the only export. |
| UD-10 | Payment verification polls for up to 30 seconds, then shows "confirmation pending". | Proposed | Avoids indefinite spinners; needs confirmation of operational timing. |
| UD-11 | Hide self-deactivation in the admin UI even though the API only blocks self-role change. | Proposed | Prevents admin lockout; requires product confirmation. |
| UD-12 | Ticket QR is visible to the owner, and to an admin only when the API returns `qrPayload`; hidden from operators. "Used" and "void" hide the QR. | Proposed | Follows the API's owner/operator distinction; admin access still needs confirmation. |
| UD-13 | Pending and suspended operators see a read-only console with a banner instead of a generic 403. | Proposed | Better comprehension; the bookings list is unavailable to them (API `403`), and writes remain blocked. |
| UD-14 | No email/SMS delivery promises, no "check your email" screen. | Following approved scope | Notifications are out of MVP. |
| UD-15 | No cancellation/refund actions, including in admin; payment review is read-only. | Following approved scope | Avoids implying unsupported operations. |
| UD-16 | No dark mode in the MVP. | Proposed | Light theme only; tokens are structured for a future theme. |
| UD-17 | Use a 24-hour clock and Asia/Dhaka everywhere; no locale switcher. | Proposed | Matches timetable clarity; confirm user preference. |
| UD-18 | English-only interface in the MVP; Unicode and Bangla names are supported as data. | Following approved scope | Localisation and RTL are out of MVP scope. |

### 9.1 Open questions for confirmation

1. **New routes** — confirm `/checkout/passengers`, `/checkout/[bookingId]/result`, `/tickets/[ticketNumber]`, and `/account` (UD-1).
2. **Registration hand-off** — confirm the no-auto-login screen that sends the user to sign in; the backend decision is API-4.
3. **Seat selection scope** — confirm that one booking may span coaches, up to six seats total (UD-5).
4. **Class filter** — confirm class chips on result cards instead of a class dropdown (UD-6).
5. **Payment verification** — confirm the 30-second polling window and the "confirmation pending" copy (UD-10).
6. **Admin catalog UI** — confirm reuse of the operator train/trip screens with an operator selector and audit labels (UD-7).
7. **Admin safeguards** — confirm hiding self-deactivation and limiting QR visibility to what the ticket API actually returns (UD-11, UD-12).
8. **Presentation defaults** — confirm light theme only, 24-hour time, and Asia/Dhaka with no locale switcher (UD-16, UD-17).

---

## 10. Traceability

### 10.1 Requirements to UI

| Requirement | UI coverage |
|---|---|
| FR-AUTH-1…9 | Login, passenger registration, operator registration, account, session-expired guard, operator status banners, role guards |
| FR-CAT-1…8 | Admin stations, operator trains/routes/trips, publish/cancel states, ownership guards |
| FR-SRCH-1…4 | Home search, results, filters, invalid-parameter states, fail-closed search error |
| FR-BOOK-1…11 | Trip seat selection, passenger information, checkout, confirmation, booking detail, seat-taken/hold/expiry states |
| FR-PAY-1…11 | Checkout, payment redirect, confirmation verification, retry, provider error, admin late-payment review |
| FR-ADM-1…5 | Admin users, operators, stations, catalog oversight, bookings, payments, audit log, confirmations |
| NFR-2/3 | Shared form validation, error summaries, no client price editing |
| NFR-6 | Fail-closed search; skeletons; bounded payment polling |
| NFR-8/9 | Secure checkout copy, no secrets, request IDs, sanitised errors |
| NFR-13 | UI states mapped to the OpenAPI error codes |
| AC-2/15 | Seat-taken recovery and coach-scoped seat labels |
| AC-3 | Hold countdown and expired state |
| AC-4/5/6 | Confirmation states, no trust in redirect parameters |
| AC-7/8 | Payment retry and hold-expired recovery |
| AC-9/10/11 | 403 page and role/ownership guards |
| AC-16 | Audit confirmation after admin actions |
| AC-19/20 | Session-expired and deactivated-user states |

### 10.2 API surface to pages

| API group | Pages |
|---|---|
| `/api/auth/*`, `/api/v1/auth/register-operator` | Login, passenger registration, operator registration, session guards |
| `/users/me` | Account |
| `/stations` | Home search, results search, route builder, admin stations |
| `/trains`, `/routes`, `/trips` | Operator trains/routes/trips, admin catalog oversight, public results/trip |
| `/trips/{id}/seats` | Trip detail and seat selection |
| `/bookings`, `/bookings/{id}` | Passenger information, checkout, confirmation, dashboard, booking detail |
| `/bookings/{id}/passengers`, `/tickets` | Booking detail, operator booking detail, ticket details |
| `/bookings/{id}/payments`, `/payments/*` | Checkout, confirmation, admin payments |
| `/operator/bookings` | Operator bookings |
| `/admin/*` | Admin overview, users, operators, bookings, payments, audit |
| `/health`, `/ready` | Not user-facing in the MVP; no UI surface |

### 10.3 Acceptance criteria to UI states

| Criterion | Visible evidence |
|---|---|
| AC-2 | `SEAT_TAKEN` dialog lists lost seats; no oversell copy |
| AC-3 | Countdown, refresh on focus, expired panel after server confirmation |
| AC-7 | "Try payment again" only while the booking remains `pending_payment` within its hold; no second booking is created |
| AC-8 | Expired state disables payment and offers a new booking |
| AC-9/10/11 | Generic 403 screens; no existence hints |
| AC-13 | Error summary and field-level validation |
| AC-14 | Server-computed total; no editable fare |
| AC-16 | "Recorded in the audit log" after admin mutations |
| AC-17 | Error codes mapped to UI states; no undocumented actions |
| AC-19/20 | Session-expired and deactivated-user experiences |

---

## 11. Design QA and Handoff

### 11.1 Definition of done for each screen

- [ ] Route, access rule, and API mapping are implemented as specified.
- [ ] All sections and responsive breakpoints are covered.
- [ ] Loading, empty, error, offline, and session-expired states exist.
- [ ] Primary action is unambiguous; destructive actions are confirmed.
- [ ] Copy follows §8 and does not promise unsupported features.
- [ ] Keyboard-only completion works; focus order and focus return are correct.
- [ ] Contrast, 200% zoom, and 320 px reflow pass.
- [ ] Status is conveyed by icon + text, not colour alone.
- [ ] No PII in URLs, analytics, logs, or client storage.
- [ ] Skeletons match final layout; no layout shift.
- [ ] Print styles verified for the ticket.
- [ ] Design review and engineering review completed.

### 11.2 Page review checklist

| Area | Check |
|---|---|
| Hierarchy | One H1; one primary action; secondary actions quiet |
| Trust | Fares, hold, and payment state are explicit; no fake urgency |
| Data | Times, dates, currency, PNR, and ticket number formatted consistently |
| Forms | Labels, required markers, helper text, error summary, preserved values |
| Tables | Mobile card fallback; no horizontal scroll; sortable only where supported |
| Consoles | Ownership/approval banners; read-only states; audit confirmations |
| Accessibility | Skip link, landmarks, keyboard, live regions, reduced motion |
| Performance | No full-page spinners; skeletons; image budget; no unnecessary client data |
| Security | No secrets, card data, QR payload, or PII leakage |
| Content | No email/SMS promise, no refund promise, no cancellation action |

### 11.3 Handoff artifacts

- This specification, the approved `docs/01`–`docs/05`, and `docs/openapi.yaml`.
- Design tokens from §2 implemented as the single source for colour, type, spacing, radius, and elevation.
- Component states from §5 and error mapping from §7.4.
- Page-level copy from §8, reviewed for accuracy before launch.
- A responsive reference at 320, 768, 1024, and 1440 px for each page.
- A state matrix for each page: loading, empty, error, success, permission-denied, offline.
- No production credentials, real passenger data, or provider secrets in design files.

---

*End of UI specification.*



