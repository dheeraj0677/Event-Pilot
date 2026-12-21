import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createApp } from '../src/app';
import { User, Category, Event, Judge, Volunteer } from '../src/models';
import bcrypt from 'bcryptjs';

let replSet: MongoMemoryReplSet | null = null;
export const app = createApp();

export async function startTestDB() {
  if (mongoose.connection.readyState === 1) return;

  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    const dbName = mongoose.connection.name.toLowerCase();
    if (!dbName.includes('test')) {
      await mongoose.disconnect();
      throw new Error(
        `Safety guard: TEST_MONGODB_URI database name ("${dbName}") must include "test" to avoid clearing real data.`
      );
    }
    return;
  }

  if (!replSet) {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    const uri = replSet.getUri('eventpilot_test');
    await mongoose.connect(uri);
  }
}

export async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function stopTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
}

export function extractCookiesAndCsrf(res: request.Response): { cookies: string[]; csrfToken: string } {
  const setCookie = (res.headers['set-cookie'] || []) as string[];
  let csrfToken = '';
  const pairs: string[] = [];
  for (const c of setCookie) {
    const kv = c.split(';')[0];
    pairs.push(kv);
    if (kv.startsWith('ep_csrf=')) {
      csrfToken = kv.slice('ep_csrf='.length);
    }
  }
  return { cookies: pairs, csrfToken };
}

export async function createAuthedAgent(user: {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'organizer' | 'student' | 'judge' | 'volunteer';
}) {
  const passwordHash = await bcrypt.hash(user.password, 6);
  const doc = await User.create({
    name: user.name,
    email: user.email,
    passwordHash,
    role: user.role,
    status: 'active',
  });
  if (user.role === 'judge') {
    await Judge.create({ userId: doc._id, affiliation: 'VIT-AP', expertise: ['Tech'], isActive: true });
  }
  if (user.role === 'volunteer') {
    await Volunteer.create({ userId: doc._id, department: 'CSE', skills: ['QR'], isActive: true });
  }

  const loginRes = await request(app).post('/api/v1/auth/login').send({
    email: user.email,
    password: user.password,
  });
  const { cookies, csrfToken } = extractCookiesAndCsrf(loginRes);
  return { user: doc, cookies, csrfToken };
}

export async function createTestCategory(name = 'Coding Contest') {
  return Category.create({ name, slug: name.toLowerCase().replace(/\s+/g, '-'), isActive: true });
}

export async function createOpenEvent(
  organizerId: mongoose.Types.ObjectId,
  categoryId: mongoose.Types.ObjectId,
  overrides: Record<string, unknown> = {}
) {
  const now = Date.now();
  return Event.create({
    title: 'Test Event',
    slug: `test-event-${Math.random().toString(36).slice(2, 8)}`,
    description: 'Comprehensive automated test event description.',
    categoryId,
    organizerId,
    eventDate: new Date(now + 7 * 86400 * 1000),
    startTime: '09:00',
    endTime: '17:00',
    venue: 'Auditorium',
    regOpensAt: new Date(now - 86400 * 1000),
    regClosesAt: new Date(now + 5 * 86400 * 1000),
    maxCapacity: 3,
    capacityUnit: 'PARTICIPANT',
    participationType: 'individual',
    status: 'registration_open',
    ...overrides,
  });
}
