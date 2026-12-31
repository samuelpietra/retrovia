import { Injectable } from '@nestjs/common';
import type {
  NewServiceItem,
  SavedService,
} from '@retrovia/shared/schemas/service-visit';
import { getServiceNameKey, getSplit } from '@retrovia/shared/services';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type CreatedName = Extract<NewServiceItem['service'], object>;

@Injectable()
export class CreatedServicesService {
  constructor(private readonly prisma: PrismaService) {}

  list(accountId: string): Promise<SavedService[]> {
    return this.prisma.createdService.findMany({
      where: { ownerId: accountId },
      select: { group: true, name: true, split: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  /**
   * Keeps the services that the person typed, and gives each one's name as it was
   * first written. It is part of saving a visit, so it runs in the same transaction.
   */
  async save(
    transaction: Prisma.TransactionClient,
    accountId: string,
    items: readonly NewServiceItem[],
  ) {
    const names = new Map<string, string>();
    const created = items
      .flatMap(({ service, positions }) =>
        typeof service === 'object' ? [{ ...service, positions }] : [],
      )
      .map((item) => ({ ...item, key: toKey(item) }))
      // Two visits saved at once lock the same names in the same order.
      .sort((a, b) => (a.key < b.key ? -1 : Number(a.key > b.key)));

    for (const { group, name, positions, key } of created) {
      const nameKey = getServiceNameKey(name);
      const split = getSplit(positions);
      const saved = await transaction.createdService.upsert({
        where: {
          ownerId_group_nameKey: { ownerId: accountId, group, nameKey },
        },
        create: { ownerId: accountId, group, name, nameKey, split },
        // The key is there because Prisma only makes this one safe statement when
        // there is something to update.
        update: { nameKey, split },
      });
      names.set(key, saved.name);
    }
    return (service: CreatedName) => names.get(toKey(service)) ?? service.name;
  }
}

function toKey({ group, name }: CreatedName) {
  return `${group}:${getServiceNameKey(name)}`;
}
