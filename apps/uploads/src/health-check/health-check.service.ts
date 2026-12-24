import { Injectable } from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { RedisService } from '@repo/backend/redis';
import { HealthStatus, ServiceStatus } from './health-check.types';

@Injectable()
export class HealthCheckService {
  constructor(
    private readonly database: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  async getStatus(): Promise<HealthStatus> {
    const [postgres, redis] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
    ]);
    return { postgres, redis };
  }

  private async checkPostgres(): Promise<ServiceStatus> {
    try {
      await this.database.client.$queryRaw`SELECT 1`;
      return 'running';
    } catch {
      return 'down';
    }
  }

  private async checkRedis(): Promise<ServiceStatus> {
    return (await this.redis.ping()) ? 'running' : 'down';
  }
}
