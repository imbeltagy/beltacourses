import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import type { AcademyMemberWithUser } from '../types/academies.types';
import {
  ListAcademyMembersResponseDto,
  STAFF_GROUP,
} from '../dto/response/list-academy-members.dto';

export class AcademyMemberMapper {
  static toListDto(
    page: Paginated<AcademyMemberWithUser>,
    viewerRole: AcademyRole | null,
  ): ListAcademyMembersResponseDto {
    return plainToInstance(ListAcademyMembersResponseDto, page, {
      excludeExtraneousValues: true,
      groups: viewerRole === AcademyRole.teacher ? [] : [STAFF_GROUP],
    });
  }
}
