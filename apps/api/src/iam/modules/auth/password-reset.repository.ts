import { Injectable } from '@nestjs/common';
import { RedisService } from '@repo/backend/redis';
import {
  PASSWORD_RESET_COOLDOWN_KEY_PREFIX,
  PASSWORD_RESET_KEY_PREFIX,
} from '../../constants/password-reset.constants';

/** Deletes KEYS[1] only while it still holds ARGV[1]. Returns 1 when it did. */
const CONSUME_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
return redis.call('DEL', KEYS[1])
`;

/** Talks to Redis and nothing else. Policy lives in `PasswordResetService`. */
@Injectable()
export class PasswordResetRepository {
  constructor(private readonly redis: RedisService) {}

  static tokenKey(userId: string): string {
    return `${PASSWORD_RESET_KEY_PREFIX}${userId}`;
  }

  static cooldownKey(userId: string): string {
    return `${PASSWORD_RESET_COOLDOWN_KEY_PREFIX}${userId}`;
  }

  /** Replaces the user's previous token, if any. */
  async saveJti(
    userId: string,
    jti: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.client.set(
      PasswordResetRepository.tokenKey(userId),
      jti,
      'EX',
      ttlSeconds,
    );
  }

  getJti(userId: string): Promise<string | null> {
    return this.redis.client.get(PasswordResetRepository.tokenKey(userId));
  }

  /** Atomic compare-and-delete. False when the jti was replaced or already used. */
  async consumeJti(userId: string, jti: string): Promise<boolean> {
    const result = await this.redis.client.eval(
      CONSUME_SCRIPT,
      1,
      PasswordResetRepository.tokenKey(userId),
      jti,
    );
    return result === 1;
  }

  async deleteJti(userId: string): Promise<void> {
    await this.redis.client.del(PasswordResetRepository.tokenKey(userId));
  }

  /** False when a cooldown is already running. */
  async startCooldown(userId: string, ttlSeconds: number): Promise<boolean> {
    const result = await this.redis.client.set(
      PasswordResetRepository.cooldownKey(userId),
      '1',
      'EX',
      ttlSeconds,
      'NX',
    );
    return result === 'OK';
  }
}
