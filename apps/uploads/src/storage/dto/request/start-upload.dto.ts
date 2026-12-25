import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class StartUploadDto {
  @ApiProperty({ example: 'lesson-1.mp4', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ description: 'Size in bytes, up to 5 GB.', minimum: 1 })
  @IsInt()
  @Min(1)
  size: number;
}
