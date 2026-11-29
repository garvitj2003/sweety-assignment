import Redis from 'ioredis';

let redisClient = null;
let redisReady = false;

export function getRedisClient() {
  if (process.env.ENABLE_REDIS === 'false' || process.env.NODE_ENV === 'test') {
    return null;
  }
  if (!redisClient) {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });
    redisClient.on('ready', () => {
      redisReady = true;
    });
    redisClient.on('error', () => {
      redisReady = false;
    });
    redisClient.connect().catch(() => {
      redisReady = false;
    });
  }
  return redisClient;
}

export async function getCachedReport(key) {
  const client = getRedisClient();
  if (!client || !redisReady) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setCachedReport(key, data, ttlSeconds = 300) {
  const client = getRedisClient();
  if (!client || !redisReady) return;
  try {
    await client.set(key, JSON.stringify(data), 'EX', ttlSeconds);
  } catch {
    // Graceful degradation if Redis is unavailable
  }
}

export async function invalidateUserReportCache(userId) {
  const client = getRedisClient();
  if (!client || !redisReady) return;
  try {
    const pattern = `reports:user:${userId}:*`;
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch {
    // Graceful degradation
  }
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit().catch(() => {});
    redisClient = null;
    redisReady = false;
  }
}
