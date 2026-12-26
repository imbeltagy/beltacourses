import { ApiProperty } from '@nestjs/swagger';
import { AcademyRole } from '../../prisma/generated/client';
import { Expose } from 'class-transformer';
import { AcademyResponseDto } from './academy.dto';

export class AcademyDetailsResponseDto extends AcademyResponseDto {
  @ApiProperty({
    enum: AcademyRole,
    enumName: 'AcademyRole',
    nullable: true,
    description: "The caller's own role in the academy. `null` for an admin.",
  })
  @Expose()
  role: AcademyRole | null;
}
