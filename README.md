# Railway Ticket Booking System

A microservices-based railway ticket booking system.

## Overview

This system enables passengers to search for trains, book tickets, and manage their journeys. The system is built as independent microservices deployed separately.

## Services

| Service | Description |
|---|---|
| `gateway` | API gateway for routing, CORS, rate limits, and session resolution |
| `auth-service` | Authentication, user management, and operator approval |
| `catalog-service` | Stations, trains, and routes management |
| `trip-service` | Schedules, search, and publish/cancel orchestration |
| `booking-service` | Bookings, seats, passengers, tickets, and payments |
| `audit-service` | Append-only audit log |

## Technology Stack

- **Frontend:** Next.js + TypeScript (Vercel)
- **Backend:** Express.js + TypeScript (microservices)
- **Auth:** Better Auth with Prisma adapter
- **Database:** MongoDB Atlas via Prisma ORM
- **Validation:** Zod
- **Roles:** Passenger, Operator, Admin

## Getting Started

Please refer to the `docs/` directory for detailed project documentation, architecture, and API specifications.
