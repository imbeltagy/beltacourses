import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { StorageFacade } from '../../../storage/storage.facade';
import { imageEvents } from '../../../storage/utils/image-events.util';
import { OutboxService } from '../../../events/outbox.service';
import type { Academy } from '@repo/db';
import type {
  AcademyName,
  PublicAcademiesQuery,
} from '../../types/academies.types';
import { AcademiesRepository } from './academies.repository';
import type { CreateAcademyDto } from '../../dto/request/create-academy.dto';
import type { ListAcademiesQueryDto } from '../../dto/request/list-academies.dto';
import type { UpdateAcademyDto } from '../../dto/request/update-academy.dto';

@Injectable()
export class AcademiesService {
  constructor(
    private readonly academiesRepository: AcademiesRepository,
    private readonly storage: StorageFacade,
    private readonly outbox: OutboxService,
  ) {}

  async create(
    ownerId: string,
    { name, description, logo_id }: CreateAcademyDto,
  ): Promise<Academy> {
    const logo = logo_id
      ? await this.storage.findNewImage(logo_id, ownerId)
      : undefined;
    const academy = await this.academiesRepository.create(
      ownerId,
      { name, description, logo_id: logo?.id, logo_url: logo?.url },
      imageEvents({ linked: [logo?.id] }),
    );
    if (!academy) throw new AppException(ErrorCode.USER_NOT_FOUND);
    if (logo) this.outbox.deliver();
    return academy;
  }

  async list(query: ListAcademiesQueryDto): Promise<Paginated<Academy>> {
    const { items, total } = await this.academiesRepository.findMany(query);
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async listPublic(
    ids: string[],
    query: PublicAcademiesQuery,
  ): Promise<Paginated<Academy>> {
    const { items, total } = await this.academiesRepository.findPublic(
      ids,
      query,
    );
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  findById(id: string): Promise<Academy | null> {
    return this.academiesRepository.findById(id);
  }

  findNames(ids: string[]): Promise<AcademyName[]> {
    return this.academiesRepository.findNames(ids);
  }

  /** A new `logo_id` must be an image `callerId` uploaded and nothing uses. */
  async update(
    academy: Academy,
    { name, description, logo_id }: UpdateAcademyDto,
    callerId: string,
  ): Promise<Academy> {
    // A form may send back the logo it did not change.
    const logo =
      logo_id && logo_id !== academy.logo_id
        ? await this.storage.findNewImage(logo_id, callerId)
        : undefined;
    const updated = await this.academiesRepository.update(
      academy.id,
      { name, description, logo_id: logo?.id, logo_url: logo?.url },
      logo
        ? imageEvents({ linked: [logo.id], released: [academy.logo_id] })
        : [],
    );
    if (logo) this.outbox.deliver();
    return updated;
  }
}
