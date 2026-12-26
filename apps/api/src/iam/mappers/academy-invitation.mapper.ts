import type { Paginated } from '@repo/backend/pagination';
import type { AcademyInvitation } from '../prisma/generated/client';
import { plainToInstance } from 'class-transformer';
import type { InvitationLookup } from '../types/academies.types';
import { AcademyInvitationResponseDto } from '../dto/response/academy-invitation.dto';
import { InvitationLookupResponseDto } from '../dto/response/invitation-lookup.dto';
import { ListAcademyInvitationsResponseDto } from '../dto/response/list-academy-invitations.dto';

export class AcademyInvitationMapper {
  static toDto(invitation: AcademyInvitation): AcademyInvitationResponseDto {
    return plainToInstance(AcademyInvitationResponseDto, invitation, {
      excludeExtraneousValues: true,
    });
  }

  static toLookupDto(lookup: InvitationLookup): InvitationLookupResponseDto {
    return plainToInstance(InvitationLookupResponseDto, lookup, {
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
