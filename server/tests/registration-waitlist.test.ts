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
import { AuditLog, Event, Registration, WaitlistEntry } from '../src/models';

describe('Events, Concurrent Capacity, Teams & Smart Waitlist Engine', () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it('prevents organizer from modifying another organizer event and enforces FSM', async () => {
    const org1 = await createAuthedAgent({ name: 'Org 1', email: 'o1@vitap.test', password: 'Password1', role: 'organizer' });
    const org2 = await createAuthedAgent({ name: 'Org 2', email: 'o2@vitap.test', password: 'Password1', role: 'organizer' });
    const cat = await createTestCategory();

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Cookie', org1.cookies)
      .set('X-CSRF-Token', org1.csrfToken)
      .send({
        title: 'Secure Event 2027',
        description: 'Testing ownership isolation and status state machine.',
        categoryId: String(cat._id),
        eventDate: new Date(Date.now() + 10 * 86400 * 1000).toISOString(),
        startTime: '10:00',
        endTime: '14:00',
        venue: 'Hall A',
        regOpensAt: new Date(Date.now() - 86400 * 1000).toISOString(),
        regClosesAt: new Date(Date.now() + 8 * 86400 * 1000).toISOString(),
        maxCapacity: 10,
        participationType: 'individual',
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data._id;

    // Org 2 blocked
    const hijack = await request(app)
      .patch(`/api/v1/events/${eventId}`)
      .set('Cookie', org2.cookies)
      .set('X-CSRF-Token', org2.csrfToken)
      .send({ title: 'Hijacked' });
    expect(hijack.status).toBe(403);

    // Invalid jump: draft -> completed
    const badTransition = await request(app)
      .patch(`/api/v1/events/${eventId}/status`)
      .set('Cookie', org1.cookies)
      .set('X-CSRF-Token', org1.csrfToken)
      .send({ status: 'completed' });
    expect(badTransition.status).toBe(400);
    expect(badTransition.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('enforces strict atomic capacity under concurrent registrations & rejects duplicates', async () => {
    const org = await createAuthedAgent({ name: 'Org', email: 'o@vitap.test', password: 'Password1', role: 'organizer' });
    const cat = await createTestCategory();
    const event = await createOpenEvent(org.user._id, cat._id, { maxCapacity: 3 });

    const students = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        createAuthedAgent({ name: `S${i}`, email: `s${i}@vitap.test`, password: 'Password1', role: 'student' })
      )
    );

    const results = await Promise.all(
      students.map((st) =>
        request(app)
          .post(`/api/v1/events/${event._id}/registrations`)
          .set('Cookie', st.cookies)
          .set('X-CSRF-Token', st.csrfToken)
          .send({})
      )
    );

    const confirmed = results.filter((r) => r.body.data?.registration?.status === 'confirmed');
    const waitlisted = results.filter((r) => r.body.data?.registration?.status === 'waitlisted');

    expect(confirmed.length).toBe(3);
    expect(waitlisted.length).toBe(5);

    const refreshed = await Event.findById(event._id);
    expect(refreshed?.confirmedSeats).toBe(3);
    expect(refreshed?.status).toBe('full');

    // Duplicate registration rejected
    const dupRes = await request(app)
      .post(`/api/v1/events/${event._id}/registrations`)
      .set('Cookie', students[0].cookies)
      .set('X-CSRF-Token', students[0].csrfToken)
      .send({});
    expect(dupRes.status).toBe(409);
  });

  it('handles cancellation -> automatic waitlist offer -> accept & expiry promotion', async () => {
    const org = await createAuthedAgent({ name: 'Org', email: 'o@vitap.test', password: 'Password1', role: 'organizer' });
    const cat = await createTestCategory();
    const event = await createOpenEvent(org.user._id, cat._id, { maxCapacity: 1 });

    const s1 = await createAuthedAgent({ name: 'S1', email: 's1@vitap.test', password: 'Password1', role: 'student' });
    const s2 = await createAuthedAgent({ name: 'S2', email: 's2@vitap.test', password: 'Password1', role: 'student' });
    const s3 = await createAuthedAgent({ name: 'S3', email: 's3@vitap.test', password: 'Password1', role: 'student' });

    const r1 = await request(app).post(`/api/v1/events/${event._id}/registrations`).set('Cookie', s1.cookies).set('X-CSRF-Token', s1.csrfToken).send({});
    expect(r1.body.data.registration.status).toBe('confirmed');

    const r2 = await request(app).post(`/api/v1/events/${event._id}/registrations`).set('Cookie', s2.cookies).set('X-CSRF-Token', s2.csrfToken).send({});
    expect(r2.body.data.registration.status).toBe('waitlisted');

    const r3 = await request(app).post(`/api/v1/events/${event._id}/registrations`).set('Cookie', s3.cookies).set('X-CSRF-Token', s3.csrfToken).send({});
    expect(r3.body.data.registration.status).toBe('waitlisted');

    // S1 cancels -> S2 receives active offer holding the 1 seat
    const cancelRes = await request(app)
      .post(`/api/v1/registrations/${r1.body.data.registration._id}/cancel`)
      .set('Cookie', s1.cookies)
      .set('X-CSRF-Token', s1.csrfToken)
      .send({ reason: 'Exam clash' });
    expect(cancelRes.status).toBe(200);

    const w2Offered = await WaitlistEntry.findById(r2.body.data.waitlistEntry._id);
    expect(w2Offered?.status).toBe('offered');

    // Simulate S2 offer expiry in DB -> reading waitlist lazily expires S2 and promotes S3!
    await WaitlistEntry.updateOne({ _id: w2Offered!._id }, { $set: { offerExpiresAt: new Date(Date.now() - 60000) } });

    const wlRes = await request(app).get(`/api/v1/events/${event._id}/waitlist`).set('Cookie', org.cookies);
    expect(wlRes.status).toBe(200);
    const w2Expired = await WaitlistEntry.findById(r2.body.data.waitlistEntry._id);
    const w3Offered = await WaitlistEntry.findById(r3.body.data.waitlistEntry._id);
    expect(w2Expired?.status).toBe('expired');
    expect(w3Offered?.status).toBe('offered');

    // S3 accepts offer -> confirmed + QR pass ready!
    const acceptRes = await request(app)
      .post(`/api/v1/waitlist/${w3Offered!._id}/accept`)
      .set('Cookie', s3.cookies)
      .set('X-CSRF-Token', s3.csrfToken);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.registration.status).toBe('confirmed');

    const auditExists = await AuditLog.exists({ action: 'waitlist.offer_accepted', eventId: event._id });
    expect(auditExists).toBeTruthy();
  });

  it('prevents splitting teams and blocks joining two active teams in the same event', async () => {
    const org = await createAuthedAgent({ name: 'Org', email: 'o@vitap.test', password: 'Password1', role: 'organizer' });
    const cat = await createTestCategory('Hackathon');
    const event = await createOpenEvent(org.user._id, cat._id, {
      participationType: 'team',
      capacityUnit: 'PARTICIPANT',
      maxCapacity: 3,
      minTeamSize: 2,
      maxTeamSize: 3,
      waitlistPolicy: 'skip_to_fit',
    });

    const users = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        createAuthedAgent({ name: `U${i}`, email: `u${i}@vitap.test`, password: 'Password1', role: 'student' })
      )
    );

    // Team A: 2 members -> fills 2 of 3 seats
    const tA = await request(app).post(`/api/v1/events/${event._id}/teams`).set('Cookie', users[0].cookies).set('X-CSRF-Token', users[0].csrfToken).send({ name: 'Team Alpha' });
    const codeA = tA.body.data.team.inviteCode;
    await request(app).post('/api/v1/teams/join').set('Cookie', users[1].cookies).set('X-CSRF-Token', users[1].csrfToken).send({ inviteCode: codeA });

    // User 1 tries to create a second team -> blocked
    const dupTeam = await request(app).post(`/api/v1/events/${event._id}/teams`).set('Cookie', users[1].cookies).set('X-CSRF-Token', users[1].csrfToken).send({ name: 'Sneaky Team' });
    expect(dupTeam.status).toBe(409);

    const regA = await request(app).post(`/api/v1/events/${event._id}/registrations`).set('Cookie', users[0].cookies).set('X-CSRF-Token', users[0].csrfToken).send({ teamId: tA.body.data.team._id });
    expect(regA.body.data.registration.status).toBe('confirmed');
    expect(regA.body.data.registration.seatCount).toBe(2);

    // Team B: 2 members -> only 1 seat left -> waitlisted intact (never split!)
    const tB = await request(app).post(`/api/v1/events/${event._id}/teams`).set('Cookie', users[2].cookies).set('X-CSRF-Token', users[2].csrfToken).send({ name: 'Team Beta' });
    await request(app).post('/api/v1/teams/join').set('Cookie', users[3].cookies).set('X-CSRF-Token', users[3].csrfToken).send({ inviteCode: tB.body.data.team.inviteCode });

    const regB = await request(app).post(`/api/v1/events/${event._id}/registrations`).set('Cookie', users[2].cookies).set('X-CSRF-Token', users[2].csrfToken).send({ teamId: tB.body.data.team._id });
    expect(regB.body.data.registration.status).toBe('waitlisted');
    expect(regB.body.data.registration.seatCount).toBe(2);

    const dbEvent = await Event.findById(event._id);
    expect(dbEvent?.confirmedSeats).toBe(2); // Team Beta was NOT split into 1 confirmed + 1 waiting!
    const totalRegs = await Registration.countDocuments({ eventId: event._id });
    expect(totalRegs).toBe(2);
  });
});
