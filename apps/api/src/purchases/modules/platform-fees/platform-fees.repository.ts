import { Injectable } from '@nestjs/common';
import { PurchasesPrismaService } from '../../prisma/purchases-prisma.service';
import type { PlatformFee, SellerType } from '../../prisma/generated/client';

@Injectable()
export class PlatformFeesRepository {
  constructor(private readonly prisma: PurchasesPrismaService) {}

  findAll(): Promise<PlatformFee[]> {
    return this.prisma.client.platformFee.findMany();
  }

  async update(
    changes: { seller_type: SellerType; percent: number }[],
  ): Promise<void> {
    await this.prisma.client.$transaction(
      changes.map(({ seller_type, percent }) =>
        this.prisma.client.platformFee.update({
          where: { seller_type },
          data: { percent },
        }),
      ),
    );
  }
}
