import { Queue, Worker } from 'bullmq';
import prisma from '../db/prisma.js';
import { getTodayDateString, toUtcDate } from '../services/readingValidation.js';

const QUEUE_NAME = 'daily-glucose-reminders';

let reminderQueue = null;
let reminderWorker = null;

function getRedisConnection() {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  const parsed = new URL(url);
  return {
    host: parsed.hostname || 'localhost',
    port: Number(parsed.port || 6379),
    password: parsed.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export async function processDailyReminders() {
  const todayStr = getTodayDateString();
  const todayDate = toUtcDate(todayStr);

  const patients = await prisma.user.findMany({
    where: { role: 'patient' },
    select: {
      id: true,
      name: true,
      email: true,
      readings: {
        where: { readingDate: todayDate },
        select: { id: true },
      },
    },
  });

  const reminders = [];
  for (const patient of patients) {
    const count = patient.readings.length;
    if (count < 4) {
      const msg = `[Reminder] ${todayStr}: ${patient.name} (${patient.email}) has ${count}/4 readings logged today.`;
      console.log(msg);
      reminders.push({
        userId: patient.id,
        name: patient.name,
        email: patient.email,
        count,
        date: todayStr,
      });
    }
  }
  return { date: todayStr, totalPatients: patients.length, remindersSent: reminders.length, reminders };
}

export async function startReminderWorker() {
  if (process.env.ENABLE_BULLMQ === 'false' || process.env.NODE_ENV === 'test') {
    return;
  }

  try {
    const connection = getRedisConnection();
    reminderQueue = new Queue(QUEUE_NAME, { connection });

    reminderWorker = new Worker(
      QUEUE_NAME,
      async () => processDailyReminders(),
      { connection }
    );

    reminderWorker.on('failed', (job, err) => {
      console.error(`[BullMQ] Job ${job?.id} failed:`, err.message);
    });

    // Schedule daily reminder check at 20:00
    await reminderQueue.upsertJobScheduler(
      'daily-reminder-schedule',
      { pattern: '0 20 * * *' },
      { name: 'check-daily-readings', data: {} }
    );
  } catch (err) {
    console.warn('[BullMQ] Could not initialize reminder worker:', err.message);
  }
}

export async function triggerReminderCheckNow() {
  if (reminderQueue) {
    const job = await reminderQueue.add('manual-reminder-check', {});
    return { queued: true, jobId: job.id };
  }
  // Fallback if Redis/BullMQ is disabled in local dev
  const result = await processDailyReminders();
  return { queued: false, result };
}

export async function stopReminderWorker() {
  if (reminderWorker) {
    await reminderWorker.close().catch(() => {});
    reminderWorker = null;
  }
  if (reminderQueue) {
    await reminderQueue.close().catch(() => {});
    reminderQueue = null;
  }
}
