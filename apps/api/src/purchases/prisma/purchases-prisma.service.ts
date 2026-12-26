import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPgAdapter } from '@repo/backend/prisma';
import { PrismaClient } from './generated/client';
import { PURCHASES_DATABASE_URL } from './purchases-prisma.constants';

/** The database of this module. No other module reads it; the health check only pings it. */
@Injectable()
export class PurchasesPrismaService implements OnModuleDestroy {
  readonly client = new PrismaClient({
    adapter: createPgAdapter('PURCHASES_DATABASE_URL', PURCHASES_DATABASE_URL),
  });

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
