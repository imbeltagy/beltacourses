import { Module } from '@nestjs/common';
import { AcademiesModule } from '../../../academies/academies.module';
import { CoursesModule } from '../../../courses/courses.module';
import { EventsModule } from '../../../events/events.module';
import { IamModule } from '../../../iam/iam.module';
import { PlatformFeesModule } from '../platform-fees/platform-fees.module';
import { PurchasesRepository } from './purchases.repository';
import { PurchasesService } from './purchases.service';

@Module({
  imports: [
    CoursesModule,
    AcademiesModule,
    IamModule,
    EventsModule,
    PlatformFeesModule,
  ],
  providers: [PurchasesService, PurchasesRepository],
  exports: [PurchasesService],
})
export class PurchaseModule {}
