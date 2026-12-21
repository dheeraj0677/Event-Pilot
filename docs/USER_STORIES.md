# EventPilot — User Stories & Use-Case Diagram

## Use-Case Diagram

```mermaid
flowchart LR
    Public(("Public Visitor"))
    Student(("Student"))
    Volunteer(("Volunteer"))
    Judge(("Judge"))
    Organizer(("Event Organizer"))
    Admin(("Administrator"))

    Public --> UC1["Browse & Search Events"]
    Public --> UC2["Verify Certificate"]
    Public --> UC3["View Published Leaderboard"]

    Student --> UC1
    Student --> UC4["Register Individual / Team"]
    Student --> UC5["Join Smart Waitlist & Respond to Offer"]
    Student --> UC6["View Personal QR Pass"]
    Student --> UC7["Receive Notifications & Certificates"]

    Volunteer --> UC8["View Shifts & Update Task Status"]
    Volunteer --> UC9["Scan QR Pass & Manual Fallback"]

    Judge --> UC10["View Assigned Entries & Rubric"]
    Judge --> UC11["Submit & Lock Evaluations"]

    Organizer --> UC12["Create, Edit, Poster Upload & Publish Events"]
    Organizer --> UC13["Manage Registrations & Waitlist Overrides"]
    Organizer --> UC14["Assign Volunteers, Judges & Criteria"]
    Organizer --> UC15["Configure Tie-Breakers & Publish Results"]
    Organizer --> UC16["View Analytics & Export CSV"]

    Admin --> UC17["Manage Users, Roles & Suspensions"]
    Admin --> UC18["Manage Categories & Audit Logs"]
    Admin --> UC19["Monitor Platform Analytics"]
```

## User Stories & Acceptance Criteria

| ID | Sprint | Role | Story | Acceptance Criteria |
|---|:---:|---|---|---|
| `US-01` | 1 | Student | Register and log in securely. | Blowfish hash (cost 12); `role` spoof ignored; duplicate email `409`; `HttpOnly` cookie + CSRF; invalid login `401`. |
| `US-02` | 1 | Admin | Manage users, roles, categories, and suspensions. | Privileged creation Admin-only; suspension revokes sessions immediately; every change writes `AuditLog`. |
| `US-03` | 1 | Organizer | Create, edit, upload poster, and publish events. | Validated FSM transitions; GridFS PNG/JPEG/WebP ≤2 MB (SVG blocked); cross-organizer edits return `403`. |
| `US-04` | 1 | Student | Discover, search, and filter events. | Debounced search, category/status/format filters, skeletons, empty/error states, drafts hidden. |
| `US-05` | 2 | Student | Register individually within strict capacity. | Concurrent `Promise.all` requests never exceed `maxCapacity`; duplicates return `409`; unique registration code & notification. |
| `US-06` | 2 | Student | Create/join teams with invite codes. | Single active team per student per event; min/max team size validated; locked on submission. |
| `US-07` | 2 | Student | Receive automatic waitlist offers with deadlines. | Cancellation releases seats; next eligible receives expiring `offered` hold; accept confirms + issues QR; decline/expiry passes seat on; teams never split. |
| `US-08` | 2 | Organizer | Manage waitlist queue and perform audited overrides. | Shows queue ticket, status, countdown, history; override promote/bypass requires reason and writes `AuditLog`. |
| `US-09` | 3 | Student | Access personal opaque QR pass. | Encodes random `ep1.<token>` only (zero PII); revoked automatically on cancellation. |
| `US-10` | 3 | Volunteer | Scan QR passes and prevent duplicate check-ins. | `html5-qrcode` camera + manual fallback; valid/already-checked-in/invalid/wrong-event responses; unassigned volunteer blocked `403`. |
| `US-11` | 3 | Organizer | Allocate volunteers with desks, shifts, and scanner flags. | Assign/remove shifts; volunteer updates own task status; revoking `canScanQR` blocks scanning immediately. |
| `US-12` | 3 | Judge | Score assigned participants using dynamic criteria. | Server validates `[0, maxMarks]` and computes total; submitted evals locked; reopen requires reason + history snapshot. |
| `US-13` | 4 | Organizer | Detect ties and publish official leaderboards. | Mean aggregation across judges; blocks publish on unresolved ties unless tie-breaker configured or joint ranks acknowledged. |
| `US-14` | 4 | Admin/Org | View live analytics and export CSV reports. | Chart.js dashboards fed by MongoDB aggregations; demo data badged; CSV neutralizes `= + - @` formula injection. |
| `US-15` | 4 | All | Track lifecycle updates in an in-app Notification Centre. | Read/unread counts, mark read / mark all read, timestamps, optional env-gated SMTP adapter. |
