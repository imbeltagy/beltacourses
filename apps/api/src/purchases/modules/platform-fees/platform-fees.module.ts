import { Module } from '@nestjs/common';
import { PlatformFeesRepository } from './platform-fees.repository';
import { PlatformFeesService } from './platform-fees.service';

@Module({
  providers: [PlatformFeesService, PlatformFeesRepository],
  exports: [PlatformFeesService],
})
export class PlatformFeesModule {}
