import { Injectable } from '@nestjs/common';
import { CallerThrottlerGuard } from '../../iam/guards/caller-throttler.guard';
import {
  SEND_INVITATION_THROTTLE_LIMIT,
  SEND_INVITATION_THROTTLE_TTL,
} from '../constants/academies.constants';

@Injectable()
export class SendInvitationThrottlerGuard extends CallerThrottlerGuard {
  protected override readonly callerLimit = {
    name: 'send-invitation',
    limit: SEND_INVITATION_THROTTLE_LIMIT,
    ttl: SEND_INVITATION_THROTTLE_TTL,
  };
}
