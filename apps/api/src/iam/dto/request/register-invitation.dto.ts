import { ApiProperty, OmitType } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { RegisterDto } from './register.dto';

export class RegisterInvitationDto extends OmitType(RegisterDto, [
  'email',
  'role',
] as const) {
  @ApiProperty({ description: 'The `token` query parameter of the link.' })
  @IsString()
  @IsNotEmpty()
  invitation_token: string;
}
