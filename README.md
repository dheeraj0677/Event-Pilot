# EventPilot

**Smart College Event Management & Operations Platform**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-0B1F3A?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-0F766E?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1E416E?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-0F766E?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-7A1C33?style=flat-square)](docs/openapi.yaml)

EventPilot is a full-stack modular monolithic web application built for **VIT-AP University** under **CSE3001 – Agile Development Process**. It manages the complete lifecycle of college events — from draft creation and publishing to atomic capacity registration, smart waitlist promotion, PII-free QR attendance verification, volunteer shifts, multi-judge evaluation, tie-breaker-aware leaderboards, verifiable certificates, live analytics, and notifications.

---

## Project & Team Information

| Field | Details |
|---|---|
| **University** | VIT-AP University |
| **Course** | CSE3001 – Agile Development Process |
| **Faculty** | Annapureddy V N Reddy |
| **Repository** | [github.com/dheeraj0677/Event-Pilot](https://github.com/dheeraj0677/Event-Pilot) |
| **Methodology** | Agile Scrum (4 two-week sprints, 8-week schedule) |
| **Team Members** | 1. Gopi Setty Lakshmi Dheeraj – `24BCE7156`<br>2. Posina Susrusha – `24BCE7249`<br>3. Manepalli Naga Varshitha – `24BCE7849` |

---

## Core Modules & Features

| Module | Highlights |
|---|---|
| **1. Auth & 5-Role RBAC** | `admin`, `organizer`, `student`, `judge`, `volunteer` portals; `HttpOnly` JWT access cookies, rotating hashed refresh tokens with reuse detection, double-submit CSRF (`X-CSRF-Token`), `bcryptjs` hashing, instant suspension enforcement |
| **2. Event Management** | Full lifecycle FSM (`draft → published → registration_open → full → completed / cancelled`), GridFS poster uploads (PNG/JPEG/WebP, max 2 MB, magic-byte checked, SVG blocked), individual & team formats, informational fee field |
| **3. Registration & Teams** | Atomic capacity enforcement via MongoDB replica-set transactions, partial unique indexes against duplicates, invite-code team creation/joining, locked rosters on submission |
| **4. Smart Waitlist Engine** | Automated seat holds (`heldSeats`) with configurable expiring offers, lazy expiry checks + 60 s background sweep, non-splitting team capacity (`skip_to_fit` / `strict_fifo`), audited organizer overrides |
| **5. QR Passes & Attendance** | Opaque 256-bit `ep1.<token>` QR passes (zero PII inside QR), SHA-256 lookup hash + AES-256-GCM owner display encryption, `html5-qrcode` camera scanner, manual token & participant search fallback, atomic duplicate-scan prevention, audited corrections |
| **6. Volunteer Management** | Assign volunteers with stations, time shifts, and `canScanQR` permission gating; live task progress tracking (`assigned → in_progress → completed`) |
| **7. Judging & Leaderboard** | Configurable rubric criteria, server-computed totals, submission locking & audited reopen history, mean aggregation across judges, explicit tie detection, organizer-configured tie-breaker rules, printable verifiable certificates |
| **8. Analytics & Exports** | Live Chart.js Admin & Organizer dashboards backed directly by MongoDB aggregations (demo data labeled clearly), formula-safe RFC-4180 CSV exports for participants, attendance, and results |
| **9. Notifications** | In-app Notification Centre with read/unread state & action links, plus optional env-gated SMTP email dispatch via Nodemailer |

---

## Repository Structure

```text
Event-Pilot/
├── client/                 # React 18 + Vite + TypeScript + Tailwind CSS frontend (Vercel)
│   ├── src/components/     # UI primitives, Chart.js wrappers, layouts, route guards
│   ├── src/pages/          # Public, Student, Organizer, Volunteer, Judge & Admin portals
│   ├── src/lib/            # Axios client (CSRF + single-flight refresh) & helpers
│   ├── src/__tests__/      # Vitest + React Testing Library tests
│   └── vercel.json         # SPA routing rewrite config
├── server/                 # Node.js + Express 4 + TypeScript + Mongoose 8 API (Render)
│   ├── src/config/         # Env validation, MongoDB/GridFS setup, redacted Pino logger
│   ├── src/middleware/     # Auth, RBAC, CSRF, Zod validation, rate limiting, uploads
│   ├── src/models/         # 18 Mongoose schemas & partial unique indexes
│   ├── src/services/       # Transactional domain logic & analytics aggregations
│   ├── src/controllers/    # Thin HTTP adapters
│   ├── src/routes/         # Modular REST routers under /api/v1
│   ├── src/seeds/          # Idempotent demo seed (CodeVerse 2027, HackSprint 2027, etc.)
│   └── tests/              # Vitest + Supertest integration, concurrency & security suites
├── docs/                   # Architecture, Schema/ERD, API/OpenAPI, Agile & Deployment docs
├── .env.example            # Root environment variable reference
└── package.json            # Root orchestrator scripts
```

---

## Tech Stack

- **Frontend (`client/`):** React 18, Vite 6, TypeScript, Tailwind CSS, React Router 6, Axios, Chart.js (`react-chartjs-2`), `html5-qrcode`, Lucide Icons, Sonner toasts
- **Backend (`server/`):** Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT (`HttpOnly` cookies + rotating refresh tokens), `bcryptjs`, Helmet, CORS allowlist, `express-rate-limit`, Multer, MongoDB GridFS, `qrcode`, Pino, Swagger UI (`docs/openapi.yaml`), optional Nodemailer SMTP
- **Database:** MongoDB Atlas (M0 replica set) — or zero-setup `mongodb-memory-server` replica set (`USE_IN_MEMORY_DB=true`, dev/demo only — blocked in production; requires Microsoft VC++ 2015–2022 x64 Redistributable on Windows)
- **Testing:** Vitest, Supertest, React Testing Library, `@testing-library/jest-dom`, Postman-compatible OpenAPI 3.1

> **Compatibility Notes:**
> - `bcryptjs` (pure JS, cost 12) is used instead of native `bcrypt` to avoid native build issues on Windows / Node.js 24 while producing standard Blowfish hashes.
> - Official `@rollup/wasm-node` is pinned via npm `overrides` so Vite and Vitest run cleanly on environments where native `.node` addons are blocked by Windows Application Control.
> - Event posters persist in MongoDB **GridFS** (no paid storage API keys required, survives Render restarts).

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 20+** (verified on `v24.22.0`) & **npm 10+**
- **MongoDB Atlas M0 URI** *(recommended on Windows)* — **or** local MongoDB / `USE_IN_MEMORY_DB=true` (requires VC++ 2015–2022 x64 Redistributable on Windows)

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
Update `server/.env` with your MongoDB Atlas URIs and strong 32+ character random secrets:
```env
USE_IN_MEMORY_DB=false
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventpilot?retryWrites=true&w=majority
TEST_MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventpilot_test?retryWrites=true&w=majority
```
*(Allowlist your current IP in **MongoDB Atlas → Network Access**. The test harness enforces a safety guard requiring `TEST_MONGODB_URI`'s database name to include `test`.)*

### 3. Seed Demo Data
```bash
npm run seed
# or reset demo database cleanly:
npm --prefix server run seed -- --reset
```
*(When using `USE_IN_MEMORY_DB=true`, demo data auto-seeds on startup if empty.)*

### 4. Start Frontend & Backend
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173` (Vite proxies `/api` → `:5000`)
- **Backend API:** `http://localhost:5000/api/v1`
- **Health Check:** `http://localhost:5000/api/v1/health`
- **Swagger / OpenAPI Docs:** `http://localhost:5000/api/docs`

---

## Development-Only Demo Credentials

> All seeded records carry `isDemoData: true` and show a **Demo Data** badge in the UI. **Never use these accounts in production.**

| Role | Email | Password | Highlights |
|---|---|---|---|
| **Administrator** | `admin@eventpilot.demo` | `Admin@1234` | Platform analytics, users, categories, audit logs |
| **Organizer 1** | `organizer1@eventpilot.demo` | `Organizer@1234` | Owns **CodeVerse 2027** & **HackSprint 2027** |
| **Organizer 2** | `organizer2@eventpilot.demo` | `Organizer@1234` | Owns AI Summit 2026, Cloud Native Workshop, Draft, Cancelled |
| **Student (Confirmed + Checked-In)** | `student1@eventpilot.demo` | `Student@1234` | Confirmed, QR pass, checked in, leaderboard & certificate (`CERT-CV27-0001`) |
| **Student (Promoted from Waitlist)** | `student50@eventpilot.demo` | `Student@1234` | Originally waitlisted #1 → promoted → accepted → confirmed + QR pass |
| **Student (Active Waitlist Offer)** | `student51@eventpilot.demo` | `Student@1234` | Holds an active expiring seat offer on **CodeVerse 2027** |
| **Student (Waiting)** | `student52@eventpilot.demo` | `Student@1234` | Waiting in smart waitlist queue |
| **Volunteer 1 (Scanner Enabled)** | `volunteer1@eventpilot.demo` | `Volunteer@1234` | Assigned to CodeVerse 2027 Desk A & HackSprint 2027 |
| **Volunteer 2 (Scanner Enabled)** | `volunteer2@eventpilot.demo` | `Volunteer@1234` | Assigned to CodeVerse 2027 Desk B |
| **Judge 1** | `judge1@eventpilot.demo` | `Judge@1234` | Assigned to CodeVerse 2027 & HackSprint 2027 |
| **Judge 2** | `judge2@eventpilot.demo` | `Judge@1234` | Assigned to CodeVerse 2027 & AI Innovation Summit 2026 |

- **Flagship Individual Event:** `CodeVerse 2027` (capacity `50`: `49` confirmed, `1` active waitlist offer, `5` waiting, `1` cancelled, `1` promoted, `14` checked in, rubric + resolved tie-breaker leaderboard)
- **Flagship Team Event:** `HackSprint 2027` (capacity `15` teams, size `2–4`, demo invite code: **`HACK2027`**)
- **Demo Certificate Verification:** **`CERT-CV27-0001`** at `/verify`

---

## Available Scripts

```bash
npm run dev          # Start backend (:5000) and frontend (:5173) concurrently
npm run build        # Typecheck & compile both server and client
npm run typecheck    # Run TypeScript checks across both packages
npm run test         # Run backend & frontend Vitest suites
npm run test:server  # Run backend integration tests (requires TEST_MONGODB_URI or mongod)
npm run test:client  # Run frontend React Testing Library tests
npm run seed         # Seed demo data into configured MongoDB URI
```

---

## Current Verification Status

- ✅ `server/` and `client/` TypeScript checks (`0` errors) and production builds (`0` errors, split chunks)
- ✅ `client/` Vitest + React Testing Library tests passing (`4/4`)
- ✅ `docs/openapi.yaml` validated (`OpenAPI 3.1.0`, `34` paths)
- ⏳ `server/` integration tests, live seed, and full-stack browser walkthrough require a connected MongoDB Atlas URI (or local VC++ runtime for `mongodb-memory-server`)

---

## Documentation Index

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Architecture & Diagrams](docs/ARCHITECTURE.md)
- [Database Schema & ERD](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI 3.1 Spec](docs/openapi.yaml)
- [User Stories & Use-Case Diagram](docs/USER_STORIES.md)
- [Agile Backlog, DoD & Sprint Templates](docs/AGILE_BACKLOG.md)
- [Testing Strategy & Verification](docs/TESTING.md)
- [Deployment Guide (Vercel + Render + Atlas)](docs/DEPLOYMENT.md)
