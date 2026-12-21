> **FTN Novi Sad (PSI / E3) — Predmet:** **WEB** — *Web programiranje*

# StayBook

StayBook is a full-stack accommodation reservation platform with dedicated workflows for guests, hosts, and administrators. It combines a typed React interface with an ASP.NET Core Minimal API, role-based JWT authorization, and relational persistence through Entity Framework Core and SQLite.

![StayBook accommodation catalogue](screenshots/home-desktop.png)

## Features

- Search, filter, and sort available accommodation listings, then inspect property details and approved reviews.
- Register or sign in with JWT-based authentication and role-specific navigation.
- Create and cancel reservations with capacity, date, and approved-booking overlap checks.
- Create, edit, and remove reviews for completed stays; edited reviews return to the moderation queue.
- Manage accommodation inventory through a host workspace with ownership checks and soft deletion.
- Administer users, reservation statuses, listings, review moderation, and operational dashboard metrics.
- Bootstrap a local SQLite database with representative demo data on first launch.

## Tech Stack

**Backend:** C#, .NET 10, ASP.NET Core Minimal APIs, Entity Framework Core, SQLite, JWT Bearer authentication, OpenAPI

**Frontend:** React 19, TypeScript, Vite, TanStack Query, React Router, React Hook Form, Zod, Lucide React, CSS

## Project Structure

```text
staybook-fullstack/
|-- src/
|   |-- StayBook.Api/       # REST API, domain models, persistence, security, and seed data
|   `-- staybook-web/       # React single-page application
|-- screenshots/            # Portfolio screenshots
`-- StayBook.Modern.slnx    # .NET solution
```

The browser application calls the API through a small typed client. TanStack Query manages server state, while the API applies authentication and role policies before using EF Core to access SQLite. Public catalogue endpoints are separate from authenticated guest, host, and admin route groups.

## Getting Started

### Prerequisites

- .NET SDK 10.0
- Node.js 20.19+ or 22.12+
- npm

### 1. Start the API

The JWT signing key is intentionally excluded from source control. Set a local value with at least 32 characters before starting the backend:

```powershell
cd src/StayBook.Api
$env:Jwt__Secret = "replace-with-a-random-local-secret-at-least-32-characters"
dotnet restore
dotnet run
```

The API runs at `http://localhost:5048`. In Development, its OpenAPI document is available at `http://localhost:5048/openapi/v1.json`.

On first launch, the application creates and seeds `App_Data/staybook.db`. This runtime database is ignored by Git.

### 2. Start the frontend

In another terminal:

```powershell
cd src/staybook-web
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/openapi` requests to the local backend. For a separately hosted API, copy `.env.example` to `.env` and update `VITE_API_BASE_URL`.

## Demo Accounts

These credentials belong only to the automatically generated local demo dataset.

| Role | Username | Password |
| --- | --- | --- |
| Administrator | `admin` | `admin123` |
| Guest | `gost` | `gost123` |
| Guest | `jovana` | `gost123` |
| Host | `domacin` | `domacin123` |
| Host | `milica` | `domacin123` |

## Verification

```powershell
dotnet build StayBook.Modern.slnx

cd src/staybook-web
npm run lint
npm run build
```

## What This Project Demonstrates

- Full-stack integration between a React SPA and an ASP.NET Core REST API
- Authentication, role-based authorization, and password hashing
- Relational domain modelling and EF Core data access
- Business-rule validation for reservations and review moderation
- Responsive UI development and asynchronous server-state management
