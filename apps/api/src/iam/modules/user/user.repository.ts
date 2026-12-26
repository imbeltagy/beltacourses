import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { IamPrismaService } from '../../prisma/iam-prisma.service';
import {
  AcademyRole,
  Role,
  type Prisma,
  type User,
} from '../../prisma/generated/client';
import { saveEvents } from '../../../events/save-events.util';
import { assertSoleImage } from '../../../utils/assert-sole-image.util';
import type { AppEvent } from '../../../events/events.types';
import type { ListUsersQueryDto } from '../../dto/request/list-users.dto';
import { USER_INCLUDE, type UserWithRelations } from '../../types/auth.types';
import {
  claimInvitation,
  joinInvitedMember,
  type InvitationToAnswer,
} from '../../utils/invitation.util';
import { lockLiveUser } from '../../utils/lock-user.util';
import {
  USER_DETAILS_INCLUDE,
  type NewUser,
  type UserContact,
  type UserName,
  type UserWithAcademies,
} from '../../types/user.types';
import { escapeLike } from '../../../utils/escape-like.util';
import {
  PUBLIC_PROFILE_SELECT,
  type PublicProfile,
} from '../../types/user.types';

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: IamPrismaService) {}

  /** `null` when another request took the email first. */
  create(data: NewUser, events: AppEvent[]): Promise<UserWithRelations | null> {
    return this.prisma.client.$transaction(async (tx) => {
      const user = await this.insert(tx, data);
      if (user) await saveAccountChange(tx, data.avatar_id, events);
      return user;
    });
  }

  findById(id: string): Promise<UserWithRelations | null> {
    return this.prisma.client.user.findFirst({
      where: { id, deleted_at: null },
      include: USER_INCLUDE,
    });
  }

  findDetails(id: string): Promise<UserWithAcademies | null> {
    return this.prisma.client.user.findFirst({
      where: { id, deleted_at: null },
      include: USER_DETAILS_INCLUDE,
    });
  }

  findContact(id: string): Promise<UserContact | null> {
    return this.prisma.client.user.findFirst({
      where: { id, deleted_at: null },
      select: { name: true, email: true },
    });
  }

  findNames(ids: string[]): Promise<UserName[]> {
    return this.prisma.client.user.findMany({
      where: { id: { in: ids }, deleted_at: null },
      select: { id: true, name: true },
    });
  }

  /** Live accounts among `ids`, by name. */
  findPublicProfiles(
    ids: string[],
    { search, skip, take }: { search?: string; skip?: number; take?: number },
  ): Promise<PublicProfile[]> {
    return this.prisma.client.user.findMany({
      where: wherePublic(ids, search),
      select: PUBLIC_PROFILE_SELECT,
      skip,
      take,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  countPublicProfiles(ids: string[], search?: string): Promise<number> {
    return this.prisma.client.user.count({ where: wherePublic(ids, search) });
  }

  findIdByEmail(email: string): Promise<User | null> {
    return this.prisma.client.user.findUnique({
      where: { email },
    });
  }

  /** Login and forgot-password only. */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.client.user.findFirst({
      where: { email, deleted_at: null },
    });
  }

  async findMany(
    query: ListUsersQueryDto,
  ): Promise<{ items: UserWithRelations[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      deleted_at: null,
      ...(query.role ? { role: query.role } : {}),
      ...(query.academy_id
        ? {
            academy_memberships: {
              some: { academy_id: query.academy_id, deleted_at: null },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.user.findMany({
        where,
        include: USER_INCLUDE,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.client.user.count({ where }),
    ]);

    return { items, total };
  }

  /** Ids of every user in the group, soft-deleted ones included. */
  async findIdsByGroup(groupId: string): Promise<string[]> {
    const rows = await this.prisma.client.user.findMany({
      where: { group_id: groupId },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  update(
    id: string,
    data: Prisma.UserUncheckedUpdateInput,
    events: AppEvent[] = [],
  ): Promise<UserWithRelations> {
    return this.prisma.client.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data,
        include: USER_INCLUDE,
      });
      await saveAccountChange(tx, data.avatar_id, events);
      return user;
    });
  }

  /** `update` for a new main role. `null` when the user is no longer an academy moderator. */
  changeRole(
    id: string,
    data: Prisma.UserUncheckedUpdateInput & { role: Role },
    events: AppEvent[],
  ): Promise<UserWithRelations | null> {
    return this.prisma.client.$transaction(async (tx) => {
      const claimed = await tx.user.updateMany({
        where: { id, role: Role.academy_moderator, deleted_at: null },
        data: { role: data.role },
      });
      if (claimed.count === 0) return null;

      const user = await tx.user.update({
        where: { id },
        data,
        include: USER_INCLUDE,
      });
      await saveAccountChange(tx, data.avatar_id, events);
      return user;
    });
  }

  /** Reuses the row of a deleted account. `null` when it is no longer deleted. */
  restore(
    id: string,
    data: Prisma.UserUncheckedUpdateInput,
    events: AppEvent[],
  ): Promise<UserWithRelations | null> {
    return this.prisma.client.$transaction(async (tx) => {
      const user = await this.revive(tx, id, data);
      if (user) await saveAccountChange(tx, data.avatar_id, events);
      return user;
    });
  }

  /**
   * `create`, or `restore` when there is a `deletedId`, that also accepts the
   * invitation. Throws when the email or the invitation was just taken.
   */
  createInvited(
    data: NewUser,
    events: AppEvent[],
    invitation: InvitationToAnswer,
    deletedId?: string,
  ): Promise<UserWithRelations> {
    return this.prisma.client.$transaction(async (tx) => {
      const user = deletedId
        ? await this.revive(tx, deletedId, data)
        : await this.insert(tx, data);
      if (!user) throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
      if (!(await claimInvitation(tx, invitation, 'accepted'))) {
        throw new AppException(ErrorCode.INVALID_INVITATION_TOKEN);
      }

      await joinInvitedMember(tx, user.id, invitation);
      await saveAccountChange(tx, data.avatar_id, events);
      return user;
    });
  }

  private async insert(
    tx: Prisma.TransactionClient,
    data: NewUser,
  ): Promise<UserWithRelations | null> {
    const { email, name } = data;
    const claimed = await tx.user.createMany({
      data: { email, name },
      skipDuplicates: true,
    });
    if (claimed.count === 0) return null;

    return tx.user.update({ where: { email }, data, include: USER_INCLUDE });
  }

  private async revive(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.UserUncheckedUpdateInput,
  ): Promise<UserWithRelations | null> {
    const claimed = await tx.user.updateMany({
      where: { id, deleted_at: { not: null } },
      data: { deleted_at: null, group_id: null },
    });
    if (claimed.count === 0) return null;

    return tx.user.update({ where: { id }, data, include: USER_INCLUDE });
  }

  /** Compare-and-swap on the hash. Returns how many rows changed: 0 or 1. */
  async updatePassword(
    id: string,
    currentHash: string | null,
    data: { hashed_password: string; confirmed?: true },
  ): Promise<number> {
    const result = await this.prisma.client.user.updateMany({
      where: { id, hashed_password: currentHash, deleted_at: null },
      data,
    });
    return result.count;
  }

  /** Returns how many rows changed: 0 when the user is deleted or has another email. */
  async confirmEmail(id: string, email: string): Promise<number> {
    const result = await this.prisma.client.user.updateMany({
      where: { id, email, deleted_at: null },
      data: { confirmed: true },
    });
    return result.count;
  }

  async ownsAcademy(id: string): Promise<boolean> {
    const ownership = await this.prisma.client.academyMember.findFirst({
      where: { user_id: id, role: AcademyRole.owner, deleted_at: null },
      select: { id: true },
    });
    return ownership !== null;
  }

  /**
   * Also ends the user's academy memberships. Returns how many users changed:
   * 0 when the user is unknown, already deleted or owns an academy.
   */
  softDelete(id: string): Promise<number> {
    const deleted_at = new Date();
    return this.prisma.client.$transaction(async (tx) => {
      if (!(await lockLiveUser(tx, id))) return 0;

      const users = await tx.user.updateMany({
        where: {
          id,
          academy_memberships: {
            none: { role: AcademyRole.owner, deleted_at: null },
          },
        },
        data: { deleted_at },
      });
      if (users.count === 0) return 0;

      await tx.academyMember.updateMany({
        where: { user_id: id, deleted_at: null },
        data: { deleted_at },
      });
      await saveEvents(tx, [
        { name: 'user.deleted', payload: { user_id: id } },
      ]);
      return users.count;
    });
  }
}

async function saveAccountChange(
  tx: Prisma.TransactionClient,
  avatarId: unknown,
  events: AppEvent[],
): Promise<void> {
  await assertSoleImage(tx, avatarId, (avatar_id) =>
    tx.user.count({ where: { avatar_id } }),
  );
  await saveEvents(tx, events);
}

function wherePublic(ids: string[], search?: string): Prisma.UserWhereInput {
  return {
    id: { in: ids },
    deleted_at: null,
    ...(search
      ? { name: { contains: escapeLike(search), mode: 'insensitive' } }
      : {}),
  };
}
