# Railway Ticket Booking System — Design Prompts (MVP)

> Sourced from `docs/07-ui-specification.md`. These prompts distil the UI/UX design intent for quick reference, design handoff, and implementation guidance. **Do not alter the specification rules**; use these prompts as derived guidance only.

---

## 1. Visual Brand & Colour System
**Prompt:** "Calm civic railway aesthetic — deep navy surfaces (rail-900/rail-800) against paper-white (F6F8FA), with amber (signal-500) as the sole accent for attention/low-availability and navy (ink) for primary text. Status badges always pair colour + icon + label. Never use amber text on white for small text — use warning-800 on signal-50. Selected seats and active navigation use navy fill with white text, NOT amber."

---

## 2. Typography & Spacing
**Prompt:** "Inter typeface, tabular numerals for times/fares/PNRs/seat numbers. Text max 70 chars per line, forms/prose max 720 px wide. Spacing scale: space-1 (4px) through space-9 (96px). Container max 1200 px (24px desktop gutters, 16px mobile). Grid: 12 columns, 24px gutter desktop, 16px mobile. Radius: 8px inputs/buttons, 12px cards, 16px modals, pill for badges."

---

## 3. Page Header & Navigation
**Prompt:** "Sticky header 64px desktop/56px mobile. Left: wordmark 'Railway' with track icon linking to /. Centre/right: 'Search trains' and 'My bookings' (signed-in only). Active item: 2px navy underline + ink text. Hover: action-600 text shift only. Mobile: full-height sheet with Search, My bookings, Sign in/Create account, Register operator, role console, Sign out. Account menu: name, email, role badge; passengers see My bookings/Account/Sign out; operators see Operator console/My bookings/Account/View public/Sign out; admins see Admin console/My bookings/Account/View public/Sign out."

---

## 4. Search & Results Flow
**Prompt:** "Public homepage hero: H1 'Book your train journey with confidence', supporting copy, navy hero band (left 5 cols) + white search card (right 7 cols, overlaps edge by 24px). Search fields: From/To station comboboxes showing 'Dhaka (DHK)', swap button between them, Date picker (min today Asia/Dhaka). Validation: origin/destination required & different, date valid not past. Results: one card per trip, ordered by sort. Class chips clickable to filter. Availability: '18 seats left' or 'Only 3 left' when ≤5. Never show false availability. Pagination: 20 per page, URL-reflected page param."

---

## 5. Seat Selection & Hold
**Prompt:** "Coach tabs horizontally scrollable on mobile with scroll affordance; seat grid 4 per row (2+aisle+2) desktop, minimum 44×44px seat buttons. Seat states: Available (white+strong border+ink), Selected (navy fill+white text+check icon), Held (warning tint+lock+disabled+'On hold'), Booked (neutral fill+muted+disabled+'Booked'). Max 6 seats per booking. Counter: '2 of 6 seats selected'. Hold: 10 minutes from booking creation, shown as countdown announced at 5m/2m/1m/expiry. Availability refreshed on load, manual refresh, and tab focus return — no live socket."

---

## 6. Passenger Information & Booking
**Prompt:** "Passenger form: one fieldset per seat with legend naming the seat. Fields: full name (required), mobile (required, +880/017 pattern), NID (optional, 10-20 alphanumeric). Max 6 passengers matching seat count. Confirmation checkbox: 'I've checked the names and mobile numbers. The passenger manifest can't be changed after booking.' (required). Continue to payment shows hold timer. On submit: validate, error summary if invalid, navigate to /checkout/[bookingId]. Hold starts now. Signed-out users redirected to login with return URL preserving trip/seats."

---

## 7. Payment & Confirmation
**Prompt:** "Secure checkout page: minimal header (wordmark + 'Secure checkout' + 'Back to my bookings'). Stepper: Seats → Passengers → Payment. Hold countdown: 'Seats held for 09:42' → 'Seats release in 1:58' → 'Hold expired'. Announced at 5m/2m/1m/expiry only. Payment panel: amount due, SSLCommerz explanation, 'Pay ৳{total} securely' button. On success: navigate to /checkout/[bookingId]/result? Outcome derived from API, NOT query param. Confirmation page: progress (Returned from SSLCommerz → Verifying → Issuing tickets), then PNR, ticket numbers, journey, passengers, total, View ticket/Book another. Polling every 2s max 30s for pending_payment → confirmed. On failure: 'Payment wasn't completed. Your seats were released.' Book again allowed only after API confirms seats released."

---

## 8. Tickets & Dashboard
**Prompt:** "E-ticket: centred document card max 760px, ticket number monospace uppercase, journey details, passenger+seat, PNR copyable markdown morph markup, QR code (160×160px min, 200px preferred) with alt 'QR code for ticket TKT-8F3K2M9Q'. Print: A4/Landscape, hide header/footer/actions, QR ≥35mm square. Dashboard: My bookings page with attention banner for most urgent pending_payment or nearest confirmed trip. Status tabs: All/Awaiting payment/Confirmed/Expired/Failed. Booking cards: PNR monospace + status badge, journey meta, action (state-dependent). No cancel/refund in MVP."

---

## 9. Operator & Admin Consoles
**Prompt:** "Operator console: deep navy sidebar 248px full height + paper content area. Sidebar groups: Overview, Operations (Trips; Bookings disabled if pending/suspended), Resources (Trains, Routes), Account. Status banners: pending (amber 'awaiting approval, writes locked'), approved (no banner, subtle 'Approved' badge), suspended (red 'access suspended, read-only only'). Write actions disabled with explanation, never optimistic. Admin console: similar navy sidebar, groups: Overview, People (Users, Operators), Catalog (Stations, Routes, Trains, Trips), Commerce (Bookings, Payments), Governance (Audit log). Admin cannot change own role; UI hides that action."

---

## 10. Accessibility & State Systems
**Prompt:** "WCAG 2.1 AA throughout: visible 2px focus ring (action-600 on light, signal-500 on navy with white offset), 44×44px interactive targets with 8px spacing, keyboard-complete flows, visible focus at 200% zoom, reduced-motion support (no parallax, no shimmer, transforms removed). Status badges: always icon + label + colour never colour-alone. Forms: visible label above each input, required marker, helper text, inline error associated with field, error summary at top with field links. Hold countdown: announced at 5m/2m/1m/expiry only, not every second. Colour contrast: verify every text/background pair against WCAG AA (4.5:1 normal, 3:1 large/UI boundaries)."

---

## 11. Responsive Breakpoints
**Prompt:** "< 640px: stacked hero/search, full-width fields, 2×2 trust strip, steps stacked, FAQ full width. 640–1023px: hero above search card, 2×2 search fields, search spans row. ≥ 1024px: two-column hero, trust strip one row of four, steps three columns. Mobile tab bar < 768px on /, /search, /bookings, /account; hidden on /checkout/* to protect focus. Operator sidebar drawer < 1024px (280px wide), collapsed on smaller. Console forms < 768px: single column; ≥ 768px: company/phone group two columns."

---

## 12. URL & State Rules
**Prompt:** "Search state (origin, destination, date, travelClass, minAvailableSeats, sort, page) lives in URL — shareable and back/forward-safe. Station codes in URL, inputs show 'Name (CODE)'. Selected seat IDs may carry in URL but no PII. Return URLs: next accepts same-origin relative paths max 512 chars, external rejected. Pagination: page in URL, changing page scrolls to top of list. Filters/sort reflected in URL, 'Clear all' returns to unfiltered list preserving core search params. Modals: not deep-linkable, closing returns focus to trigger. Error references: show API requestId in 500/503, never stack traces. Analytics: never send PII, NID, phone, email, PNR-to-email pairs, QR payloads, full booking payloads."

---