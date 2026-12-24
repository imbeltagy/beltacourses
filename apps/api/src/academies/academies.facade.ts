import { Injectable } from '@nestjs/common';
import type { Paginated } from '@repo/backend/pagination';
import type { AcademyMember } from '@repo/db';
import type { AcademyWithLogo } from '../iam/access/access.types';
import { AcademiesService } from './modules/academy/academies.service';
import { AcademyMembersService } from './modules/members/academy-members.service';
import type {
  AcademyName,
  PublicAcademiesQuery,
} from './types/academies.types';

/** The only class other modules use. The controllers here inject the services. */
@Injectable()
export class AcademiesFacade {
  constructor(
    private readonly academies: AcademiesService,
    private readonly members: AcademyMembersService,
  ) {}

  /** For lists of another module. Unknown academies are left out. */
  findNames(ids: string[]): Promise<AcademyName[]> {
    return this.academies.findNames(ids);
  }

  /** Among `ids`, by name. */
  listPublic(
    ids: string[],
    query: PublicAcademiesQuery,
  ): Promise<Paginated<AcademyWithLogo>> {
    return this.academies.listPublic(ids, query);
  }

  findById(id: string): Promise<AcademyWithLogo | null> {
    return this.academies.findById(id);
  }

  findProfitShare(academyId: string, userId: string): Promise<number | null> {
    return this.members.findProfitShare(academyId, userId);
  }

  /** The academies among `academyIds` the user is an active member of. */
  findRoles(
    userId: string,
    academyIds: string[],
  ): Promise<Pick<AcademyMember, 'academy_id' | 'role'>[]> {
    return this.members.findRoles(userId, academyIds);
  }

  /** The users among `userIds` who are active members. */
  findActiveMemberIds(academyId: string, userIds: string[]): Promise<string[]> {
    return this.members.findActiveUserIds(academyId, userIds);
  }
}
