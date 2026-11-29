import 'dotenv/config';
import app from './app.js';
import prisma from './db/prisma.js';
import { closeRedis, getRedisClient } from './services/cache.js';
import { startReminderWorker, stopReminderWorker } from './jobs/reminderJob.js';

const PORT = process.env.PORT || 3000;

getRedisClient();
startReminderWorker();

const server = app.listen(PORT, () => {
  console.log(`Sweety API listening on http://localhost:${PORT}`);
});

async function shutdown() {
  server.close(async () => {
    await stopReminderWorker();
    await closeRedis();
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
