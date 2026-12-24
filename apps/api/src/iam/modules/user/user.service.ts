import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { AcademyRole, Role, type User } from '@repo/db';
import { OutboxService } from '../../../events/outbox.service';
import { StorageFacade } from '../../../storage/storage.facade';
import type { FileToUpload } from '../../../storage/storage.types';
import { UserRepository } from './user.repository';
import type { CreateUserDto } from '../../dto/request/create-user.dto';
import type { ListUsersQueryDto } from '../../dto/request/list-users.dto';
import type { UpdateMyProfileDto } from '../../dto/request/update-my-profile.dto';
import type { Paginated } from '@repo/backend/pagination';
import type { UserWithRelations } from '../../types/auth.types';
import type { InvitationToAnswer } from '../../utils/invitation.util';
import type {
  NewAcademy,
  NewUser,
  UserContact,
  UserName,
  UserWithAcademies,
} from '../../types/user.types';

type NewAccount = {
  input: CreateUserDto;
  hashedPassword: string | null;
  avatar?: FileToUpload;
  academy?: NewAcademy;
  /** Accepted together with creating the account, which it confirms. */
  invitation?: InvitationToAnswer;
};

/** Explicit nulls: a re-created user must not inherit the deleted account's profile. */
function accountFields({ input, hashedPassword, invitation }: NewAccount) {
  return {
    hashed_password: hashedPassword,
    name: input.name,
    role: input.role,
    confirmed: invitation !== undefined,
    bio: input.bio ?? null,
    gender: input.gender ?? null,
    date_of_birth: input.date_of_birth ? new Date(input.date_of_birth) : null,
  };
}

function ownedAcademy(
  { name, description }: NewAcademy,
  logoId: string | null,
) {
  return {
    create: {
      role: AcademyRole.owner,
      academy: { create: { name, description, logo_id: logoId } },
    },
  };
}
import type {
  PublicProfile,
  PublicProfilesQuery,
} from '../../types/user.types';

@Injectable()
export class UserService {
  constructor(
    private readonly usersRepository: UserRepository,
    private readonly storage: StorageFacade,
    private readonly outbox: OutboxService,
  ) {}

  create(
    input: CreateUserDto,
    hashedPassword: string | null,
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    return this.createAccount({ input, hashedPassword, avatar });
  }

  /** The account, the academy and its `owner` membership, in one write. */
  createAcademyOwner(
    input: Pick<CreateUserDto, 'email' | 'name'>,
    hashedPassword: string,
    academy: NewAcademy,
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    return this.createAccount({
      input: { ...input, role: Role.academy_moderator },
      hashedPassword,
      avatar,
      academy,
    });
  }

  /** The confirmed account and its membership. Accepts the invitation in one write. */
  createInvited(
    invitation: InvitationToAnswer,
    { name, hashedPassword }: { name: string; hashedPassword: string },
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    const role =
      invitation.role === AcademyRole.teacher
        ? Role.teacher
        : Role.academy_moderator;
    return this.createAccount({
      input: { email: invitation.email, name, role },
      hashedPassword,
      avatar,
      invitation,
    });
  }

  async assertEmailIsFree(email: string): Promise<void> {
    await this.findDeletedByEmail(email);
  }

  private async createAccount(account: NewAccount): Promise<UserWithRelations> {
    const { input, avatar, academy, invitation } = account;
    const existing = await this.findDeletedByEmail(input.email);
    const uploadedIds: string[] = [];
    const upload = async (file?: FileToUpload): Promise<string | null> => {
      if (!file) return null;
      const { id } = await this.storage.uploadLinkedImage(file);
      uploadedIds.push(id);
      return id;
    };

    let entity: UserWithRelations;
    try {
      const fields = {
        ...accountFields(account),
        avatar_id: await upload(avatar),
        ...(academy
          ? {
              academy_memberships: ownedAcademy(
                academy,
                await upload(academy.logo),
              ),
            }
          : {}),
      };

      entity = await this.saveAccount(
        { email: input.email, ...fields },
        existing?.id,
        invitation,
      );
    } catch (error) {
      for (const id of uploadedIds) {
        await this.storage.release([id]).catch(() => {});
      }
      throw error;
    }

    if (existing?.avatar_id) {
      await this.storage.release([existing.avatar_id]).catch(() => {});
    }
    return entity;
  }

  private async saveAccount(
    data: NewUser,
    deletedId?: string,
    invitation?: InvitationToAnswer,
  ): Promise<UserWithRelations> {
    if (invitation) {
      return this.usersRepository.createInvited(data, invitation, deletedId);
    }

    const saved = deletedId
      ? await this.usersRepository.restore(deletedId, data)
      : await this.usersRepository.create(data);
    // Someone else took the email since it was read.
    if (!saved) throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
    return saved;
  }

  /** The deleted account to reuse, if any. Throws when a live one has the email. */
  private async findDeletedByEmail(email: string): Promise<User | null> {
    const existing = await this.usersRepository.findIdByEmail(email);
    if (existing && !existing.deleted_at) {
      throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
    }
    return existing;
  }

  async findById(id: string): Promise<UserWithRelations> {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new AppException(ErrorCode.USER_NOT_FOUND);
    return user;
  }

  async findDetails(id: string): Promise<UserWithAcademies> {
    const user = await this.usersRepository.findDetails(id);
    if (!user) throw new AppException(ErrorCode.USER_NOT_FOUND);
    return user;
  }

  findContact(id: string): Promise<UserContact | null> {
    return this.usersRepository.findContact(id);
  }

  findNames(ids: string[]): Promise<UserName[]> {
    return this.usersRepository.findNames(ids);
  }

  async listPublicProfiles(
    ids: string[],
    { search, page, limit }: PublicProfilesQuery,
  ): Promise<Paginated<PublicProfile>> {
    const [data, total] = await Promise.all([
      this.usersRepository.findPublicProfiles(ids, {
        search,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.usersRepository.countPublicProfiles(ids, search),
    ]);
    return { data, meta: { total, page, limit } };
  }

  findPublicProfiles(ids: string[]): Promise<PublicProfile[]> {
    return this.usersRepository.findPublicProfiles(ids, {});
  }

  async list(query: ListUsersQueryDto): Promise<Paginated<UserWithRelations>> {
    const { items, total } = await this.usersRepository.findMany(query);
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async update(
    id: string,
    input: UpdateMyProfileDto,
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    const existing = await this.usersRepository.findById(id);
    if (!existing) throw new AppException(ErrorCode.USER_NOT_FOUND);
    if (input.role && existing.role !== Role.academy_moderator) {
      throw new AppException(ErrorCode.ROLE_CANNOT_BE_CHANGED);
    }

    const uploadedAvatar = avatar
      ? await this.storage.uploadLinkedImage(avatar)
      : undefined;

    let updated: UserWithRelations;
    try {
      const fields = {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.gender !== undefined ? { gender: input.gender } : {}),
        ...(input.date_of_birth !== undefined
          ? {
              date_of_birth: input.date_of_birth
                ? new Date(input.date_of_birth)
                : null,
            }
          : {}),
        ...(uploadedAvatar ? { avatar_id: uploadedAvatar.id } : {}),
      };
      const saved = input.role
        ? await this.usersRepository.changeRole(id, {
            ...fields,
            role: input.role,
          })
        : await this.usersRepository.update(id, fields);
      // Another request changed the role since it was read.
      if (!saved) throw new AppException(ErrorCode.ROLE_CANNOT_BE_CHANGED);
      updated = saved;
    } catch (error) {
      if (uploadedAvatar) {
        await this.storage.release([uploadedAvatar.id]).catch(() => {});
      }
      throw error;
    }

    if (uploadedAvatar && existing.avatar?.id) {
      await this.storage.release([existing.avatar.id]).catch(() => {});
    }

    return updated;
  }

  async softDelete(id: string): Promise<void> {
    const changed = await this.usersRepository.softDelete(id);
    if (changed > 0) {
      this.outbox.deliver();
      return;
    }

    throw new AppException(
      (await this.usersRepository.ownsAcademy(id))
        ? ErrorCode.USER_OWNS_ACADEMY
        : ErrorCode.USER_NOT_FOUND,
    );
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository.findByEmailWithPassword(email);
  }

  findIdsByGroup(groupId: string): Promise<string[]> {
    return this.usersRepository.findIdsByGroup(groupId);
  }

  /** False when the password changed or the user was deleted since `user` was read. */
  async updatePassword(
    user: Pick<User, 'id' | 'hashed_password'>,
    hashedPassword: string,
  ): Promise<boolean> {
    const changed = await this.usersRepository.updatePassword(
      user.id,
      user.hashed_password,
      { hashed_password: hashedPassword },
    );
    return changed > 0;
  }

  /** `updatePassword` for a password set from an emailed link: also confirms the email. */
  async resetPassword(
    user: Pick<User, 'id' | 'hashed_password'>,
    hashedPassword: string,
  ): Promise<boolean> {
    const changed = await this.usersRepository.updatePassword(
      user.id,
      user.hashed_password,
      { hashed_password: hashedPassword, confirmed: true },
    );
    return changed > 0;
  }

  /** False when the user was deleted or no longer has this email. */
  async confirmEmail(id: string, email: string): Promise<boolean> {
    const changed = await this.usersRepository.confirmEmail(id, email);
    return changed > 0;
  }

  setGroup(userId: string, groupId: string | null): Promise<UserWithRelations> {
    return this.usersRepository.update(userId, { group_id: groupId });
  }
}
