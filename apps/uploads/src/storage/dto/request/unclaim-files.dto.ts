import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { ReleaseFilesDto } from './release-files.dto';

export class UnclaimFilesDto extends ReleaseFilesDto {
  @ApiProperty({ description: 'The user of the claim to undo.' })
  @IsString()
  user_id: string;
}
