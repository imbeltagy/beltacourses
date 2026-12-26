import { Injectable } from '@nestjs/common';
import { RedisService } from '@repo/backend/redis';
import { CoursesPrismaService } from '../courses/prisma/courses-prisma.service';
import { IamPrismaService } from '../iam/prisma/iam-prisma.service';
import { PurchasesPrismaService } from '../purchases/prisma/purchases-prisma.service';
import { HealthStatus, ServiceStatus } from './health-check.types';

@Injectable()
export class HealthCheckService {
  constructor(
    private readonly iam: IamPrismaService,
    private readonly courses: CoursesPrismaService,
    private readonly purchases: PurchasesPrismaService,
    private readonly redis: RedisService,
  ) {}

  async getStatus(): Promise<HealthStatus> {
    const [postgres, redis] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
    ]);
    return { postgres, redis };
  }

  /** `down` when the database of any module is. */
  private async checkPostgres(): Promise<ServiceStatus> {
    try {
      await Promise.all(
        [this.iam, this.courses, this.purchases].map(
          ({ client }) => client.$queryRaw`SELECT 1`,
        ),
      );
      return 'running';
    } catch {
      return 'down';
    }
  }

  private async checkRedis(): Promise<ServiceStatus> {
    return (await this.redis.ping()) ? 'running' : 'down';
  }
}
