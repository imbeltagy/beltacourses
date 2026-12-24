import type { Paginated } from '@repo/backend/pagination';
import type { AcademyInvitation } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { AcademyInvitationResponseDto } from './dto/response/academy-invitation.dto';
import { ListAcademyInvitationsResponseDto } from './dto/response/list-academy-invitations.dto';

export class AcademyInvitationMapper {
  static toDto(invitation: AcademyInvitation): AcademyInvitationResponseDto {
    return plainToInstance(AcademyInvitationResponseDto, invitation, {
      excludeExtraneousValues: true,
    });
  }

  static toListDto(
    page: Paginated<AcademyInvitation>,
  ): ListAcademyInvitationsResponseDto {
    return plainToInstance(ListAcademyInvitationsResponseDto, page, {
      excludeExtraneousValues: true,
    });
  }
}
