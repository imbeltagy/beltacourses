import { Injectable } from '@nestjs/common';
import { RedisService } from '@repo/backend/redis';
import {
  EMAIL_CONFIRMATION_COOLDOWN_KEY_PREFIX,
  EMAIL_CONFIRMATION_KEY_PREFIX,
} from '../../constants/email-confirmation.constants';
import type { EmailConfirmation } from '../../types/email-confirmation.types';

/** Talks to Redis and nothing else. Policy lives in `EmailConfirmationService`. */
@Injectable()
export class EmailConfirmationRepository {
  constructor(private readonly redis: RedisService) {}

  static tokenKey(hashedToken: string): string {
    return `${EMAIL_CONFIRMATION_KEY_PREFIX}${hashedToken}`;
  }

  static cooldownKey(userId: string): string {
    return `${EMAIL_CONFIRMATION_COOLDOWN_KEY_PREFIX}${userId}`;
  }

  async save(
    hashedToken: string,
    confirmation: EmailConfirmation,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.client.set(
      EmailConfirmationRepository.tokenKey(hashedToken),
      JSON.stringify(confirmation),
      'EX',
      ttlSeconds,
    );
  }

  async find(hashedToken: string): Promise<EmailConfirmation | null> {
    const raw = await this.redis.client.get(
      EmailConfirmationRepository.tokenKey(hashedToken),
    );
    return raw ? (JSON.parse(raw) as EmailConfirmation) : null;
  }

  /** False when a cooldown is already running. */
  async startCooldown(userId: string, ttlSeconds: number): Promise<boolean> {
    const result = await this.redis.client.set(
      EmailConfirmationRepository.cooldownKey(userId),
      '1',
      'EX',
      ttlSeconds,
      'NX',
    );
    return result === 'OK';
  }
}
