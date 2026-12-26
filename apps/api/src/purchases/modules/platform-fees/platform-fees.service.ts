import { Injectable } from '@nestjs/common';
import { SellerType } from '../../prisma/generated/client';
import { PlatformFeesRepository } from './platform-fees.repository';

/** The percent the platform takes, by who sells. */
export type PlatformFees = Record<SellerType, number>;

@Injectable()
export class PlatformFeesService {
  constructor(private readonly feesRepository: PlatformFeesRepository) {}

  async find(): Promise<PlatformFees> {
    const rows = await this.feesRepository.findAll();
    return Object.fromEntries(
      rows.map(({ seller_type, percent }) => [seller_type, percent]),
    ) as PlatformFees;
  }

  /** A fee left out stays as it is. */
  async update(fees: Partial<PlatformFees>): Promise<PlatformFees> {
    const changes = Object.values(SellerType).flatMap((seller_type) => {
      const percent = fees[seller_type];
      return percent === undefined ? [] : [{ seller_type, percent }];
    });
    await this.feesRepository.update(changes);
    return this.find();
  }
}
