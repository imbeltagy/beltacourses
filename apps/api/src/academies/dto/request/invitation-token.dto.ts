import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class InvitationTokenDto {
  @ApiProperty({ description: 'The `token` query parameter of the link.' })
  @IsString()
  @IsNotEmpty()
  token: string;
}
