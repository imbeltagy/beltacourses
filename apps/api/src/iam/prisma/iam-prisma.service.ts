import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPgAdapter } from '@repo/backend/prisma';
import { PrismaClient } from './generated/client';
import { IAM_DATABASE_URL } from './iam-prisma.constants';

/** The database of this module. No other module reads it; the health check only pings it. */
@Injectable()
export class IamPrismaService implements OnModuleDestroy {
  readonly client = new PrismaClient({
    adapter: createPgAdapter('IAM_DATABASE_URL', IAM_DATABASE_URL),
  });

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
