# EventPilot

**Smart College Event Management & Operations Platform**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-0B1F3A?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-0F766E?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1E416E?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-0F766E?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-7A1C33?style=flat-square)](docs/openapi.yaml)

EventPilot is a full-stack event operations platform designed for modern college campuses. It centralizes the complete lifecycle of campus events — from publishing and limited-seat registrations to automated waitlist promotion, encrypted QR check-ins, volunteer shift coordination, multi-judge scoring, leaderboards, digital certificates, live analytics, and notifications.

---

## Core Features

| Module | Capabilities |
|---|---|
| **Authentication & RBAC** | Five dedicated role portals (`admin`, `organizer`, `student`, `judge`, `volunteer`) backed by `HttpOnly` JWT cookies, rotating hashed refresh tokens with reuse detection, double-submit CSRF protection, `bcryptjs` hashing, and instant account suspension |
| **Event Management** | Full lifecycle state machine (`draft → published → registration_open → full → completed / cancelled`), GridFS poster uploads (PNG/JPEG/WebP up to 2 MB, magic-byte verified), individual & team formats, and configurable capacity rules |
| **Registration & Teams** | Atomic capacity claims using MongoDB replica-set transactions, partial unique indexes to prevent duplicate entries, invite-code team formation, and locked rosters on submission |
| **Smart Waitlist Engine** | Automated seat holds (`heldSeats`) with expiring offer deadlines, lazy expiry checks + 60 s background sweep, non-splitting team capacity (`skip_to_fit` / `strict_fifo`), and audited organizer overrides |
| **QR Passes & Attendance** | Opaque 256-bit `ep1.<token>` QR passes containing zero personal data, SHA-256 lookup hash + AES-256-GCM owner encryption, live camera scanner (`html5-qrcode`), manual search/token fallback, duplicate-scan prevention, and audited corrections |
| **Volunteer Operations** | Shift and desk station allocation with `canScanQR` permission gating and task status tracking (`assigned → in_progress → completed`) |
| **Judging & Leaderboards** | Configurable evaluation criteria, server-computed totals, submission locking with audited reopen history, multi-judge averages, explicit tie detection, organizer-defined tie-breakers, and printable verifiable certificates |
| **Analytics & Exports** | Live Chart.js dashboards powered by MongoDB aggregation pipelines, plus formula-safe RFC-4180 CSV exports for participants, attendance, and results |
| **Notifications** | In-app Notification Centre with unread counters, read states, deep links, and optional env-gated SMTP email dispatch |

---

## Architecture & Repository Layout

```text
Event-Pilot/
├── client/                 # React 18 + Vite + TypeScript + Tailwind CSS (Vercel)
│   ├── src/components/     # UI primitives, Chart.js wrappers, layouts, route guards
│   ├── src/context/        # Authentication & session context
│   ├── src/lib/            # Axios client (CSRF + single-flight refresh) & formatters
│   ├── src/pages/          # Public, Student, Organizer, Volunteer, Judge & Admin portals
│   ├── src/types/          # Shared frontend TypeScript DTOs
│   ├── src/__tests__/      # Vitest + React Testing Library suite
│   └── vercel.json         # SPA rewrite rules
├── server/                 # Node.js + Express 4 + TypeScript + Mongoose 8 (Render)
│   ├── src/config/         # Env validation, MongoDB/GridFS setup, redacted Pino logger
│   ├── src/controllers/    # Thin REST controllers
│   ├── src/jobs/           # Waitlist offer expiry sweep job
│   ├── src/middleware/     # Auth, RBAC, CSRF, Zod validation, rate limiting, uploads
│   ├── src/models/         # 18 Mongoose models & indexes
│   ├── src/routes/         # Modular Express routers (/api/v1)
│   ├── src/seeds/          # Idempotent sample dataset seeder
│   ├── src/services/       # Core transactional business logic & analytics
│   ├── src/utils/          # Crypto, CSV safety, errors, pagination, transactions
│   └── tests/              # Vitest + Supertest integration & concurrency suites
├── docs/                   # Architecture, Schema/ERD, API/OpenAPI, Testing & Deploy docs
├── .env.example            # Root environment variable template
└── package.json            # Root orchestrator scripts
```

---

## Tech Stack

- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS, React Router 6, Axios, Chart.js, `html5-qrcode`, Lucide Icons, Sonner
- **Backend:** Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT (`HttpOnly` cookies), `bcryptjs`, Helmet, CORS allowlist, `express-rate-limit`, Multer, MongoDB GridFS, `qrcode`, Pino, Swagger UI, optional Nodemailer
- **Database:** MongoDB Atlas (M0 replica set) or local replica set (`USE_IN_MEMORY_DB=true` for offline dev only)
- **Testing:** Vitest, Supertest, React Testing Library, OpenAPI 3.1 (Postman-compatible)

> **Platform Notes:**
> - `bcryptjs` (pure JS, cost 12) avoids native build toolchain requirements on Windows / Node.js 24 while producing standard Blowfish hashes.
> - Official `@rollup/wasm-node` is configured via npm `overrides` for portable Vite/Vitest builds without native `.node` addons.
> - Uploaded event posters are stored in MongoDB **GridFS**, avoiding ephemeral filesystem loss and paid storage keys.

---

## Getting Started

### Prerequisites
- **Node.js 20+** & **npm 10+**
- **MongoDB Atlas M0 URI** *(recommended)* — or local MongoDB replica set (`USE_IN_MEMORY_DB=true` on Windows requires the Microsoft Visual C++ 2015–2022 x64 Redistributable)

### 1. Clone & Install
```bash
git clone https://github.com/dheeraj0677/Event-Pilot.git
cd Event-Pilot
npm run install:all
```

### 2. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Set your database URIs and strong 32+ character secrets in `server/.env`:
```env
USE_IN_MEMORY_DB=false
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventpilot?retryWrites=true&w=majority
TEST_MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventpilot_test?retryWrites=true&w=majority
```
*(Ensure your IP is allowlisted in MongoDB Atlas → Network Access. The test suite enforces a guard requiring `TEST_MONGODB_URI`'s database name to contain `test`.)*

### 3. Seed Sample Data
```bash
npm run seed
# Reset and re-seed cleanly:
npm --prefix server run seed -- --reset
```

### 4. Run Locally
```bash
npm run dev
```
- **Web App:** `http://localhost:5173`
- **REST API:** `http://localhost:5000/api/v1`
- **Health Check:** `http://localhost:5000/api/v1/health`
- **API Explorer (Swagger):** `http://localhost:5000/api/docs`

---

## Development Demo Accounts

> Development-only seeded accounts (all flagged with `isDemoData: true`). **Never use these credentials in production.**

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@eventpilot.demo` | `Admin@1234` |
| **Organizer 1** | `organizer1@eventpilot.demo` | `Organizer@1234` |
| **Organizer 2** | `organizer2@eventpilot.demo` | `Organizer@1234` |
| **Student (Confirmed & Checked In)** | `student1@eventpilot.demo` | `Student@1234` |
| **Student (Promoted from Waitlist)** | `student50@eventpilot.demo` | `Student@1234` |
| **Student (Active Waitlist Offer)** | `student51@eventpilot.demo` | `Student@1234` |
| **Volunteer** | `volunteer1@eventpilot.demo` | `Volunteer@1234` |
| **Judge** | `judge1@eventpilot.demo` | `Judge@1234` |

- **Flagship Individual Event:** `CodeVerse 2027` (`50` capacity, waitlist promotion, QR check-in, tie-breaker leaderboard)
- **Flagship Team Event:** `HackSprint 2027` (`15` teams, size `2–4`, invite code: **`HACK2027`**)
- **Certificate Verification Sample:** **`CERT-CV27-0001`** at `/verify`

---

## Scripts

```bash
npm run dev          # Start backend (:5000) and frontend (:5173) concurrently
npm run build        # Typecheck & compile server and client
npm run typecheck    # Run TypeScript checks across both packages
npm run test         # Run backend and frontend test suites
npm run test:server  # Run backend integration tests
npm run test:client  # Run frontend component tests
npm run seed         # Seed sample data into MongoDB
```

---

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema & ERD](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI 3.1 Spec](docs/openapi.yaml)
- [User Stories & Use Cases](docs/USER_STORIES.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide (Vercel + Render + Atlas)](docs/DEPLOYMENT.md)

---

## Contributors

- **Gopi Setty Lakshmi Dheeraj**
- **Posina Susrusha**
- **Manepalli Naga Varshitha**
