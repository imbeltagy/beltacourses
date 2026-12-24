import { Injectable } from '@nestjs/common';
import { CallerThrottlerGuard } from '../../iam/guards/caller-throttler.guard';
import {
  UPLOAD_THROTTLE_LIMIT,
  UPLOAD_THROTTLE_TTL,
} from '../storage.constants';

@Injectable()
export class UploadThrottlerGuard extends CallerThrottlerGuard {
  protected override readonly callerLimit = {
    name: 'upload',
    limit: UPLOAD_THROTTLE_LIMIT,
    ttl: UPLOAD_THROTTLE_TTL,
  };
}
