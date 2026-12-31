import { Injectable, NotFoundException } from '@nestjs/common';
import type { Car } from '@retrovia/shared/schemas/car';
import type {
  EditedServiceVisit,
  NewServiceItem,
  NewServiceVisit,
  ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import { CarsService } from '../cars/cars.service.js';
import { fromKilometers, toKilometers } from '../cars/distance.js';
import { CreatedServicesService } from '../created-services/created-services.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { fromInstant, toInstant } from './zoned-time.js';

const withItems = {
  items: { orderBy: { order: 'asc' } },
} satisfies Prisma.ServiceVisitInclude;
type VisitRow = Prisma.ServiceVisitGetPayload<{ include: typeof withItems }>;

type GetName = Awaited<ReturnType<CreatedServicesService['save']>>;

const START_OF_DAY = '00:00';

@Injectable()
export class ServiceVisitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cars: CarsService,
    private readonly createdServices: CreatedServicesService,
  ) {}

  async add(
    accountId: string,
    carId: string,
    visit: NewServiceVisit,
  ): Promise<ServiceVisit> {
    const car = await this.cars.open(accountId, carId);
    const row = await this.prisma.$transaction(async (transaction) => {
      const getName = await this.createdServices.save(
        transaction,
        accountId,
        visit.items,
      );
      return transaction.serviceVisit.create({
        data: {
          carId,
          ...toFields(visit, visit.timeZone),
          timeZone: visit.timeZone,
          odometerKm: toKilometers(visit.odometer),
          items: { create: toItems(visit.items, getName) },
        },
        include: withItems,
      });
    });
    return toServiceVisit(row, car);
  }

  async list(accountId: string, carId: string): Promise<ServiceVisit[]> {
    const car = await this.cars.open(accountId, carId);
    const rows = await this.prisma.serviceVisit.findMany({
      where: { carId },
      include: withItems,
      orderBy: [{ odometerKm: 'desc' }, { occurredAt: 'desc' }],
    });
    // The odometer never goes back, so it orders a day even when a time is
    // missing. The sort keeps that order for visits on the same day.
    return rows
      .map((row) => toServiceVisit(row, car))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  async open(
    accountId: string,
    carId: string,
    id: string,
  ): Promise<ServiceVisit> {
    const car = await this.cars.open(accountId, carId);
    return toServiceVisit(await this.find(carId, id), car);
  }

  async edit(
    accountId: string,
    carId: string,
    id: string,
    visit: EditedServiceVisit,
  ): Promise<ServiceVisit> {
    const car = await this.cars.open(accountId, carId);
    const { timeZone, odometerKm } = await this.find(carId, id);
    const { value, unit } = visit.odometer;
    // What the screen shows is rounded. Sending it back isn't a new reading.
    const sameReading =
      fromKilometers(odometerKm.toNumber(), unit).value === value;

    const row = await this.prisma.$transaction(async (transaction) => {
      const getName = await this.createdServices.save(
        transaction,
        accountId,
        visit.items,
      );
      // First, because it locks the visit: two edits at once would mix their items.
      const { count } = await transaction.serviceVisit.updateMany({
        where: { id, carId },
        data: {
          ...toFields(visit, timeZone),
          odometerKm: sameReading ? undefined : toKilometers(visit.odometer),
        },
      });
      if (!count) throw new NotFoundException();
      return transaction.serviceVisit.update({
        where: { id },
        data: {
          items: { deleteMany: {}, create: toItems(visit.items, getName) },
        },
        include: withItems,
      });
    });
    return toServiceVisit(row, car);
  }

  async delete(accountId: string, carId: string, id: string): Promise<void> {
    await this.cars.open(accountId, carId);
    const { count } = await this.prisma.serviceVisit.deleteMany({
      where: { id, carId },
    });
    if (!count) throw new NotFoundException();
  }

  private async find(carId: string, id: string): Promise<VisitRow> {
    const row = await this.prisma.serviceVisit.findFirst({
      where: { id, carId },
      include: withItems,
    });
    if (!row) throw new NotFoundException();
    return row;
  }
}

/** What is unknown is `null`, because Prisma leaves `undefined` as it was. */
function toFields(visit: EditedServiceVisit, timeZone: string) {
  const { date, time } = visit;
  return {
    occurredAt: toInstant({ date, time: time ?? START_OF_DAY }, timeZone),
    hasTime: time !== undefined,
    shop: visit.shop || null,
    address: visit.address || null,
    notes: visit.notes || null,
    laborCost: visit.laborCost ?? null,
  };
}

function toItems(items: readonly NewServiceItem[], getName: GetName) {
  return items.map(({ service, positions, detail, cost }, order) => ({
    order,
    ...(typeof service === 'object'
      ? { createdGroup: service.group, createdName: getName(service) }
      : { service }),
    positions,
    detail: detail || null,
    cost,
  }));
}

function toServiceVisit(row: VisitRow, car: Car): ServiceVisit {
  const { date, time } = fromInstant(row.occurredAt, row.timeZone);
  const costs = [row.laborCost, ...row.items.map((item) => item.cost)].filter(
    (cost) => cost !== null,
  );
  return {
    id: row.id,
    date,
    time: row.hasTime ? time : null,
    timeZone: row.timeZone,
    odometer: fromKilometers(row.odometerKm.toNumber(), car.distanceUnit),
    shop: row.shop,
    address: row.address,
    notes: row.notes,
    laborCost: row.laborCost?.toNumber() ?? null,
    items: row.items.map((item) => ({
      service: getService(item),
      positions: item.positions,
      detail: item.detail,
      cost: item.cost?.toNumber() ?? null,
    })),
    total: costs.length ? Prisma.Decimal.sum(...costs).toNumber() : null,
  };
}

function getService({
  service,
  createdGroup,
  createdName,
}: VisitRow['items'][number]): ServiceVisit['items'][number]['service'] {
  if (service) return service;
  if (createdGroup && createdName !== null) {
    return { group: createdGroup, name: createdName };
  }
  throw new Error('The database let an item in without a service');
}
