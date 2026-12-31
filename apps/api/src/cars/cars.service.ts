import { Injectable, NotFoundException } from '@nestjs/common';
import type { Car, NewCar } from '@retrovia/shared/schemas/car';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { fromKilometers, toKilometers } from './distance.js';

const withHighestVisit = {
  serviceVisits: {
    select: { odometerKm: true },
    orderBy: { odometerKm: 'desc' },
    take: 1,
  },
} satisfies Prisma.CarInclude;
type CarRow = Prisma.CarGetPayload<{ include: typeof withHighestVisit }>;

@Injectable()
export class CarsService {
  constructor(private readonly prisma: PrismaService) {}

  async add(accountId: string, { odometer, ...car }: NewCar): Promise<Car> {
    const row = await this.prisma.car.create({
      data: {
        ...car,
        version: car.version || null,
        plate: car.plate || null,
        odometerKm: toKilometers(odometer),
        ownerId: accountId,
      },
      include: withHighestVisit,
    });
    return toCar(row);
  }

  async list(accountId: string): Promise<Car[]> {
    const rows = await this.prisma.car.findMany({
      where: { ownerId: accountId },
      include: withHighestVisit,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCar);
  }

  /** The one place that says who can open a car. Everything in a car asks it. */
  async open(accountId: string, id: string): Promise<Car> {
    const row = await this.prisma.car.findFirst({
      where: { id, ownerId: accountId },
      include: withHighestVisit,
    });
    if (!row) throw new NotFoundException();
    return toCar(row);
  }
}

function toCar(row: CarRow): Car {
  const odometerKm = Prisma.Decimal.max(
    row.odometerKm,
    ...row.serviceVisits.map((visit) => visit.odometerKm),
  );
  return {
    id: row.id,
    make: row.make,
    model: row.model,
    version: row.version,
    yearBuilt: row.yearBuilt,
    modelYear: row.modelYear,
    plate: row.plate,
    odometer: fromKilometers(odometerKm.toNumber(), row.distanceUnit),
    fuel: row.fuel,
    distanceUnit: row.distanceUnit,
    volumeUnit: row.volumeUnit,
    // Only `add` writes it, and it takes no other.
    currency: row.currency as Car['currency'],
  };
}
