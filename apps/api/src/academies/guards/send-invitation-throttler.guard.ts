import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerRequest } from '@nestjs/throttler';
import type { AuthorizedRequest } from '../../iam/types/auth.types';
import {
  SEND_INVITATION_THROTTLE_LIMIT,
  SEND_INVITATION_THROTTLE_TTL,
} from '../constants/academies.constants';

/** One limit per caller, shared by every route it is on. Runs after `AuthGuard`. */
@Injectable()
export class SendInvitationThrottlerGuard extends ThrottlerGuard {
  protected override handleRequest(
    request: ThrottlerRequest,
  ): Promise<boolean> {
    return super.handleRequest({
      ...request,
      limit: SEND_INVITATION_THROTTLE_LIMIT,
      ttl: SEND_INVITATION_THROTTLE_TTL,
      blockDuration: SEND_INVITATION_THROTTLE_TTL,
    });
  }

  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const { user } = req as unknown as AuthorizedRequest;
    if (!user) throw new Error('This guard needs a signed-in route');
    return Promise.resolve(user.id);
  }

  protected override generateKey(_: unknown, callerId: string): string {
    return `send-invitation:${callerId}`;
  }
}
