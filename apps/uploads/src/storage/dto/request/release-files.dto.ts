import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsISO8601, IsString } from 'class-validator';

export class ReleaseFilesDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  ids: string[];

  @ApiProperty({
    format: 'date-time',
    description: 'When it happened: of a link and a release, the later wins.',
  })
  @IsISO8601()
  at: string;
}
