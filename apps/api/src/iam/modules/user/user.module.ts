import { Module } from '@nestjs/common';
import { EventsModule } from '../../../events/events.module';
import { StorageModule } from '../../../storage/storage.module';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

@Module({
  imports: [StorageModule, EventsModule],
  providers: [UserService, UserRepository],
  exports: [UserService],
})
export class UserModule {}
