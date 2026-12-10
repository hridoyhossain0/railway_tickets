# Hero Section — Design Prompt

> Derived from `docs/07-ui-specification.md` §2 (Visual Language) and §4.1 (Public homepage, UI-01). This is design guidance only — it does not change any specification rule.

## Prompt

Design the hero for the public homepage (`/`) of a railway ticket booking service with a **"calm civic railway"** character: a well-run public service, not a travel marketplace. Light theme only. The hero must explain the service in one screen and hand the user straight into a three-field search.

**Composition (≥ 1024 px)**
- Full-width `rail-900` (`#0B2C4D`) hero band on a 12-column, 1200 px max container with 24 px gutters.
- Left 5 columns: the page's only H1, one sentence of supporting copy, and generous vertical breathing room (`space-9`, 96 px, desktop only).
- Right 7 columns: a white `surface` search card that deliberately overlaps the hero's lower edge by **24 px**, so it reads as the transition into the page body.
- Use flat surfaces, fine borders and strong type — no gradients, glassmorphism, animated backgrounds or decorative shadows.
- Keep the hero no taller than the viewport on a laptop; the trust strip below must visibly hint that content continues.

**Copy (use exactly)**
- H1: **"Book your train journey with confidence."** Display 40/48 px, weight 700 (32/40 px on mobile), white (`inverse`) on navy, sentence case.
- Supporting copy: "Compare schedules, choose a specific seat, and pay securely. Search is free — sign in only when you're ready to book." Body large 18/28 px, weight 400, restrained white/near-white, max 70 characters per line.
- Below the search fields: "Fares are set by the operator. Availability is checked when results load." Small, secondary text — not a warning banner.

**Search card**
- White card, 12 px radius, `border` (`#D7E0E8`), level-1 elevation only (`0 1px 2px rgba(11,44,77,0.06)`), comfortable `space-5` (24 px) padding.
- A labelled form with a visible legend/heading (for example, "Search trains").
- **From** and **To**: station comboboxes displaying the `City (CODE)` form, e.g. "Dhaka (DHK)", with a swap button between them labelled **"Swap origin and destination"**.
- **Date**: date picker with a minimum of today in Asia/Dhaka; Today and Tomorrow quick choices are allowed, but the field stays editable.
- **Search trains**: primary button, `rail-900` fill with white text, 160 px fixed width on desktop, full width on mobile, at least 44 px tall.
- Order the fields so the reading and keyboard order is From → swap → To → Date → Search. Visually group From/To as one journey pair, separate from Date.

**Behaviour**
- Validate before navigating: origin and destination are required, must differ, and the date must be valid and not in the past. Show errors inline beneath the field; focus the first invalid field.
- On submit, navigate to `/search?origin=DHK&destination=CTG&date=2026-12-10`. The homepage never calls the search API itself.
- Station suggestions load through `GET /stations` with a small inline spinner inside the combobox; no full-page skeleton. If stations fail, show "Station list is unavailable. Try again." with Retry, disable search, and keep the rest of the page usable.

**Responsive**
- **< 640 px:** copy, then the search card stacked; all fields full width; the swap control becomes a circular button between the stacked fields; hero copy stays above the card.
- **640–1023 px:** hero copy above the card; fields in a 2 × 2 arrangement with Search spanning the row.
- **≥ 1024 px:** the 5/7 split with the 24 px card overlap.
- Never require horizontal scrolling at 320 px; remain usable at 200% zoom.

**Accessibility**
- Exactly one H1 on the page; the hero sits inside the `main` landmark and follows the sticky 64/56 px header.
- Comboboxes follow the ARIA combobox pattern with keyboard selection, announced result counts, and a clear "no results" message.
- The swap button exposes its text label to screen readers; the icon alone is never the label.
- Focus on navy uses a 2 px `signal-500` ring with a 2 px navy offset; on white use 2 px `action-600` with a white offset. Every interactive target is at least 44 × 44 px with 8 px spacing.
- Honour `prefers-reduced-motion`: a 250 ms ease-out entrance is acceptable, but remove transforms and shimmer; no parallax or looping animation.
- If one editorial image is used, keep it optional and subordinate to the search; decorative images get empty alt text, meaningful ones a concise description. Do not let it push the hero past the laptop viewport.

**Colour discipline**
- Hero surface: `rail-900`; deeper edge/accent if needed: `rail-950`/`rail-800`.
- Body page: `paper` (`#F6F8FA`); card: `surface` white; text: `ink`/`ink-2`; borders: `border`/`border-strong`.
- Amber (`signal-500`) is for attention and low availability only — never decorative hero colour, never small amber text on white.
- Never state or imply "instant confirmation", "real-time" or "email delivery".

**Deliverable:** a responsive hero + search composition that feels calm, civic and data-first; the white search card is the focal point, the navy band gives brand confidence, and the trust strip below is the first hint of the page continuing.
