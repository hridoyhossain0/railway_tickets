# AGENTS.md

## Project

- **Project:** Railway Ticket Booking System.

## Architecture

- Separate frontend and backend.
- Frontend: Next.js, TypeScript, Tailwind CSS.
- Backend: Node.js, Express.js, TypeScript.
- Database: MongoDB Atlas.
- Database access: Official MongoDB Node.js Driver.
- Authentication: Better Auth.
- Validation: Zod.
- API: REST + OpenAPI.
- Testing: Vitest, Supertest, Playwright.

## Roles

- Passenger, Operator, Admin.

## Approved Business Decisions

- Full-journey bookings only.
- Automatic seat assignment.
- Operators have view-only permissions.
- Immediate booking confirmation.
- Fixed fares.
- Individual passenger information.
- No payment processing in MVP.
- No cancellations, refunds, waitlists or manual seat selection.
- Prevent duplicate seat allocation during concurrent bookings.

## Rules

- Never use a monolithic architecture.
- Keep backend business logic and database access in apps/api.
- Frontend communicates through REST APIs.
- No Prisma, Mongoose or other ORM/ODM.
- Do not invent requirements.
- Do not start implementation before planning approval.

## Token-Efficiency Rules

- Read only relevant files.
- Make focused changes.
- Avoid repeated explanations.
- Do not implement future stages.
- Report changed files and verification results.

## Confirmed/Unconfirmed Decisions

- Mark unconfirmed decisions as TBD.
- Do not invent missing project details.

## No Application Code

- This file documents architecture and decisions only.