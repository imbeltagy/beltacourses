import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { ThrottlerGuard, ThrottlerModule, seconds } from '@nestjs/throttler';
import { PrismaModule } from '@repo/backend/prisma';
import { AppExceptionFilter } from '@repo/backend/errors';
import { RedisModule } from '@repo/backend/redis';
import { HealthCheckModule } from './health-check/health-check.module';
import { EventsModule } from './events/events.module';
import { StorageModule } from './storage/storage.module';
import { IamModule } from './iam/iam.module';
import { AcademiesModule } from './academies/academies.module';
import { CoursesModule } from './courses/courses.module';
import { PurchasesModule } from './purchases/purchases.module';
import { EmailModule } from './email/email.module';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    ThrottlerModule.forRoot([{ ttl: seconds(60), limit: 100 }]),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    BullBoardModule.forRoot({
      route: '/queues',
      adapter: ExpressAdapter,
    }),
    HealthCheckModule,
    EventsModule,
    StorageModule,
    EmailModule,
    IamModule,
    AcademiesModule,
    CoursesModule,
    PurchasesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: AppExceptionFilter },
  ],
})
export class AppModule {}
