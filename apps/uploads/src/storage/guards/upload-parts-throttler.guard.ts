import { Injectable } from '@nestjs/common';
import { CallerThrottlerGuard } from '@repo/backend/throttling';
import {
  UPLOAD_PARTS_THROTTLE_LIMIT,
  UPLOAD_THROTTLE_TTL,
} from '../storage.constants';

@Injectable()
export class UploadPartsThrottlerGuard extends CallerThrottlerGuard {
  protected override readonly callerLimit = {
    name: 'upload-parts',
    limit: UPLOAD_PARTS_THROTTLE_LIMIT,
    ttl: UPLOAD_THROTTLE_TTL,
  };
}
