import { applyDecorators } from '@nestjs/common';
import { IsString, Matches, MaxLength } from 'class-validator';
import { MAX_REASON_LENGTH } from '../ledger.constants';

export function IsReason() {
  return applyDecorators(
    IsString(),
    Matches(/\S/, { message: 'reason must not be blank' }),
    MaxLength(MAX_REASON_LENGTH),
  );
}
