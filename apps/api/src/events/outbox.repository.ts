import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import type { OutboxEvent } from '@repo/db';

@Injectable()
export class OutboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  findWaiting({
    take,
    skip,
  }: {
    take: number;
    skip: number;
  }): Promise<OutboxEvent[]> {
    return this.prisma.client.outboxEvent.findMany({
      where: { processed_at: null },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
      take,
      skip,
    });
  }

  async markProcessed(id: string): Promise<void> {
    await this.prisma.client.outboxEvent.updateMany({
      where: { id, processed_at: null },
      data: { processed_at: new Date() },
    });
  }
}
