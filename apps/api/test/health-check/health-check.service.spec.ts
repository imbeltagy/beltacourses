import { RedisService } from '@repo/backend/redis';
import type { CoursesPrismaService } from '../../src/courses/prisma/courses-prisma.service';
import type { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import type { PurchasesPrismaService } from '../../src/purchases/prisma/purchases-prisma.service';
import { LedgerFacade } from '../../src/ledger/ledger.facade';
import { HealthCheckService } from '../../src/health-check/health-check.service';

describe('HealthCheckService', () => {
  let service: HealthCheckService;
  let courses: { client: { $queryRaw: jest.Mock } };
  let redis: { ping: jest.Mock };
  let ledger: { isAvailable: jest.Mock };

  beforeEach(() => {
    const up = () => ({
      client: { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) },
    });
    courses = up();
    redis = { ping: jest.fn() };
    ledger = { isAvailable: jest.fn().mockResolvedValue(true) };
    service = new HealthCheckService(
      up() as unknown as IamPrismaService,
      courses as unknown as CoursesPrismaService,
      up() as unknown as PurchasesPrismaService,
      redis as unknown as RedisService,
      ledger as unknown as LedgerFacade,
    );
  });

  it('reports every service as running when reachable', async () => {
    redis.ping.mockResolvedValue(true);

    await expect(service.getStatus()).resolves.toEqual({
      postgres: 'running',
      redis: 'running',
      ledger: 'running',
    });
  });

  it('reports postgres as down when the database of one module is', async () => {
    courses.client.$queryRaw.mockRejectedValue(new Error('connection refused'));
    redis.ping.mockResolvedValue(true);

    await expect(service.getStatus()).resolves.toEqual({
      postgres: 'down',
      redis: 'running',
      ledger: 'running',
    });
  });

  it('reports redis as down when ping() is false', async () => {
    redis.ping.mockResolvedValue(false);

    await expect(service.getStatus()).resolves.toEqual({
      postgres: 'running',
      redis: 'down',
      ledger: 'running',
    });
  });

  it('reports the ledger as down when it is not available', async () => {
    prisma.client.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    redis.ping.mockResolvedValue(true);
    ledger.isAvailable.mockResolvedValue(false);

    await expect(service.getStatus()).resolves.toEqual({
      postgres: 'running',
      redis: 'running',
      ledger: 'down',
    });
  });
});
