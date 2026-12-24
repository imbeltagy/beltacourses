import { applyDecorators, SetMetadata } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { AUTH_OPTIONS_KEY } from '../constants/auth.constants';
import type { AuthOptions } from '../types/auth.types';

export type { AuthOptions };

export function Auth(options: AuthOptions) {
  if (options.public === true && !options.access) {
    return applyDecorators(
      SetMetadata(AUTH_OPTIONS_KEY, options),
      ApiBearerAuth('access-token'),
    );
  }

  const forbiddenReasons = [
    ...(options.roles !== undefined || options.permissions !== undefined
      ? ['`FORBIDDEN`: the role or permissions do not allow this.']
      : []),
    ...(options.ignore_email_confirmation !== true
      ? ['`EMAIL_NOT_CONFIRMED`: the email must be confirmed first.']
      : []),
  ];

  return applyDecorators(
    SetMetadata(AUTH_OPTIONS_KEY, options),
    ApiBearerAuth('access-token'),
    ApiUnauthorizedResponse({
      type: ErrorResponseDto,
      description:
        'Missing, invalid or expired access token, or the session was revoked.',
    }),
    ...(forbiddenReasons.length > 0
      ? [
          ApiForbiddenResponse({
            type: ErrorResponseDto,
            description: forbiddenReasons.join(' '),
          }),
        ]
      : []),
  );
}
