import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import type { AcademyWithLogo } from '../../../iam/access/access.types';
import { StorageFacade } from '../../../storage/storage.facade';
import type { FileToUpload } from '../../../storage/storage.types';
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
  ) {}

  create(
    ownerId: string,
    dto: CreateAcademyDto,
    logo?: FileToUpload,
  ): Promise<AcademyWithLogo> {
    return this.saveWithLogo(logo, async (logoId) => {
      const academy = await this.academiesRepository.create(ownerId, {
        name: dto.name,
        description: dto.description,
        logo_id: logoId,
      });
      if (!academy) throw new AppException(ErrorCode.USER_NOT_FOUND);
      return academy;
    });
  }

  async list(
    query: ListAcademiesQueryDto,
  ): Promise<Paginated<AcademyWithLogo>> {
    const { items, total } = await this.academiesRepository.findMany(query);
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async listPublic(
    ids: string[],
    query: PublicAcademiesQuery,
  ): Promise<Paginated<AcademyWithLogo>> {
    const { items, total } = await this.academiesRepository.findPublic(
      ids,
      query,
    );
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  findById(id: string): Promise<AcademyWithLogo | null> {
    return this.academiesRepository.findById(id);
  }

  findNames(ids: string[]): Promise<AcademyName[]> {
    return this.academiesRepository.findNames(ids);
  }

  async update(
    academy: AcademyWithLogo,
    dto: UpdateAcademyDto,
    logo?: FileToUpload,
  ): Promise<AcademyWithLogo> {
    const updated = await this.saveWithLogo(logo, (logoId) =>
      this.academiesRepository.update(academy.id, {
        name: dto.name,
        description: dto.description,
        logo_id: logoId,
      }),
    );

    if (logo && academy.logo_id) {
      await this.storage.release([academy.logo_id]).catch(() => {});
    }
    return updated;
  }

  /** Uploads the logo first, and removes it again when `save` fails. */
  private async saveWithLogo(
    logo: FileToUpload | undefined,
    save: (logoId?: string) => Promise<AcademyWithLogo>,
  ): Promise<AcademyWithLogo> {
    const uploaded = logo
      ? await this.storage.uploadLinkedImage(logo)
      : undefined;
    try {
      return await save(uploaded?.id);
    } catch (error) {
      if (uploaded) {
        await this.storage.release([uploaded.id]).catch(() => {});
      }
      throw error;
    }
  }
}
