# EventPilot — Agile Scrum Backlog & Sprint Documentation

## Team Roles & Cadence

- **Methodology:** Agile Scrum (4 × 2-week sprints = 8 weeks)
- **Team:** Gopi Setty Lakshmi Dheeraj (`24BCE7156`), Posina Susrusha (`24BCE7249`), Manepalli Naga Varshitha (`24BCE7849`)
- **Faculty Mentor:** Annapureddy V N Reddy

## Product Backlog

| Priority | Backlog Item | Module | Story Points | Sprint | Status |
|:---:|---|---|:---:|:---:|:---:|
| P0 | Repo scaffold, UI tokens, MongoDB replica-set setup | Foundation | 5 | S1 | Done |
| P0 | Auth (JWT cookies, rotating refresh, CSRF, bcryptjs) | Module 1 | 8 | S1 | Done |
| P0 | 5-role RBAC & Admin users/categories/audit logs | Module 1 | 5 | S1 | Done |
| P0 | Event CRUD, GridFS posters, FSM lifecycle, Discovery | Module 2 | 8 | S1 | Done |
| P0 | Individual & team registration + atomic capacity | Module 3 | 13 | S2 | Done |
| P0 | Smart Waitlist Engine (holds, expiry, non-split, override) | Module 4 | 13 | S2 | Done |
| P0 | Opaque QR pass generation & AES-GCM/SHA-256 storage | Module 5 | 5 | S3 | Done |
| P0 | Camera QR scanner (`html5-qrcode`) + manual fallback | Module 5 | 8 | S3 | Done |
| P1 | Volunteer shift allocation & task status tracking | Module 6 | 5 | S3 | Done |
| P0 | Judge allocation, dynamic criteria, locked scoring | Module 7 | 8 | S3 | Done |
| P0 | Leaderboard tie detection, tie-breaker & publishing | Module 7 | 5 | S4 | Done |
| P1 | Chart.js Admin & Organizer analytics + CSV exports | Module 8 | 8 | S4 | Done |
| P1 | Notification Centre + optional SMTP adapter | Module 9 | 5 | S4 | Done |
| P1 | `CodeVerse 2027` + `HackSprint 2027` seed & certs | Release | 5 | S4 | Done |
| P1 | OpenAPI/Swagger, Docs suite, Security & E2E tests | QA | 8 | S4 | In Progress |

## Sprint Backlogs

- **Sprint 1 — Foundation (Weeks 1–2):** Workspace, design system, 18 Mongoose models, Auth/CSRF/RBAC, Admin users/categories/audit logs, Event CRUD + GridFS + Discovery UI.
- **Sprint 2 — Registration (Weeks 3–4):** Team invite-code flow, atomic capacity claims, Smart Waitlist Engine (auto-offer, accept/decline, expiry sweep + lazy trigger, non-splitting teams, organizer override), Student dashboard.
- **Sprint 3 — Event Operations (Weeks 5–6):** Opaque QR pass cards, live camera scanner + fallback search, atomic attendance + audited corrections, Volunteer duties, Judge panel, rubric builder, locked scoring engine.
- **Sprint 4 — Final Release (Weeks 7–8):** Tie detection & leaderboard, publish flow, verifiable printable certificates, Chart.js analytics, formula-safe CSV exports, Notifications, seed data, Swagger/OpenAPI, testing & deploy guides.

## Definition of Done (DoD)

A backlog item is **Done** only when:
1. Code is strictly typed in TypeScript with zero compiler errors.
2. Backend enforces authorization, validation (Zod), and business invariants server-side.
3. Sensitive actions write immutable `AuditLog` entries and notifications where applicable.
4. UI includes loading, empty, success, and error states on desktop and mobile viewports.
5. Automated unit/integration tests cover both happy path and negative/unauthorized cases.
6. Feature is verified against the running app and documented in `docs/`.

## Sprint Review Checklist

- [ ] All sprint backlog stories demonstrated end-to-end on live server & browser.
- [ ] Role-based access boundaries verified negatively (wrong role / unrelated organizer).
- [ ] Capacity, waitlist, QR, and scoring edge cases demonstrated using `CodeVerse 2027`.
- [ ] Zero console errors or failed API calls during demo walkthrough.
- [ ] Documentation & OpenAPI spec updated to reflect implemented endpoints.
- [ ] Team agrees on prioritized backlog items for the next sprint.

## Sprint Retrospective Template

```markdown
### Sprint X Retrospective — Date: YYYY-MM-DD
- **Attendees:** Gopi Setty Lakshmi Dheeraj, Posina Susrusha, Manepalli Naga Varshitha
- **What went well:**
  -
- **What slowed us down / blockers:**
  -
- **Concrete action items for next sprint (with owner):**
  - [ ] Action — Owner
- **Velocity:** Planned __ pts / Completed __ pts
```
