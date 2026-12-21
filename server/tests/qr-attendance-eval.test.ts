import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  app,
  clearTestDB,
  createAuthedAgent,
  createOpenEvent,
  createTestCategory,
  startTestDB,
  stopTestDB,
} from './setup';
import { AttendanceRecord } from '../src/models';

describe('QR Passes, Attendance, Judging, Tie Detection & Analytics CSV', () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it('verifies opaque QR pass, rejects wrong-event/unassigned volunteer, and blocks concurrent double check-in', async () => {
    const org = await createAuthedAgent({ name: 'Org', email: 'o@vitap.test', password: 'Password1', role: 'organizer' });
    const volAssigned = await createAuthedAgent({ name: 'Vol1', email: 'v1@vitap.test', password: 'Password1', role: 'volunteer' });
    const volOther = await createAuthedAgent({ name: 'Vol2', email: 'v2@vitap.test', password: 'Password1', role: 'volunteer' });
    const student = await createAuthedAgent({ name: 'Stu', email: 's@vitap.test', password: 'Password1', role: 'student' });
    const cat = await createTestCategory();
    const ev1 = await createOpenEvent(org.user._id, cat._id, { maxCapacity: 5 });
    const ev2 = await createOpenEvent(org.user._id, cat._id, { maxCapacity: 5, title: 'Other Event' });

    await request(app)
      .post(`/api/v1/events/${ev1._id}/volunteers`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ userId: String(volAssigned.user._id), roleTitle: 'Desk A', canScanQR: true });

    const reg = await request(app)
      .post(`/api/v1/events/${ev1._id}/registrations`)
      .set('Cookie', student.cookies)
      .set('X-CSRF-Token', student.csrfToken)
      .send({});
    const regId = reg.body.data.registration._id;

    const passRes = await request(app).get(`/api/v1/qr-passes/${regId}`).set('Cookie', student.cookies);
    expect(passRes.status).toBe(200);
    const token: string = passRes.body.data.qrToken;
    // Zero PII inside QR payload
    expect(token.startsWith('ep1.')).toBe(true);
    expect(token).not.toContain('s@vitap.test');
    expect(token).not.toContain('Stu');

    // Unassigned volunteer blocked
    const denied = await request(app)
      .post('/api/v1/attendance/scan')
      .set('Cookie', volOther.cookies)
      .set('X-CSRF-Token', volOther.csrfToken)
      .send({ eventId: String(ev1._id), token });
    expect(denied.status).toBe(403);

    // Wrong event rejected (by organizer owning both)
    const wrongEvent = await request(app)
      .post('/api/v1/attendance/scan')
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ eventId: String(ev2._id), token });
    expect(wrongEvent.status).toBe(400);
    expect(wrongEvent.body.error.code).toBe('WRONG_EVENT');

    // Concurrent double-scan -> strictly 1 succeeds, 1 returns 409 ALREADY_CHECKED_IN
    const [scan1, scan2] = await Promise.all([
      request(app).post('/api/v1/attendance/scan').set('Cookie', volAssigned.cookies).set('X-CSRF-Token', volAssigned.csrfToken).send({ eventId: String(ev1._id), token }),
      request(app).post('/api/v1/attendance/scan').set('Cookie', volAssigned.cookies).set('X-CSRF-Token', volAssigned.csrfToken).send({ eventId: String(ev1._id), token }),
    ]);
    const statuses = [scan1.status, scan2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const attCount = await AttendanceRecord.countDocuments({ registrationId: regId });
    expect(attCount).toBe(1);
  });

  it('locks submitted evaluations, detects ties, resolves via tie-breaker, and sanitizes CSV exports', async () => {
    const org = await createAuthedAgent({ name: 'Org', email: 'o@vitap.test', password: 'Password1', role: 'organizer' });
    const judge = await createAuthedAgent({ name: 'Judge', email: 'j@vitap.test', password: 'Password1', role: 'judge' });
    const s1 = await createAuthedAgent({ name: '=HYPERLINK("evil")', email: 's1@vitap.test', password: 'Password1', role: 'student' });
    const s2 = await createAuthedAgent({ name: 'Bob Builder', email: 's2@vitap.test', password: 'Password1', role: 'student' });
    const cat = await createTestCategory();
    const ev = await createOpenEvent(org.user._id, cat._id, { maxCapacity: 10 });

    const r1 = await request(app).post(`/api/v1/events/${ev._id}/registrations`).set('Cookie', s1.cookies).set('X-CSRF-Token', s1.csrfToken).send({});
    const r2 = await request(app).post(`/api/v1/events/${ev._id}/registrations`).set('Cookie', s2.cookies).set('X-CSRF-Token', s2.csrfToken).send({});

    const critRes = await request(app)
      .put(`/api/v1/events/${ev._id}/criteria`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({
        criteria: [
          { name: 'Creativity', maxMarks: 50 },
          { name: 'Technical', maxMarks: 50 },
        ],
      });
    expect(critRes.status).toBe(200);
    const [cCreative, cTech] = critRes.body.data.criteria;

    await request(app)
      .post(`/api/v1/events/${ev._id}/judges`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ userId: String(judge.user._id) });

    // Submit identical total (80), s2 stronger in Technical (45 vs 35)
    const eval1 = await request(app)
      .put(`/api/v1/judge/events/${ev._id}/evaluations/${r1.body.data.registration._id}`)
      .set('Cookie', judge.cookies)
      .set('X-CSRF-Token', judge.csrfToken)
      .send({
        scores: [
          { criterionId: cCreative._id, score: 45 },
          { criterionId: cTech._id, score: 35 },
        ],
        submit: true,
      });
    expect(eval1.status).toBe(200);
    expect(eval1.body.data.totalScore).toBe(80);

    // Locked edit rejected
    const editLocked = await request(app)
      .put(`/api/v1/judge/events/${ev._id}/evaluations/${r1.body.data.registration._id}`)
      .set('Cookie', judge.cookies)
      .set('X-CSRF-Token', judge.csrfToken)
      .send({
        scores: [
          { criterionId: cCreative._id, score: 50 },
          { criterionId: cTech._id, score: 50 },
        ],
        submit: true,
      });
    expect(editLocked.status).toBe(409);

    await request(app)
      .put(`/api/v1/judge/events/${ev._id}/evaluations/${r2.body.data.registration._id}`)
      .set('Cookie', judge.cookies)
      .set('X-CSRF-Token', judge.csrfToken)
      .send({
        scores: [
          { criterionId: cCreative._id, score: 35 },
          { criterionId: cTech._id, score: 45 },
        ],
        submit: true,
      });

    // Without tie-breaker, publish must block with UNRESOLVED_TIES
    const pubBlocked = await request(app)
      .post(`/api/v1/events/${ev._id}/results/publish`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ acknowledgeJointRanks: false });
    expect(pubBlocked.status).toBe(409);
    expect(pubBlocked.body.error.code).toBe('UNRESOLVED_TIES');

    // Configure Technical as tie-breaker -> Bob wins rank 1!
    await request(app)
      .put(`/api/v1/events/${ev._id}/tie-breaker`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ tieBreakerCriterionIds: [cTech._id] });

    const pubOk = await request(app)
      .post(`/api/v1/events/${ev._id}/results/publish`)
      .set('Cookie', org.cookies)
      .set('X-CSRF-Token', org.csrfToken)
      .send({ acknowledgeJointRanks: false });
    expect(pubOk.status).toBe(200);
    expect(pubOk.body.data.hasUnresolvedTies).toBe(false);
    expect(pubOk.body.data.entries[0].displayName).toBe('Bob Builder');
    expect(pubOk.body.data.entries[0].rank).toBe(1);
    expect(pubOk.body.data.entries[1].rank).toBe(2);

    // CSV formula-injection neutralization
    const csvRes = await request(app)
      .get(`/api/v1/events/${ev._id}/export/registrations.csv`)
      .set('Cookie', org.cookies);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("'=HYPERLINK");
  });
});
