import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import type { LedgerMetadata } from '../../ledger.types';

export class UpdateLedgerMetadataDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    description:
      'String pairs with snake_case keys. Existing keys are replaced, and the others are kept.',
    example: { course_id: '7' },
  })
  @IsObject()
  metadata: LedgerMetadata;
}
