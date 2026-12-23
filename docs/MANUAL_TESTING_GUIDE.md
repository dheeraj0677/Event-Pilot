# EventPilot — Manual Testing Credentials & Feature Test Map

All accounts below are seeded automatically by `npm --prefix server run seed` (or individually on an existing DB via `npm --prefix server run seed:manual`).

> [!IMPORTANT]
> These are **development-only demo accounts** stored in MongoDB once you connect your Atlas URI in `server/.env` and run the seed command.

---

## 1. Club Admin Credentials (`/login/club`)

All 5 clubs use password **`Club@1234`** (dual login supported: email/password **or** Google Sign-In when `GOOGLE_CLIENT_ID` is configured).

| Club Name | Official Login Email | Password | Pre-Seeded Sample Event | Notes |
|---|---|---|---|---|
| **Newspaper Club** | `newspaper@vitap.demo` | `Club@1234` | *Campus Journalism & Feature Writing Bootcamp* | Capacity set to **3** so you can easily test the **Waitlist Engine** with 4 students! |
| **Chaitra Telugu Association** | `chaitra@vitap.demo` | `Club@1234` | *Chaitra Sahitya & Short Film Evening* | Cultural event with radio, phone & textarea custom form fields |
| **IETE VIT-AP Chapter** | `iete@vitap.demo` | `Club@1234` | *ESP32 & Smart Sensor PCB Sprint* | Hardware workshop with select, checkbox & radio fields |
| **Null Chapter** | `nullchapter@vitap.demo` | `Club@1234` | *Null CTF: Web & Crypto Challenge* | Scheduled for **Today** so you can test the **Happening Today** filter |
| **CSI Chapter** | `csi@vitap.demo` | `Club@1234` | *CSI System Design & Full-Stack Jam* | Tech jam with stack selector, GitHub handle & membership toggle |

---

## 2. Student Credentials (`/login`)

All 4 students use password **`Student@1234`**.

| Student Name | Email | Password | Roll Number | Department |
|---|---|---|---|---|
| **Dheeraj** | `dheeraj@vitap.demo` | `Student@1234` | `24BCE7156` | CSE |
| **Susrusha** | `susrusha@vitap.demo` | `Student@1234` | `24BCE7249` | CSE-AI&ML |
| **Viswanath** | `viswanath@vitap.demo` | `Student@1234` | `24BCE7312` | ECE |
| **Varshitha** | `varshitha@vitap.demo` | `Student@1234` | `24BCE7849` | CSE-Data Science |

---

## 3. Campus Admin Credentials (`/login`)

| Role | Email | Password | Purpose |
|---|---|---|---|
| **Campus Admin** | `admin@eventpilot.demo` | `Admin@1234` | Provision/approve clubs, suspend accounts, manage categories, inspect audit logs |

---

## 4. Seed Command

Once `MONGODB_URI` is set in `server/.env` (`USE_IN_MEMORY_DB=false`):

```powershell
# Full seed (core demo + all 5 clubs + 4 students)
npm --prefix server run seed

# Or add ONLY the 5 clubs & 4 students without touching existing data
npm --prefix server run seed:manual
```

---

## 5. Step-by-Step Manual Testing Map

### Phase A — Public Discovery & 3D UI
1. Open **`http://localhost:5173/`** (no login needed).
   - Verify the **top scroll progress bar**, **hero parallax**, **floating 3D showcase card**, **scroll-triggered `Reveal3D` entrances**, and **hover tilt + glare** on event/club cards.
2. Go to **`/events`**:
   - Click **`Happening Today`** → verify *Null CTF: Web & Crypto Challenge* appears.
   - Click **`This Week`** / **`All Upcoming`** → verify date filtering works.
   - Filter by club (e.g., **Chaitra Telugu Association**) and search by keyword.
3. Go to **`/clubs`** and open **`/clubs/newspaper-club`**:
   - Verify club profile, tagline, verified badge, and only that club's events show.

### Phase B — Club Admin Isolation & Event Setup
4. Log in at **`/login/club`** as **Newspaper Club** (`newspaper@vitap.demo` / `Club@1234`).
   - Go to **`/club/events`**: confirm you **only** see *Campus Journalism & Feature Writing Bootcamp* (NOT events from Null, IETE, CSI, or Chaitra).
   - Open the event workspace:
     - **Form Builder tab:** Add a new custom field (e.g., *T-Shirt Size* dropdown), check live preview, save.
     - **Announcements tab:** Post an update (e.g., *"Bring a notepad to AB2 204"*).
   - Try creating a new draft event at **`/club/events/new`**, then **Clone** or **Delete** it.
   - Go to **`/club/profile`**: update tagline/bio/Instagram handle and save.
5. Sign out, log in as **CSI Chapter** (`csi@vitap.demo` / `Club@1234`).
   - Confirm CSI **cannot** see or manage Newspaper Club's event (isolation check).

### Phase C — Student Registration, Custom Form & Waitlist Flow
6. Log in at **`/login`** as **Dheeraj** (`dheeraj@vitap.demo` / `Student@1234`).
   - Go to **`/clubs/newspaper-club`** → click **Follow Club**.
   - Open *Campus Journalism & Feature Writing Bootcamp* → click **Save / Bookmark**.
   - Verify it appears in **`/student/saved`**.
   - Click **Register**: fill out the custom form (try submitting empty required fields first to confirm validation!).
   - Verify **Confirmed** status (`1 / 3` seats), check **`/student/qr-passes`** for the generated QR pass, and check **`/notifications`** for confirmation + Newspaper Club's announcement.
7. Repeat registration for the same Newspaper Club event (capacity = **3**) with:
   - **Susrusha** (`susrusha@vitap.demo`) → **Confirmed** (`2 / 3`)
   - **Viswanath** (`viswanath@vitap.demo`) → **Confirmed** (`3 / 3` — event becomes **Full**)
   - **Varshitha** (`varshitha@vitap.demo`) → **Waitlisted** (#1)
8. **Test Automatic Waitlist Promotion:**
   - Log back in as **Dheeraj** → go to **`/student/registrations`** → **Cancel** his registration.
   - Log in as **Varshitha** → verify she receives a **Waitlist Promotion Offer** notification and can accept it to become **Confirmed** with a QR pass!

### Phase D — Student Security Check
9. While logged in as **Varshitha** (student), manually navigate to **`/club`** or **`/admin/clubs`**.
   - Verify the router redirects you straight back to **`/student`** (zero admin/club access).

### Phase E — Club Exports (Excel, CSV, PDF)
10. Log back in as **Newspaper Club** (`newspaper@vitap.demo` / `Club@1234`).
    - Open *Campus Journalism & Feature Writing Bootcamp* → **Registrations tab**.
    - Verify Susrusha, Viswanath, and Varshitha appear with **all their custom form answers**!
    - Click **Export Data**:
      - Download **Excel (`.xlsx`)** → open and verify both the Registrations sheet & Summary tab.
      - Download **CSV (`.csv`)** → verify columns match your selection.
      - Download **PDF (`.pdf`)** → verify clean formatted roster.

### Phase F — Campus Admin Controls
11. Log in at **`/login`** as **Campus Admin** (`admin@eventpilot.demo` / `Admin@1234`).
    - Go to **`/admin/clubs`**: verify all clubs are listed (Newspaper, Chaitra, IETE, Null, CSI + existing demo clubs).
    - Try creating a new test club or toggling club verification/status.
    - Go to **`/admin/audit-logs`**: verify registration, cancellation, waitlist promotion, and export actions were logged cleanly.
