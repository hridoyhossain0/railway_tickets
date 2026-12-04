# Project Context

## Overview

Railway Ticket Booking System is a web application for searching trains, booking tickets, and managing railway operations.

## Technology Decisions

- **Frontend:** Next.js + TypeScript (Vercel)
- **Backend:** Express.js + TypeScript, deployed as microservices behind one API gateway
- **Auth:** Better Auth (email/password, database sessions) with the Prisma adapter
- **Database:** MongoDB Atlas with Prisma ORM (strict TypeScript), one logical database per service
- **Data access:** Prisma Client only; no additional ORM or ODM
- **API style:** REST; versioned internal REST between services
- **Validation:** Zod on backend inputs
- **Architecture:** Microservices: gateway, auth, catalog, trip, booking, and audit services

## Services

- `gateway`: routing, CORS, rate limits, session resolution, signed identity headers.
- `auth-service`: Better Auth users/sessions, roles, operator approval, profile.
- `catalog-service`: stations, trains, routes.
- `trip-service`: schedules (trips), search, publish/cancel orchestration.
- `booking-service`: bookings, seats, passengers, tickets, payments, inventory, workers.
- `audit-service`: append-only audit log.

## Roles

- **Passenger:** Searches trains, books tickets, and manages own bookings.
- **Operator:** Handles operational tasks such as schedules, seat availability, and booking support.
- **Admin:** Manages system configuration, users, roles, and oversight.

## Core Constraints

- Use strict TypeScript.
- Separate business logic from controllers.
- Enforce authorization on the backend for all protected actions.
- Never share a database between services; reference other services by ID only.
- Never span a transaction across services; keep booking workflows atomic inside `booking-service`.
- Test critical business logic, including gateway-to-service contracts.
- Keep dependencies and features minimal; do not change approved decisions without permission.
