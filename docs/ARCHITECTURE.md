# EventPilot — System Architecture

## Architectural Style

EventPilot uses a **modular monolithic architecture** partitioned into two independent TypeScript packages:

- `client/` — React 18 + Vite SPA deployed independently to **Vercel**.
- `server/` — Express 4 + Mongoose 8 REST API deployed independently to **Render**.
- MongoDB Atlas (M0 replica set) hosts structured collections and **GridFS** event poster binaries.

This design gives a 3-student team clean separation of concerns, ACID transactions, strict RBAC security, and zero unnecessary microservice overhead.

## System Architecture Diagram

```mermaid
flowchart LR
    subgraph ClientTier["Frontend (Vercel / React + Vite + TS)"]
        UI["Role Portals and Public Pages"]
        Scanner["QR Scanner (html5-qrcode)"]
        Charts["Analytics (Chart.js)"]
        API["Axios Client (Cookies + CSRF + Refresh)"]
    end

    subgraph ServerTier["Backend (Render / Express + TS)"]
        MW["Helmet, CORS, RateLimit, Auth, CSRF, RBAC, Zod"]
        CTRL["Controllers (/api/v1)"]
        SVC["Domain Services (Events, Reg, Waitlist, QR, Eval, Analytics)"]
        JOB["Waitlist Expiry Sweep (60s + Lazy Trigger)"]
        DOCS["Swagger UI (/api/docs)"]
    end

    subgraph DataTier["Persistence & Optional Services"]
        DB[("MongoDB Atlas M0 Replica Set")]
        GRID[("GridFS: eventPosters")]
        SMTP["Optional SMTP (Env-Gated)"]
    end

    UI --> API
    Scanner --> API
    Charts --> API
    API -- "HTTPS JSON / HttpOnly Cookies" --> MW
    MW --> CTRL --> SVC
    JOB --> SVC
    SVC -- "ACID Transactions + Indexes" --> DB
    SVC -- "Streamed Media (<=2MB)" --> GRID
    SVC -. "Optional email" .-> SMTP
    DOCS -.-> CTRL
```

## Registration Activity Diagram

```mermaid
flowchart TD
    Start(["Student Clicks Register"]) --> Expire["Run Lazy expireStaleOffers(eventId)"]
    Expire --> Txn["Start MongoDB Transaction"]
    Txn --> Dup{"Active registration exists?"}
    Dup -- Yes --> R409["Abort: 409 ALREADY_REGISTERED"]
    Dup -- No --> Win{"Status open/full & within window?"}
    Win -- No --> R400["Abort: 400 REGISTRATION_CLOSED"]
    Win -- Yes --> TeamCheck{"Team event?"}
    TeamCheck -- Yes --> ValTeam["Verify leader, locked status & min/max size; lock team"]
    TeamCheck -- No --> CheckQueue
    ValTeam --> CheckQueue{"Active waiting entries == 0?"}
    CheckQueue -- Yes --> Claim{"Atomic $expr capacity claim succeeds?"}
    Claim -- Yes --> Confirm["Create Registration (confirmed) + QRPass (SHA-256 + AES-GCM)"]
    Confirm --> NotifyOK["Commit + Notify reg_confirmed & qr_ready"]
    Claim -- No --> Waitlist["Increment waitlistSeq; Create Registration (waitlisted) + WaitlistEntry"]
    CheckQueue -- No --> Waitlist
    Waitlist --> NotifyWL["Commit + Notify waitlist_added"]
```

## Smart Waitlist Activity Diagram

```mermaid
flowchart TD
    Trig(["Cancellation / Decline / Offer Expiry / Capacity Increase"]) --> Free["Release confirmedSeats or heldSeats in Txn"]
    Free --> Avail{"available = maxCapacity - (confirmed + held) > 0?"}
    Avail -- No --> Sync["Sync full/open status & Commit"]
    Avail -- Yes --> Fetch["Fetch waiting WaitlistEntries sorted by position ASC"]
    Fetch --> Next{"Candidate entry exists?"}
    Next -- No --> Sync
    Next -- Yes --> Fit{"entry.seatCount <= available?"}
    Fit -- Yes --> Offer["Mark offered, heldSeats += seatCount, set offerExpiresAt"]
    Offer --> Notify["Create waitlist_offered notification"]
    Notify --> Avail2["available -= seatCount"] --> Next
    Fit -- No --> Pol{"waitlistPolicy == strict_fifo?"}
    Pol -- Yes --> Sync
    Pol -- No --> Next
```

## QR Attendance Sequence Diagram

```mermaid
sequenceDiagram
    actor S as Student
    actor V as Assigned Volunteer
    participant FE as Scanner UI (html5-qrcode)
    participant API as Attendance Service
    participant DB as MongoDB

    S->>FE: Presents opaque QR pass (ep1.<random>)
    V->>FE: Scans QR via device camera (or fallback token)
    FE->>API: POST /api/v1/attendance/scan { eventId, token }
    API->>DB: Verify VolunteerAssignment(eventId, userId, canScanQR=true)
    API->>API: Compute SHA-256(token)
    API->>DB: Lookup QRPass(tokenHash)
    alt Unknown / Wrong Event / Revoked
        API-->>FE: 400/404 INVALID_TOKEN | WRONG_EVENT | REVOKED_TOKEN
    else Already Checked In
        API-->>FE: 409 ALREADY_CHECKED_IN (timestamp, volunteer, participant)
    else Valid Confirmed Pass
        API->>DB: Txn: Insert AttendanceRecord (unique registrationId) + set status=attended
        API->>DB: Create Notification + AuditLog
        API-->>FE: 200 CHECKED_IN (participant/team + timestamp)
    end
```

## Security Controls

- **Password Hashing:** `bcryptjs` cost factor 12 (cost 6 during test runs).
- **Session Management:** 15-minute JWT access cookie + 7-day rotating opaque refresh token stored SHA-256 hashed in `RefreshTokens` with token-family reuse detection.
- **CSRF Protection:** Double-submit cookie (`ep_csrf` ↔ `X-CSRF-Token` header) verified using `crypto.timingSafeEqual`.
- **Server-Side RBAC & Ownership:** Every route validates role AND database ownership/assignment (`organizerId`, `VolunteerAssignment.canScanQR`, `JudgeAssignment`). Suspended/deactivated accounts fail immediately on the next request.
- **Upload Safety:** Multer memory storage (max 2 MB), MIME allowlist (`image/png`, `image/jpeg`, `image/webp`), binary magic-byte inspection (SVG forbidden), served from GridFS with `X-Content-Type-Options: nosniff`.
- **QR Privacy:** Zero PII inside QR payload; opaque 256-bit token hashed with SHA-256 for lookup and wrapped with AES-256-GCM solely for owner pass re-render.
- **CSV Safety:** Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Logging:** Pino redacts cookies, authorization headers, passwords, hashes, and tokens.
