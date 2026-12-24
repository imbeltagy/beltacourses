import { applyDecorators, SetMetadata } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { AuthOptions } from './auth.types';

export const AUTH_OPTIONS_KEY = 'uploads:auth-options';

/** Every route says who may call it. */
export function Auth(options: AuthOptions) {
  const metadata = SetMetadata(AUTH_OPTIONS_KEY, options);
  if (options.caller === 'anyone') return metadata;

  return applyDecorators(
    metadata,
    ApiBearerAuth(options.caller === 'api' ? 'app-token' : 'access-token'),
    ApiUnauthorizedResponse({
      type: ErrorResponseDto,
      description:
        options.caller === 'api'
          ? 'Missing, invalid or expired app token.'
          : 'Missing, invalid or expired access token, or the session was revoked.',
    }),
    ...(options.caller === 'user'
      ? [
          ApiForbiddenResponse({
            type: ErrorResponseDto,
            description:
              '`FORBIDDEN` for a role that may not, or `EMAIL_NOT_CONFIRMED`.',
          }),
        ]
      : []),
  );
}
