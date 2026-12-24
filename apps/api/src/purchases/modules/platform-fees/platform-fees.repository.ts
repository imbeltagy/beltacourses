import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import type { PlatformFee, SellerType } from '@repo/db';

@Injectable()
export class PlatformFeesRepository {
  constructor(private readonly prisma: PrismaService) {}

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
