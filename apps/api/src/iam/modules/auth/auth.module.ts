import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { EmailConfirmationRepository } from './email-confirmation.repository';
import { EmailConfirmationService } from './email-confirmation.service';
import { PasswordResetRepository } from './password-reset.repository';
import { PasswordResetService } from './password-reset.service';
import { PasswordService } from './password.service';
import { SessionRepository } from './session.repository';
import { SessionService } from './session.service';
import { TokensUtil } from '../../utils/tokens.util';

@Module({
  providers: [
    AuthService,
    PasswordService,
    PasswordResetService,
    PasswordResetRepository,
    EmailConfirmationService,
    EmailConfirmationRepository,
    TokensUtil,
    SessionService,
    SessionRepository,
  ],
  exports: [
    AuthService,
    SessionService,
    TokensUtil,
    PasswordService,
    PasswordResetService,
    EmailConfirmationService,
  ],
})
export class AuthModule {}
