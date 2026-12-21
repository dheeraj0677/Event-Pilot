# EventPilot

**Smart College Event Management & Operations Platform**

EventPilot is a full-stack modular monolithic web application built for **VIT-AP University** under **CSE3001 – Agile Development Process**. It manages the entire lifecycle of campus events—from draft creation and publishing to atomic capacity registration, smart waitlist promotion, PII-free QR attendance verification, volunteer shifts, multi-judge evaluation, tie-breaker-aware leaderboards, verifiable certificates, live analytics, and notifications.

---

## Project & Team Information

| Field | Details |
|---|---|
| **University** | VIT-AP University |
| **Course** | CSE3001 – Agile Development Process |
| **Faculty** | Annapureddy V N Reddy |
| **Methodology** | Agile Scrum (4 two-week sprints, 8-week schedule) |
| **Team Members** | 1. Gopi Setty Lakshmi Dheeraj – `24BCE7156`<br>2. Posina Susrusha – `24BCE7249`<br>3. Manepalli Naga Varshitha – `24BCE7849` |

---

## Tech Stack

- **Frontend (`client/`):** React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios (with single-flight token refresh & CSRF header), Chart.js (`react-chartjs-2`), `html5-qrcode`, Lucide Icons, Sonner toasts
- **Backend (`server/`):** Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT (`HttpOnly` cookies + rotating refresh tokens), `bcryptjs` (portable pure-JS cost-12 password hashing for zero native build issues on Windows/Node 24), double-submit CSRF protection, Helmet, CORS allowlist, `express-rate-limit`, Multer + magic-byte validation, GridFS poster storage, `qrcode`, Pino redacted logging, Swagger UI (`docs/openapi.yaml`), optional Nodemailer SMTP
- **Database:** MongoDB Atlas (M0 replica set) — or zero-setup `mongodb-memory-server` replica set (`USE_IN_MEMORY_DB=true`, dev/demo only — blocked in production; requires Microsoft VC++ 2015–2022 x64 Redistributable on Windows)
- **Testing:** Vitest, Supertest, React Testing Library, `@testing-library/jest-dom`, `docs/openapi.yaml` (Postman-compatible)

> **Minor Stack Notes:**
> - `bcryptjs` is used in place of native `bcrypt` to prevent `node-gyp`/Application Control blocks on Windows with Node.js 24 while producing standard Blowfish hashes.
> - Official `@rollup/wasm-node` is configured via npm `overrides` so Vite/Vitest build cleanly without native `.node` addons on restricted Windows environments.
> - Event posters are stored in MongoDB **GridFS** (max 2 MB, PNG/JPEG/WebP only — SVG blocked) so uploads persist across Render redeploys with zero paid API keys.

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+ (verified on `v24.22.0`) & npm 10+
- Optional: MongoDB Atlas URI (if not provided, `USE_IN_MEMORY_DB=true` boots an automatic single-node MongoDB replica set and auto-seeds rich demo data!)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example templates if `.env` files do not already exist:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Replace the JWT and QR secrets in `server/.env` with 32+ character random strings for any non-local environment.

### 3. Run Both Servers
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173` (proxies `/api` to backend)
- **Backend API:** `http://localhost:5000/api/v1`
- **Health Check:** `http://localhost:5000/api/v1/health`
- **Swagger / OpenAPI Docs:** `http://localhost:5000/api/docs`

### 4. Seed Demo Data (When Using Persistent MongoDB / Atlas)
```bash
npm run seed
# or reset demo database cleanly:
npm --prefix server run seed -- --reset
```
*(In-memory dev mode auto-seeds on startup if the database is empty.)*

---

## Development-Only Demo Credentials

> All seeded records carry `isDemoData: true` and display a **Demo Data** badge in the UI. **Never use these credentials in production.**

| Role | Email | Password | Highlights |
|---|---|---|---|
| **Administrator** | `admin@eventpilot.demo` | `Admin@1234` | Full platform analytics, users, categories, audit logs |
| **Organizer 1** | `organizer1@eventpilot.demo` | `Organizer@1234` | Owns **CodeVerse 2027** & **HackSprint 2027** |
| **Organizer 2** | `organizer2@eventpilot.demo` | `Organizer@1234` | Owns AI Summit 2026, Cloud Native Workshop, Draft, Cancelled |
| **Student (Confirmed + Checked-In)** | `student1@eventpilot.demo` | `Student@1234` | Confirmed, QR pass, checked in, leaderboard & certificate (`CERT-CV27-0001`) |
| **Student (Promoted from Waitlist)** | `student50@eventpilot.demo` | `Student@1234` | Originally waitlisted #1 → offered → accepted → confirmed + QR pass |
| **Student (Active Waitlist Offer!)** | `student51@eventpilot.demo` | `Student@1234` | Currently holds an expiring seat offer on **CodeVerse 2027** |
| **Student (Waiting)** | `student52@eventpilot.demo` | `Student@1234` | Waiting in smart waitlist queue |
| **Volunteer 1 (Scanner Enabled)** | `volunteer1@eventpilot.demo` | `Volunteer@1234` | Assigned to CodeVerse 2027 Desk A & HackSprint 2027 |
| **Volunteer 2 (Scanner Enabled)** | `volunteer2@eventpilot.demo` | `Volunteer@1234` | Assigned to CodeVerse 2027 Desk B |
| **Judge 1** | `judge1@eventpilot.demo` | `Judge@1234` | Assigned to CodeVerse 2027 & HackSprint 2027 |
| **Judge 2** | `judge2@eventpilot.demo` | `Judge@1234` | Assigned to CodeVerse 2027 & AI Innovation Summit 2026 |

**Demo Team Invite Code:** `HACK2027` (for **HackSprint 2027** team joining flow)  
**Demo Certificate Code:** `CERT-CV27-0001` (verify at `/verify`)

---

## Key Scripts

```bash
npm run dev          # Start backend (:5000) and frontend (:5173) concurrently
npm run build        # Typecheck & compile both server and client
npm run typecheck    # Run TypeScript checks across both packages
npm run test         # Run backend & frontend Vitest suites
npm run seed         # Seed demo data into configured MongoDB URI
```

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
