import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPgAdapter } from '@repo/backend/prisma';
import { PrismaClient } from './generated/client';
import { COURSES_DATABASE_URL } from './courses-prisma.constants';

/** The database of this module. No other module reads it; the health check only pings it. */
@Injectable()
export class CoursesPrismaService implements OnModuleDestroy {
  readonly client = new PrismaClient({
    adapter: createPgAdapter('COURSES_DATABASE_URL', COURSES_DATABASE_URL),
  });

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
