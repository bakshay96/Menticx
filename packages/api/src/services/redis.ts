import IORedis from 'ioredis';
import { validateEnv } from '../config/env';

let _client: IORedis | null = null;

export function getRedisClient(): IORedis {
  if (_client) return _client;

  const env = validateEnv();

  _client = new IORedis(env.REDIS_URL, {
    password: env.REDIS_PASSWORD,
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 5) return null; // stop retrying
      return Math.min(times * 200, 2000);
    },
    reconnectOnError(err) {
      console.error('[Redis] Error, reconnecting:', err.message);
      return true;
    },
  });

  _client.on('connect', () => console.log('[Redis] Connected'));
  _client.on('error', (err) => console.error('[Redis] Error:', err));

  return _client;
}

// Singleton exported for convenience
export const redisClient = new Proxy({} as IORedis, {
  get(_target, prop) {
    return (getRedisClient() as unknown as Record<string | symbol, unknown>)[prop];
  },
});
