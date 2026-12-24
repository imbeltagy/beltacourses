import { Module } from '@nestjs/common';
import { EmailModule } from '../../../email/email.module';
import { AcademyMembersRepository } from './academy-members.repository';
import { AcademyMembersService } from './academy-members.service';

@Module({
  imports: [EmailModule],
  providers: [AcademyMembersService, AcademyMembersRepository],
  exports: [AcademyMembersService],
})
export class MembersModule {}
