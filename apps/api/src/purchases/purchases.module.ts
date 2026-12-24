import { Module } from '@nestjs/common';
import { PlatformFeesController } from './controllers/platform-fees.controller';
import { PlatformFeesModule } from './modules/platform-fees/platform-fees.module';

@Module({
  imports: [PlatformFeesModule],
  controllers: [PlatformFeesController],
})
export class PurchasesModule {}
