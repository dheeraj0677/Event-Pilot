# EventPilot — Database Schema & Indexing Strategy

EventPilot uses **MongoDB** with **Mongoose ODM** across **18 collections** (plus the `eventPosters` GridFS bucket for binary poster images).

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ EVENTS : organizes
    CATEGORIES ||--o{ EVENTS : classifies
    USERS ||--o{ REGISTRATIONS : submits
    EVENTS ||--o{ REGISTRATIONS : receives
    EVENTS ||--o{ TEAMS : hosts
    USERS ||--o{ TEAMS : leads
    TEAMS ||--o{ TEAM_MEMBERS : includes
    USERS ||--o{ TEAM_MEMBERS : joins
    TEAMS ||--o| REGISTRATIONS : registers_via
    REGISTRATIONS ||--o| WAITLIST_ENTRIES : queues_as
    EVENTS ||--o{ WAITLIST_ENTRIES : manages
    REGISTRATIONS ||--o| QR_PASSES : issues
    EVENTS ||--o{ QR_PASSES : scopes
    REGISTRATIONS ||--o| ATTENDANCE_RECORDS : records
    QR_PASSES ||--o| ATTENDANCE_RECORDS : verified_by
    USERS ||--o| VOLUNTEERS : profile
    VOLUNTEERS ||--o{ VOLUNTEER_ASSIGNMENTS : assigned
    EVENTS ||--o{ VOLUNTEER_ASSIGNMENTS : staffed_by
    USERS ||--o| JUDGES : profile
    JUDGES ||--o{ JUDGE_ASSIGNMENTS : assigned
    EVENTS ||--o{ JUDGE_ASSIGNMENTS : judged_by
    EVENTS ||--o{ EVALUATION_CRITERIA : defines
    JUDGE_ASSIGNMENTS ||--o{ EVALUATIONS : submits
    REGISTRATIONS ||--o{ EVALUATIONS : scored_in
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : triggers
```

## Collections & Key Indexes

| Collection | Purpose | Critical Indexes & Constraints |
|---|---|---|
| `users` | Accounts across 5 roles (`admin`, `organizer`, `student`, `judge`, `volunteer`) | Unique `{ email }`; `{ role, status }`; sparse partial unique `{ rollNumber }` |
| `refreshtokens` | Hashed rotating refresh tokens for session revocation & reuse detection | Unique `{ tokenHash }`; TTL `{ expiresAt }` (`0s`); `{ userId, revokedAt }`; `{ familyId }` |
| `categories` | Admin-managed event categories | Unique `{ name }`; unique `{ slug }` |
| `events` | Event config, capacity counters (`confirmedSeats`, `heldSeats`), FSM status, tie-breaker refs | Unique `{ slug }`; `{ status, eventDate }`; `{ organizerId, status }`; text `{ title, description, venue }` |
| `teams` | Team metadata & invite codes | Unique `{ inviteCode }`; collation partial unique `{ eventId, name }` |
| `teammembers` | Active team roster per event | **Partial unique** `{ eventId, userId }` where `status: 'active'` (prevents joining 2 teams in 1 event) |
| `registrations` | Individual & team registration records with immutable `seatCount` | Unique `{ registrationCode }`; **partial unique** active `{ eventId, participantId }` (individual); **partial unique** active `{ eventId, teamId }` (team); partial unique `{ certificateCode }` |
| `waitlistentries` | Queue positions, expiring offer timestamps & history | Unique `{ registrationId }`; `{ eventId, status, position }`; `{ status, offerExpiresAt }` (powers expiry sweep) |
| `qrpasses` | Opaque QR pass hashes & AES-256-GCM ciphertexts | Unique `{ tokenHash }`; unique `{ registrationId }`; `{ eventId, isActive }` |
| `attendancerecords` | Verified check-ins & correction trails | **Unique `{ registrationId }`** (prevents duplicate check-ins atomically); `{ eventId, checkedInAt: -1 }` |
| `volunteers` | Volunteer profiles & skills | Unique `{ userId }` |
| `volunteerassignments` | Event duties, stations, shifts & `canScanQR` flag | Unique `{ eventId, volunteerId }`; `{ userId, taskStatus }` |
| `judges` | Judge profiles & expertise | Unique `{ userId }` |
| `judgeassignments` | Panel allocation & optional registration subset | Unique `{ eventId, judgeId }`; `{ eventId, userId }` |
| `evaluationcriteria` | Dynamic rubric definitions (`maxMarks`, `weight`, `displayOrder`) | Unique `{ eventId, name }`; `{ eventId, displayOrder }` |
| `evaluations` | Criterion scores, server-computed totals, lock status & version history | Unique `{ eventId, judgeUserId, registrationId }`; `{ eventId, status }` |
| `notifications` | In-app notification centre + optional SMTP delivery status | `{ userId, isRead, createdAt: -1 }` |
| `auditlogs` | Immutable governance/override/correction trail | `{ createdAt: -1 }`; `{ action }`; `{ eventId, createdAt: -1 }` |

## Sample Record — `CodeVerse 2027` (`events`)

```json
{
  "title": "CodeVerse 2027",
  "slug": "codeverse-2027",
  "maxCapacity": 50,
  "capacityUnit": "PARTICIPANT",
  "confirmedSeats": 49,
  "heldSeats": 1,
  "participationType": "individual",
  "waitlistOfferHours": 24,
  "waitlistPolicy": "skip_to_fit",
  "evaluationType": "ranked",
  "certificatesEnabled": true,
  "resultsPublished": true,
  "status": "full",
  "isDemoData": true
}
```
