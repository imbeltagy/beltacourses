import { Injectable } from '@nestjs/common';
import { IamPrismaService } from '../../prisma/iam-prisma.service';
import {
  AcademyRole,
  type Academy,
  type Prisma,
} from '../../prisma/generated/client';
import { saveEvents } from '../../../events/save-events.util';
import { assertSoleImage } from '../../../utils/assert-sole-image.util';
import type { AppEvent } from '../../../events/events.types';
import { lockLiveUser } from '../../utils/lock-user.util';
import { escapeLike } from '../../../utils/escape-like.util';
import type {
  AcademyName,
  PublicAcademiesQuery,
} from '../../types/academies.types';
import type { ListAcademiesQueryDto } from '../../dto/request/list-academies.dto';

async function saveLogoChange(
  tx: Prisma.TransactionClient,
  logoId: unknown,
  events: AppEvent[],
): Promise<void> {
  await assertSoleImage(tx, logoId, (logo_id) =>
    tx.academy.count({ where: { logo_id } }),
  );
  await saveEvents(tx, events);
}

@Injectable()
export class AcademiesRepository {
  constructor(private readonly prisma: IamPrismaService) {}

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

      const academy = await tx.academy.create({
        data: {
          ...data,
          members: { create: { user_id: ownerId, role: AcademyRole.owner } },
        },
      });
      await saveLogoChange(tx, data.logo_id, events);
      return academy;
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
      await saveLogoChange(tx, data.logo_id, events);
      return academy;
    });
  }
}
