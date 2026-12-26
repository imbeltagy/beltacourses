import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole } from '../prisma/generated/client';
import { plainToInstance } from 'class-transformer';
import type { AcademyMemberWithUser } from '../types/academies.types';
import {
  ListAcademyMembersResponseDto,
  STAFF_GROUP,
} from '../dto/response/list-academy-members.dto';

export class AcademyMemberMapper {
  static toListDto(
    page: Paginated<AcademyMemberWithUser>,
    viewer: { id: string; role: AcademyRole | null },
  ): ListAcademyMembersResponseDto {
    const isTeacher = viewer.role === AcademyRole.teacher;
    // A teacher sees no share but their own.
    const data = isTeacher
      ? page.data.map((member) =>
          member.user_id === viewer.id
            ? member
            : { ...member, profit_share: undefined },
        )
      : page.data;
    return plainToInstance(
      ListAcademyMembersResponseDto,
      { ...page, data },
      {
        excludeExtraneousValues: true,
        groups: isTeacher ? [] : [STAFF_GROUP],
      },
    );
  }
}
