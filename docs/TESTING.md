# EventPilot — Testing Strategy & Test Matrix

## Test Stack

- **Backend Integration & Security:** Vitest + Supertest + `mongodb-memory-server` (`MongoMemoryReplSet` — full ACID transactions!)
- **Frontend Component Tests:** Vitest + React Testing Library + `@testing-library/jest-dom`
- **API Manual / Automated Collections:** OpenAPI 3.1 (`docs/openapi.yaml`) imported into Postman
- **Live Browser Verification:** End-to-end walkthrough across Admin, Organizer, Student, Volunteer, and Judge portals at desktop (`1280px+`) and mobile (`375px`) viewports.

## Core Test Matrix

| Area | Test Case | Expected Outcome |
|---|---|---|
| Auth | Register with spoofed `role: "admin"` | `201`, persisted role strictly `student` |
| Auth | Duplicate email registration (case-insensitive) | `409 Conflict` |
| Auth | Invalid login password | `401 INVALID_CREDENTIALS` |
| Security | Mutating cookie request missing `X-CSRF-Token` | `403 CSRF_INVALID` |
| Auth | Suspended user hits `/auth/me` immediately | `401 ACCOUNT_INACTIVE` |
| Auth | Replay revoked refresh token | `401 REFRESH_REUSED` + token family revoked |
| RBAC | Student accesses `/admin/users` | `403 Forbidden` |
| RBAC | Organizer B edits Organizer A's event | `403 Forbidden` |
| Events | `draft -> completed` illegal transition | `400 INVALID_STATUS_TRANSITION` |
| Capacity | 8 concurrent `Promise.all` regs for 3 seats | Exactly `3 confirmed`, `5 waitlisted`, event `full` |
| Capacity | Duplicate active registration | `409 ALREADY_REGISTERED` |
| Waitlist | Cancel confirmed → auto offer → expire → next promoted → accept | `heldSeats` prevents double-offer; S2 expires; S3 confirmed with QR |
| Teams | Student tries joining 2nd active team in same event | `409 ALREADY_IN_TEAM` |
| Teams | 2-person team registers when only 1 seat left (`PARTICIPANT` unit) | Waitlisted intact (`seatCount: 2`), never split |
| QR | Payload inspection | Starts with `ep1.`, zero PII |
| Attendance | Unassigned volunteer scans | `403 Forbidden` |
| Attendance | Valid pass scanned for wrong event | `400 WRONG_EVENT` |
| Attendance | Simultaneous double-scan (`Promise.all`) | Strictly `1 × 200`, `1 × 409 ALREADY_CHECKED_IN` |
| Judging | Judge edits submitted evaluation | `409 EVALUATION_LOCKED` |
| Judging | Publish results with unresolved tie | `409 UNRESOLVED_TIES` |
| Judging | Publish after setting tie-breaker criterion | `200`, deterministic winner rank `#1` |
| Exports | Name starts with `=HYPERLINK(...)` in CSV | Neutralized as `'=HYPERLINK(...)` |
| Frontend | UI badges, DemoBadge, StatCard, EmptyState, ErrorState, Login quick-fill | Rendered cleanly with RTL |

## Running Automated Tests

```bash
# Backend integration suite (uses MongoMemoryReplSet, or set TEST_MONGODB_URI to an Atlas test DB whose name includes "test")
npm --prefix server run test

# Frontend component suite
npm --prefix client run test

# Both
npm run test
```

> **Windows Note:** If `mongod.exe` fails to launch locally with exit code `3221225781`, install the Microsoft Visual C++ 2015–2022 x64 Redistributable **or** set `TEST_MONGODB_URI` in your environment to a dedicated test database on MongoDB Atlas (e.g., `.../eventpilot_test?...`). The test runner enforces a safety guard requiring the DB name to include `test`.
