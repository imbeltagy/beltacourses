import { Injectable } from '@nestjs/common';
import { RedisService } from '@repo/backend/redis';
import { SESSION_KEY_PREFIX } from './auth.constants';
import type { Session } from './auth.types';

/** Reads the sessions the API writes. */
@Injectable()
export class SessionReader {
  constructor(protected readonly redis: RedisService) {}

  static sessionKey(sid: string): string {
    return `${SESSION_KEY_PREFIX}${sid}`;
  }

  async get(sid: string): Promise<Session | null> {
    const raw = await this.redis.client.get(SessionReader.sessionKey(sid));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Session;
    } catch {
      return null;
    }
  }
}
