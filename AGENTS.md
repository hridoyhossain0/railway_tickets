# AGENTS.md

## Project

- **Project:** Railway Ticket Booking System
- **Frontend:** Next.js + TypeScript (Vercel)
- **Backend:** Express.js + TypeScript, **microservices** (not a monolith)
- **Auth:** Better Auth (email/password, database sessions) with the Prisma adapter
- **Database:** MongoDB Atlas via Prisma ORM (strict TypeScript), one logical database per service
- **No additional ORM or ODM.**
- **API:** REST through a single API gateway; versioned internal REST between services
- **Validation:** Zod
- **Roles:** Passenger, Operator, Admin

## Services (deploy independently)

| Service | Owns | Database |
|---|---|---|
| `gateway` | Routing, CORS, rate limits, session resolution, identity headers | none |
| `auth-service` | Better Auth `user`, `session`, `account`, `verification`; roles, operator approval, profile | `railway_auth` |
| `catalog-service` | Stations, trains, routes | `railway_catalog` |
| `trip-service` | Schedules (trips), search, publish/cancel orchestration | `railway_trip` |
| `booking-service` | Bookings, seats, passengers, tickets, payments, payment events, trip inventory, jobs | `railway_booking` |
| `audit-service` | Append-only audit log | `railway_audit` |

## Working Rules

- Read project documentation (`docs/PROJECT-CONTEXT.md`, then `docs/01`–`docs/05`) before starting tasks.
- Use strict TypeScript throughout the codebase.
- Keep business logic separate from controllers.
- Validate all backend inputs.
- Enforce authorization on the backend (the gateway authenticates; the owning service authorizes).
- **Never share a database between services.** Reference other services by ID only; there are no cross-database Prisma relations.
- **Never span a transaction across services.** Every multi-document transaction stays inside one service database.
- Use atomic database operations for booking-related workflows (hold, confirm, expire) inside `booking-service`.
- Talk to other services over versioned internal REST with a signed service token; no message broker in the MVP.
- Write tests for critical logic, including contract tests between the gateway and each service.
- Avoid unnecessary dependencies and features.
- Never change approved decisions without permission.
