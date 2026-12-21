# EventPilot — Project Overview

## Problem Statement

College clubs and student coordinators at universities like VIT-AP typically coordinate events across disconnected spreadsheets, Google Forms, chat groups, and paper attendance sheets. This causes frequent operational failures:

1. **Seat overbooking** when many students register simultaneously for limited-capacity venues.
2. **Manual waitlist chaos** where freed seats go unused or are handed out unfairly without deadlines.
3. **Slow & forgeable check-ins** via paper signatures or screenshot-shared entry confirmations.
4. **Unstructured judging** where spreadsheet totals break, edits go unaudited, and ties are resolved subjectively.
5. **Zero operational visibility** into live attendance rates, volunteer shift coverage, or historical event performance.

## Project Objective

EventPilot provides a single, role-secured, production-style operations platform managing the **full lifecycle of college events**:

- Event authoring, GridFS poster uploads, validation, and lifecycle transitions (`draft` → `published` → `registration_open` → `full` → `completed` / `cancelled`).
- Individual and invite-code-based team registration with strict atomic capacity guarantees.
- Automated Smart Waitlist Engine with seat holds, expiring response windows, non-splitting team capacity rules, and audited organizer overrides.
- Unique, unguessable, PII-free QR check-in passes validated server-side with camera scanning and manual fallback.
- Volunteer shift/station assignment with scanner-permission gating and task status tracking.
- Configurable rubric-based judging with server-computed totals, submission locking, versioned reopen audits, tie detection, and organizer-configured tie-breakers.
- Live Chart.js analytics backed by MongoDB aggregation pipelines and formula-safe RFC-4180 CSV exports.
- In-app Notification Centre (with optional env-gated SMTP email dispatch) and verifiable printable digital certificates.

## Academic Metadata

- **University:** VIT-AP University
- **Course:** CSE3001 – Agile Development Process
- **Faculty:** Annapureddy V N Reddy
- **Team:**
  - Gopi Setty Lakshmi Dheeraj (`24BCE7156`)
  - Posina Susrusha (`24BCE7249`)
  - Manepalli Naga Varshitha (`24BCE7849`)
- **Methodology:** Agile Scrum — 4 two-week sprints (8 weeks total)

## Scope Boundaries (MVP)

| Included | Explicitly Deferred |
|---|---|
| Informational registration fee display | Online payment gateway integration |
| 1 encrypted opaque QR pass per confirmed registration | Per-member sub-passes for teams |
| Print-to-PDF verifiable HTML certificates | Headless Chrome server-side PDF rendering |
| In-app notifications + optional SMTP adapter | SMS / WhatsApp push gateways |
| Modular Monolith (Express + React + MongoDB) | Microservices / Kubernetes / Redis clusters |
