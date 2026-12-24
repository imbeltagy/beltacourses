import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import { AcademyRole, type Academy, type Prisma } from '@repo/db';
import { saveEvents } from '../../../events/save-events.util';
import type { AppEvent } from '../../../events/events.types';
import { lockLiveUser } from '../../../iam/utils/lock-user.util';
import { escapeLike } from '../../../utils/escape-like.util';
import type {
  AcademyName,
  PublicAcademiesQuery,
} from '../../types/academies.types';
import type { ListAcademiesQueryDto } from '../../dto/request/list-academies.dto';

@Injectable()
export class AcademiesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The academy and its owner's membership. `null` when the owner was deleted. */
  create(
    ownerId: string,
    data: {
      name: string;
      description?: string;
      logo_id?: string;
      logo_url?: string;
    },
    events: AppEvent[],
  ): Promise<Academy | null> {
    return this.prisma.client.$transaction(async (tx) => {
      if (!(await lockLiveUser(tx, ownerId))) return null;

      await saveEvents(tx, events);
      return tx.academy.create({
        data: {
          ...data,
          members: { create: { user_id: ownerId, role: AcademyRole.owner } },
        },
      });
    });
  }

  async findMany(
    query: ListAcademiesQueryDto,
  ): Promise<{ items: Academy[]; total: number }> {
    const where: Prisma.AcademyWhereInput = query.search
      ? { name: { contains: query.search, mode: 'insensitive' } }
      : {};

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.academy.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.client.academy.count({ where }),
    ]);

    return { items, total };
  }

  /** Among `ids`, by name. */
  async findPublic(
    ids: string[],
    { search, page, limit }: PublicAcademiesQuery,
  ): Promise<{ items: Academy[]; total: number }> {
    const where: Prisma.AcademyWhereInput = {
      id: { in: ids },
      ...(search
        ? { name: { contains: escapeLike(search), mode: 'insensitive' } }
        : {}),
    };

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.academy.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.client.academy.count({ where }),
    ]);

    return { items, total };
  }

  findById(id: string): Promise<Academy | null> {
    return this.prisma.client.academy.findUnique({ where: { id } });
  }

  findNames(ids: string[]): Promise<AcademyName[]> {
    return this.prisma.client.academy.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
  }

  update(
    id: string,
    data: Prisma.AcademyUncheckedUpdateInput,
    events: AppEvent[],
  ): Promise<Academy> {
    return this.prisma.client.$transaction(async (tx) => {
      const academy = await tx.academy.update({ where: { id }, data });
      await saveEvents(tx, events);
      return academy;
    });
  }
}
