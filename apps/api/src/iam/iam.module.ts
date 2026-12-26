import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EmailModule } from '../email/email.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuthController } from './controllers/auth.controller';
import { GroupsController } from './controllers/groups.controller';
import { UsersController } from './controllers/users.controller';
import { GroupsModule } from './modules/groups/groups.module';
import { AcademyAccessResolver } from './access/academy-access.resolver';
import { ResourceAccessService } from './access/resource-access.service';
import { AuthGuard } from './guards/auth.guard';
import { IamFacade } from './iam.facade';
import { IamPrismaModule } from './prisma/iam-prisma.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [IamPrismaModule, AuthModule, UserModule, GroupsModule, EmailModule],
  controllers: [AuthController, UsersController, GroupsController],
  providers: [
    IamFacade,
    AcademyAccessResolver,
    ResourceAccessService,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [IamFacade, ResourceAccessService],
})
export class IamModule {}
