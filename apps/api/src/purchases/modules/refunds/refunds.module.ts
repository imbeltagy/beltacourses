import { Module } from '@nestjs/common';
import { CoursesModule } from '../../../courses/courses.module';
import { EmailModule } from '../../../email/email.module';
import { EventsModule } from '../../../events/events.module';
import { IamModule } from '../../../iam/iam.module';
import { PurchaseModule } from '../purchase/purchases.module';
import { RefundsRepository } from './refunds.repository';
import { RefundsService } from './refunds.service';

@Module({
  imports: [
    PurchaseModule,
    CoursesModule,
    IamModule,
    EmailModule,
    EventsModule,
  ],
  providers: [RefundsService, RefundsRepository],
  exports: [RefundsService],
})
export class RefundsModule {}
