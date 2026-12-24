import type { RedisService } from '@repo/backend/redis';

/** False when the cooldown under `key` is already running. */
export async function startCooldown(
  client: RedisService['client'],
  key: string,
  ttlSeconds: number,
): Promise<boolean> {
  const result = await client.set(key, '1', 'EX', ttlSeconds, 'NX');
  return result === 'OK';
}
