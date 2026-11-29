import bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// In-memory store mocking PrismaClient for fast, zero-dependency tests
const state = {
  users: [],
  readings: [],
  doctorPatients: [],
  nextUserId: 1,
  nextReadingId: 1,
};

function resetState() {
  state.users = [];
  state.readings = [];
  state.doctorPatients = [];
  state.nextUserId = 1;
  state.nextReadingId = 1;
}

function selectFields(obj, select) {
  if (!select) return { ...obj };
  const out = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) out[k] = obj[k];
  }
  return out;
}

function matchesReadingWhere(r, where = {}) {
  if (where.id !== undefined && r.id !== where.id) return false;
  if (where.userId !== undefined && r.userId !== where.userId) return false;
  if (where.NOT?.id !== undefined && r.id === where.NOT.id) return false;
  if (where.readingDate !== undefined) {
    const rTime = r.readingDate.getTime();
    if (where.readingDate instanceof Date) {
      if (rTime !== where.readingDate.getTime()) return false;
    } else {
      if (where.readingDate.gte && rTime < where.readingDate.gte.getTime()) return false;
      if (where.readingDate.lte && rTime > where.readingDate.lte.getTime()) return false;
    }
  }
  return true;
}

const mockPrisma = {
  user: {
    findUnique: async ({ where, select }) => {
      const found = state.users.find((u) =>
        where.id !== undefined ? u.id === where.id : u.email === where.email
      );
      return found ? selectFields(found, select) : null;
    },
    findMany: async ({ where, select }) => {
      let list = state.users;
      if (where?.role) list = list.filter((u) => u.role === where.role);
      return list.map((u) => {
        const base = selectFields(u, select);
        if (select?.readings) {
          const rWhere = { userId: u.id, ...(select.readings.where || {}) };
          base.readings = state.readings.filter((r) => matchesReadingWhere(r, rWhere));
        }
        return base;
      });
    },
    create: async ({ data, select }) => {
      const user = {
        id: state.nextUserId++,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      state.users.push(user);
      return selectFields(user, select);
    },
  },
  reading: {
    count: async ({ where }) => state.readings.filter((r) => matchesReadingWhere(r, where)).length,
    findMany: async ({ where, orderBy, skip = 0, take }) => {
      let list = state.readings.filter((r) => matchesReadingWhere(r, where));
      if (orderBy) {
        list = [...list].sort((a, b) => {
          const da = a.readingDate.getTime();
          const db = b.readingDate.getTime();
          if (da !== db) return db - da;
          return b.id - a.id;
        });
      }
      if (take !== undefined) {
        list = list.slice(skip, skip + take);
      }
      return list.map((r) => ({ ...r }));
    },
    findUnique: async ({ where }) => {
      const found = state.readings.find((r) => r.id === where.id);
      return found ? { ...found } : null;
    },
    create: async ({ data }) => {
      const reading = {
        id: state.nextReadingId++,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      state.readings.push(reading);
      return { ...reading };
    },
    update: async ({ where, data }) => {
      const idx = state.readings.findIndex((r) => r.id === where.id);
      state.readings[idx] = { ...state.readings[idx], ...data, updatedAt: new Date() };
      return { ...state.readings[idx] };
    },
    delete: async ({ where }) => {
      const idx = state.readings.findIndex((r) => r.id === where.id);
      const [removed] = state.readings.splice(idx, 1);
      return removed;
    },
  },
  doctorPatient: {
    findMany: async ({ where }) => {
      return state.doctorPatients
        .filter((dp) => dp.doctorId === where.doctorId)
        .map((dp) => {
          const patient = state.users.find((u) => u.id === dp.patientId);
          return {
            ...dp,
            patient: patient
              ? { id: patient.id, name: patient.name, email: patient.email }
              : null,
          };
        });
    },
    findUnique: async ({ where }) => {
      const { doctorId, patientId } = where.doctorId_patientId;
      const dp = state.doctorPatients.find(
        (item) => item.doctorId === doctorId && item.patientId === patientId
      );
      if (!dp) return null;
      const patient = state.users.find((u) => u.id === dp.patientId);
      return {
        ...dp,
        patient: patient ? { id: patient.id, name: patient.name, email: patient.email } : null,
      };
    },
    create: async ({ data }) => {
      const dp = { ...data, assignedAt: new Date() };
      state.doctorPatients.push(dp);
      return dp;
    },
    delete: async ({ where }) => {
      const { doctorId, patientId } = where.doctorId_patientId;
      const idx = state.doctorPatients.findIndex(
        (item) => item.doctorId === doctorId && item.patientId === patientId
      );
      const [removed] = state.doctorPatients.splice(idx, 1);
      return removed;
    },
  },
};

vi.mock('../src/db/prisma.js', () => ({ default: mockPrisma }));

const { createApp } = await import('../src/app.js');
const { processDailyReminders } = await import('../src/jobs/reminderJob.js');
const { computeDateRanges } = await import('../src/services/reportService.js');

const app = createApp();

async function registerAndLogin(name, email, role = 'patient') {
  if (role === 'doctor') {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    await mockPrisma.user.create({
      data: { name, email, passwordHash, role: 'doctor' },
    });
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Password123!' });
    return { user: loginRes.body.user, token: loginRes.body.token };
  }
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'Password123!' });
  return { user: res.body.user, token: res.body.token };
}

describe('Sweety API', () => {
  beforeEach(() => {
    resetState();
  });

  describe('Authentication & Isolation', () => {
    it('registers a user with hashed password and logs in', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      });
      expect(reg.status).toBe(201);
      expect(reg.body.token).toBeTruthy();
      expect(reg.body.user.email).toBe('jane@example.com');
      expect(state.users[0].passwordHash).not.toBe('Password123!');

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      });
      expect(dup.status).toBe(409);

      const login = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'Password123!',
      });
      expect(login.status).toBe(200);
      expect(login.body.token).toBeTruthy();
    });

    it('ignores role on public register and always assigns patient role', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'doctor',
      });
      expect(reg.status).toBe(201);
      expect(reg.body.user.role).toBe('patient');
    });

    it('isolates readings between users', async () => {
      const userA = await registerAndLogin('User A', 'a@example.com');
      const userB = await registerAndLogin('User B', 'b@example.com');

      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 105 });
      expect(created.status).toBe(201);

      const listB = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${userB.token}`);
      expect(listB.status).toBe(200);
      expect(listB.body.readings).toHaveLength(0);

      const delB = await request(app)
        .delete(`/api/readings/${created.body.reading.id}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(delB.status).toBe(404);
    });
  });

  describe('Readings Validation & Pagination', () => {
    it('enforces all 5 validation rules with clear error messages', async () => {
      const { token } = await registerAndLogin('Patient', 'p@example.com');

      // 1. Value required
      const missingVal = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: '' });
      expect(missingVal.status).toBe(400);
      expect(missingVal.body.error).toBe('Please enter a glucose value.');

      // 2. Whole number between 40 and 600
      const lowVal = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 39 });
      expect(lowVal.status).toBe(400);
      expect(lowVal.body.error).toBe('Value must be between 40 and 600 mg/dl.');

      const decimalVal = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 110.5 });
      expect(decimalVal.status).toBe(400);
      expect(decimalVal.body.error).toBe('Value must be between 40 and 600 mg/dl.');

      // 3. Date cannot be in the future
      const futureDate = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2099-01-01', slot: 'Morning (fasting)', value: 110 });
      expect(futureDate.status).toBe(400);
      expect(futureDate.body.error).toBe('Date cannot be in the future.');

      // 4. Only one reading per slot per day
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'After lunch', value: 145 });

      const dupSlot = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'After lunch', value: 150 });
      expect(dupSlot.status).toBe(409);
      expect(dupSlot.body.error).toBe('You already have an After lunch reading for this date.');
    });

    it('enforces max 4 readings per day and supports pagination', async () => {
      const { user, token } = await registerAndLogin('Patient', 'p2@example.com');

      // Seed 4 readings on 2026-10-15 directly to test the >= 4 guard
      const slots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];
      for (const s of slots) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: '2026-10-15', slot: s, value: 120 });
      }

      // Add a 5th reading on another date for pagination test
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-14', slot: 'Morning (fasting)', value: 98 });

      const page1 = await request(app)
        .get('/api/readings?page=1&limit=2')
        .set('Authorization', `Bearer ${token}`);
      expect(page1.status).toBe(200);
      expect(page1.body.readings).toHaveLength(2);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });

      // Simulate 4 readings already existing with a non-matching slot check to verify 4-per-day cap
      state.readings.push({
        id: state.nextReadingId++,
        userId: user.id,
        readingDate: new Date(Date.UTC(2026, 9, 13)),
        slot: 'Custom1',
        value: 100,
      });
      for (let i = 2; i <= 4; i += 1) {
        state.readings.push({
          id: state.nextReadingId++,
          userId: user.id,
          readingDate: new Date(Date.UTC(2026, 9, 13)),
          slot: `Custom${i}`,
          value: 100,
        });
      }
      const fifth = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-13', slot: 'Morning (fasting)', value: 110 });
      expect(fifth.status).toBe(400);
      expect(fifth.body.error).toBe('You can add only 4 readings per day.');
    });

    it('validates future dates using the client IANA timezone rather than server UTC', async () => {
      const { token } = await registerAndLogin('TZ User', 'tz@example.com');

      // 2026-11-29T19:30:00Z is 2026-11-30 01:00 in Asia/Kolkata, but 2026-11-29 11:30 in America/Los_Angeles
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-29T19:30:00.000Z'));

      try {
        const istToday = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .set('X-Timezone', 'Asia/Kolkata')
          .send({ date: '2026-11-30', slot: 'Morning (fasting)', value: 98 });
        expect(istToday.status).toBe(201);

        const istFuture = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .set('X-Timezone', 'Asia/Kolkata')
          .send({ date: '2026-12-01', slot: 'Morning (fasting)', value: 98 });
        expect(istFuture.status).toBe(400);
        expect(istFuture.body.error).toBe('Date cannot be in the future.');

        const pstFuture = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .set('X-Timezone', 'America/Los_Angeles')
          .send({ date: '2026-11-30', slot: 'After breakfast', value: 115 });
        expect(pstFuture.status).toBe(400);
        expect(pstFuture.body.error).toBe('Date cannot be in the future.');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('Reports & Date Ranges', () => {
    it('computes daily, month-to-date, and previous-month ranges accurately', () => {
      expect(computeDateRanges('2026-10-15')).toEqual({
        daily: { start: '2026-10-15', end: '2026-10-15' },
        monthToDate: { start: '2026-10-01', end: '2026-10-15' },
        monthly: { start: '2026-09-01', end: '2026-09-30' },
      });

      // January rollover -> previous year December
      expect(computeDateRanges('2026-01-10')).toEqual({
        daily: { start: '2026-01-10', end: '2026-01-10' },
        monthToDate: { start: '2026-01-01', end: '2026-01-10' },
        monthly: { start: '2025-12-01', end: '2025-12-31' },
      });
    });

    it('returns rounded stats, daily readings list, and empty states', async () => {
      const { token } = await registerAndLogin('Patient', 'rep@example.com');

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 100 });
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot: 'After lunch', value: 145 });
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-02', slot: 'Morning (fasting)', value: 91 });

      const res = await request(app)
        .get('/api/reports?date=2026-10-15')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.daily.count).toBe(2);
      expect(res.body.daily.highest).toBe(145);
      expect(res.body.daily.lowest).toBe(100);
      expect(res.body.daily.average).toBe(122.5);
      expect(res.body.daily.readings).toHaveLength(2);

      // (100 + 145 + 91) / 3 = 112
      expect(res.body.monthToDate.count).toBe(3);
      expect(res.body.monthToDate.average).toBe(112);

      // No September readings -> empty state
      expect(res.body.monthly.count).toBe(0);
      expect(res.body.monthly.highest).toBeNull();
    });
  });

  describe('Doctor Role & BullMQ Reminder Job', () => {
    it('allows doctor to view assigned patient reports and blocks unassigned access', async () => {
      const patient = await registerAndLogin('Pat', 'pat@example.com', 'patient');
      const doctor = await registerAndLogin('Doc', 'doc@example.com', 'doctor');

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 108 });

      // Blocked before assignment
      const beforeAssign = await request(app)
        .get(`/api/doctor/patients/${patient.user.id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctor.token}`);
      expect(beforeAssign.status).toBe(403);

      // Assign patient
      const assign = await request(app)
        .post('/api/doctor/patients')
        .set('Authorization', `Bearer ${doctor.token}`)
        .send({ email: 'pat@example.com' });
      expect(assign.status).toBe(201);

      // Allowed after assignment
      const afterAssign = await request(app)
        .get(`/api/doctor/patients/${patient.user.id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctor.token}`);
      expect(afterAssign.status).toBe(200);
      expect(afterAssign.body.daily.highest).toBe(108);

      // Patient cannot access doctor endpoints
      const patientBlocked = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${patient.token}`);
      expect(patientBlocked.status).toBe(403);
    });

    it('logs reminders for patients with fewer than 4 readings today', async () => {
      await registerAndLogin('Under Four', 'under@example.com', 'patient');
      const summary = await processDailyReminders();
      expect(summary.totalPatients).toBe(1);
      expect(summary.remindersSent).toBe(1);
    });
  });
});
