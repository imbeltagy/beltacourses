import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { randomUUID } from 'node:crypto';
import { PASSWORD_RESET_COOLDOWN_SECONDS } from '../../constants/password-reset.constants';
import type {
  PasswordResetClaims,
  TokenSubject,
} from '../../types/token.types';
import { TokensUtil } from '../../utils/tokens.util';
import { PasswordResetRepository } from './password-reset.repository';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokensUtil: TokensUtil,
    private readonly passwordResetRepository: PasswordResetRepository,
  ) {}

  /** Cancels any token issued to the user before. */
  async issueToken(
    user: Pick<TokenSubject, 'id' | 'email' | 'role'>,
    ttlSeconds: number,
  ): Promise<string> {
    const jti = randomUUID();
    const token = this.tokensUtil.signPasswordReset(user, jti, ttlSeconds);
    await this.passwordResetRepository.saveJti(user.id, jti, ttlSeconds);
    return token;
  }

  verifyToken(token: string): PasswordResetClaims {
    return this.tokensUtil.verifyPasswordReset(token);
  }

  /** Throws when the token was used or replaced. Does not use it up. */
  async assertUsable(claims: PasswordResetClaims): Promise<void> {
    const latest = await this.passwordResetRepository.getJti(claims.sub);
    if (latest !== claims.jti) {
      throw new AppException(ErrorCode.INVALID_RESET_TOKEN);
    }
  }

  /** Uses the token up. Of two parallel calls exactly one succeeds. */
  async consume(claims: PasswordResetClaims): Promise<void> {
    const consumed = await this.passwordResetRepository.consumeJti(
      claims.sub,
      claims.jti,
    );
    if (!consumed) throw new AppException(ErrorCode.INVALID_RESET_TOKEN);
  }

  /** Makes any link already emailed to the user useless. */
  cancelToken(userId: string): Promise<void> {
    return this.passwordResetRepository.deleteJti(userId);
  }

  /** False when the user was already emailed within the cooldown. */
  startEmailCooldown(userId: string): Promise<boolean> {
    return this.passwordResetRepository.startCooldown(
      userId,
      PASSWORD_RESET_COOLDOWN_SECONDS,
    );
  }
}
