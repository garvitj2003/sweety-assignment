import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function toUtcDateOnly(date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function buildSampleReadingsForUser(userId) {
  const now = new Date();
  const readings = [];

  // Seed today with 3 readings (so daily reminder job also has a <4 example)
  const today = toUtcDateOnly(now);
  const todayValues = [98, 134, 142];
  for (let i = 0; i < 3; i += 1) {
    readings.push({
      userId,
      readingDate: today,
      slot: SLOTS[i],
      value: todayValues[i],
    });
  }

  // Seed several days earlier in the current month
  const currentDay = now.getDate();
  for (let d = 1; d < currentDay; d += 3) {
    const dt = new Date(Date.UTC(now.getFullYear(), now.getMonth(), d));
    const base = 95 + (d % 5) * 4;
    SLOTS.forEach((slot, idx) => {
      readings.push({
        userId,
        readingDate: dt,
        slot,
        value: base + idx * 14 + (d % 7),
      });
    });
  }

  // Seed previous month readings so Monthly report is populated
  const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
  const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const daysInPrevMonth = new Date(Date.UTC(prevYear, prevMonth + 1, 0)).getUTCDate();

  for (let d = 1; d <= daysInPrevMonth; d += 3) {
    const dt = new Date(Date.UTC(prevYear, prevMonth, d));
    const base = 92 + (d % 6) * 5;
    SLOTS.forEach((slot, idx) => {
      readings.push({
        userId,
        readingDate: dt,
        slot,
        value: base + idx * 15,
      });
    });
  }

  return readings;
}

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const demoPatient = await prisma.user.upsert({
    where: { email: 'demo@sweety.app' },
    update: {},
    create: {
      name: 'Demo Patient',
      email: 'demo@sweety.app',
      passwordHash,
      role: 'patient',
    },
  });

  const secondPatient = await prisma.user.upsert({
    where: { email: 'alex@sweety.app' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex@sweety.app',
      passwordHash,
      role: 'patient',
    },
  });

  const demoDoctor = await prisma.user.upsert({
    where: { email: 'doctor@sweety.app' },
    update: {},
    create: {
      name: 'Dr. Maya Lin',
      email: 'doctor@sweety.app',
      passwordHash,
      role: 'doctor',
    },
  });

  await prisma.doctorPatient.upsert({
    where: {
      doctorId_patientId: {
        doctorId: demoDoctor.id,
        patientId: demoPatient.id,
      },
    },
    update: {},
    create: {
      doctorId: demoDoctor.id,
      patientId: demoPatient.id,
    },
  });

  // Clear existing readings for demo users and re-insert cleanly
  await prisma.reading.deleteMany({
    where: { userId: { in: [demoPatient.id, secondPatient.id] } },
  });

  const demoReadings = buildSampleReadingsForUser(demoPatient.id);
  const alexReadings = buildSampleReadingsForUser(secondPatient.id).slice(0, 8);

  await prisma.reading.createMany({
    data: [...demoReadings, ...alexReadings],
    skipDuplicates: true,
  });

  console.log('Seeded Sweety database:');
  console.log('  Patient: demo@sweety.app / Password123!');
  console.log('  Patient 2: alex@sweety.app / Password123!');
  console.log('  Doctor: doctor@sweety.app / Password123!');
  console.log(`  Readings created: ${demoReadings.length + alexReadings.length}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
