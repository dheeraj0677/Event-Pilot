# EventPilot — API Documentation

- **Base URL (local):** `http://localhost:5000/api/v1`
- **Interactive Swagger UI:** `http://localhost:5000/api/docs`
- **OpenAPI 3.1 Specification:** [openapi.yaml](./openapi.yaml)

## Response Envelope

All endpoints return JSON in a consistent envelope:

```json
// Success
{ "success": true, "data": { }, "meta": { "total": 50, "page": 1, "limit": 20, "totalPages": 3 } }

// Error
{ "success": false, "error": { "code": "ALREADY_CHECKED_IN", "message": "This participant has already been checked in." } }
```

## Authentication & CSRF in Postman / curl

1. `POST /api/v1/auth/login` with `{ "email": "...", "password": "..." }`.
2. The server sets three cookies:
   - `ep_access` (`HttpOnly` JWT, 15m)
   - `ep_refresh` (`HttpOnly` opaque rotating token, 7d)
   - `ep_csrf` (readable CSRF token)
3. Include the `ep_csrf` value in the **`X-CSRF-Token`** header on every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`).
4. Postman automatically stores cookies in its Cookie Jar; copy `ep_csrf` into a collection variable or Pre-request Script for seamless testing.

## Endpoint Summary

| Module | Key Routes |
|---|---|
| **Auth** | `GET /auth/csrf`, `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/me/password` |
| **Categories** | `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` |
| **Admin** | `GET /admin/users`, `POST /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role`, `GET /admin/events`, `GET /admin/audit-logs`, `GET /admin/analytics` |
| **Events** | `GET /events`, `GET /events/mine`, `POST /events`, `GET /events/:id`, `PATCH /events/:id`, `PATCH /events/:id/status`, `DELETE /events/:id`, `POST /events/:id/poster`, `GET /events/:id/poster`, `GET /events/:id/leaderboard` |
| **Teams** | `POST /events/:eventId/teams`, `POST /teams/join`, `GET /teams/mine`, `GET /teams/:teamId`, `DELETE /teams/:teamId/members/:userId` |
| **Registrations & Waitlist** | `POST /events/:eventId/registrations`, `GET /registrations/mine`, `GET /registrations/:id`, `POST /registrations/:id/cancel`, `GET /events/:eventId/registrations`, `GET /events/:eventId/waitlist`, `POST /waitlist/:entryId/accept`, `POST /waitlist/:entryId/decline`, `POST /waitlist/:entryId/promote`, `POST /waitlist/:entryId/bypass` |
| **Certificates** | `GET /registrations/:id/certificate`, `GET /certificates/verify/:code` |
| **QR & Attendance** | `GET /qr-passes/mine`, `GET /qr-passes/:registrationId`, `POST /attendance/scan`, `GET /events/:eventId/attendance/search`, `POST /events/:eventId/attendance/manual`, `GET /events/:eventId/attendance`, `PATCH /attendance/:recordId/correct` |
| **Volunteers** | `GET /volunteers/directory`, `GET /events/:eventId/volunteers`, `POST /events/:eventId/volunteers`, `PATCH /volunteers/:assignmentId`, `DELETE /volunteers/:assignmentId`, `GET /volunteer/assignments`, `PATCH /volunteer/assignments/:assignmentId/status` |
| **Judges & Evaluations** | `GET /judges/directory`, `GET /events/:eventId/judges`, `POST /events/:eventId/judges`, `PATCH /judges/:assignmentId`, `DELETE /judges/:assignmentId`, `GET /events/:eventId/criteria`, `PUT /events/:eventId/criteria`, `PUT /events/:eventId/tie-breaker`, `GET /judge/assignments`, `GET /judge/events/:eventId/participants`, `PUT /judge/events/:eventId/evaluations/:registrationId`, `GET /judge/evaluations/history`, `GET /events/:eventId/evaluations`, `POST /evaluations/:id/reopen`, `POST /events/:eventId/results/publish` |
| **Analytics & CSV** | `GET /events/:eventId/analytics`, `GET /organizer/analytics`, `GET /events/:eventId/export/registrations.csv`, `GET /events/:eventId/export/attendance.csv`, `GET /events/:eventId/export/results.csv` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
