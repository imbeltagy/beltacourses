import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPgAdapter } from '@repo/backend/prisma';
import { PrismaClient } from '../../generated/prisma/client';
import { UPLOADS_DATABASE_URL } from './database.constants';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly client = new PrismaClient({
    adapter: createPgAdapter('UPLOADS_DATABASE_URL', UPLOADS_DATABASE_URL),
  });

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
