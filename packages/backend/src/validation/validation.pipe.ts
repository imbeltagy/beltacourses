import { ValidationPipe, type ValidationError } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    // Default would be a bare 400 with an array of messages; this keeps the
    // `{ code, error, message }` contract for validation failures too.
    exceptionFactory: (errors: ValidationError[]) =>
      new AppException(
        ErrorCode.VALIDATION_FAILED,
        errors.flatMap((e) => Object.values(e.constraints ?? {})).join('; '),
      ),
  });
}
