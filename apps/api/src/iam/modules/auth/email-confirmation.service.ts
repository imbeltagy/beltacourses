import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { User } from '../../prisma/generated/client';
import { createHash, randomBytes } from 'node:crypto';
import {
  EMAIL_CONFIRMATION_COOLDOWN_SECONDS,
  EMAIL_CONFIRMATION_TOKEN_BYTES,
  EMAIL_CONFIRMATION_TOKEN_TTL_SECONDS,
} from '../../constants/email-confirmation.constants';
import type { EmailConfirmation } from '../../types/email-confirmation.types';
import { EmailConfirmationRepository } from './email-confirmation.repository';

@Injectable()
export class EmailConfirmationService {
  constructor(
    private readonly emailConfirmationRepository: EmailConfirmationRepository,
  ) {}

  /** Tokens issued to the user before stay valid. */
  async issueToken(user: Pick<User, 'id' | 'email'>): Promise<string> {
    const token = randomBytes(EMAIL_CONFIRMATION_TOKEN_BYTES).toString(
      'base64url',
    );
    await this.emailConfirmationRepository.save(
      this.hash(token),
      { userId: user.id, email: user.email },
      EMAIL_CONFIRMATION_TOKEN_TTL_SECONDS,
    );
    return token;
  }

  /** Throws when the token is unknown or expired. Does not use it up. */
  async verifyToken(token: string): Promise<EmailConfirmation> {
    const confirmation = await this.emailConfirmationRepository.find(
      this.hash(token),
    );
    if (!confirmation) {
      throw new AppException(ErrorCode.INVALID_CONFIRMATION_TOKEN);
    }
    return confirmation;
  }

  /** False when the user was already emailed within the cooldown. */
  startEmailCooldown(userId: string): Promise<boolean> {
    return this.emailConfirmationRepository.startCooldown(
      userId,
      EMAIL_CONFIRMATION_COOLDOWN_SECONDS,
    );
  }

  /** Lets the user ask again at once, for when no email went out. */
  clearEmailCooldown(userId: string): Promise<void> {
    return this.emailConfirmationRepository.clearCooldown(userId);
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('base64url');
  }
}
