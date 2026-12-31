-- CreateEnum
CREATE TYPE "ServiceGroup" AS ENUM ('engine', 'brakes', 'tires', 'suspension_and_steering', 'transmission_and_clutch', 'cooling_and_ac', 'electrical', 'other');

-- CreateEnum
CREATE TYPE "Service" AS ENUM ('oil_change', 'air_filter', 'fuel_filter', 'spark_plugs', 'timing_belt', 'drive_belt', 'brake_pads', 'brake_discs', 'brake_shoes', 'brake_fluid', 'tires', 'tire_rotation', 'wheel_alignment', 'wheel_balancing', 'shock_absorbers', 'control_arms', 'steering', 'transmission_fluid', 'clutch', 'coolant', 'water_pump', 'radiator', 'thermostat', 'cabin_air_filter', 'ac_recharge', 'battery', 'light_bulbs', 'alternator', 'starter_motor', 'wiper_blades', 'exhaust');

-- CreateEnum
CREATE TYPE "Position" AS ENUM ('front', 'rear', 'left', 'right', 'front_left', 'front_right', 'rear_left', 'rear_right', 'spare');

-- CreateEnum
CREATE TYPE "Split" AS ENUM ('axle', 'side', 'corner');

-- CreateTable
CREATE TABLE "ServiceVisit" (
    "id" UUID NOT NULL,
    "carId" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "hasTime" BOOLEAN NOT NULL,
    "timeZone" TEXT NOT NULL,
    "odometerKm" DECIMAL(12,3) NOT NULL,
    "shop" TEXT,
    "address" TEXT,
    "notes" TEXT,
    "laborCost" DECIMAL(12,3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceItem" (
    "id" UUID NOT NULL,
    "visitId" UUID NOT NULL,
    "order" INTEGER NOT NULL,
    "service" "Service",
    "createdGroup" "ServiceGroup",
    "createdName" TEXT,
    "positions" "Position"[],
    "detail" TEXT,
    "cost" DECIMAL(12,3),

    CONSTRAINT "ServiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatedService" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "group" "ServiceGroup" NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "split" "Split",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreatedService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceVisit_carId_occurredAt_idx" ON "ServiceVisit"("carId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceItem_visitId_order_key" ON "ServiceItem"("visitId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "CreatedService_ownerId_group_nameKey_key" ON "CreatedService"("ownerId", "group", "nameKey");

-- AddForeignKey
ALTER TABLE "ServiceVisit" ADD CONSTRAINT "ServiceVisit_carId_fkey" FOREIGN KEY ("carId") REFERENCES "Car"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceItem" ADD CONSTRAINT "ServiceItem_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ServiceVisit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatedService" ADD CONSTRAINT "CreatedService_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Prisma can't write this one: a ready-made service, or the group and the name of a created one.
ALTER TABLE "ServiceItem" ADD CONSTRAINT "ServiceItem_one_service_check" CHECK (num_nonnulls("service", "createdGroup") = 1 AND ("createdGroup" IS NULL) = ("createdName" IS NULL));

-- For whoever opens the tables without reading the code.
COMMENT ON COLUMN "ServiceVisit"."occurredAt" IS 'When "hasTime" is false, only the day is true: it is the start of that day in "timeZone". See docs/adr/0016-date-and-time-zone.md';
COMMENT ON COLUMN "ServiceItem"."cost" IS 'In the currency of the car. Empty when nobody knows it, and zero when it was free';
COMMENT ON COLUMN "ServiceItem"."positions" IS 'Where on the car. Empty when the service has no position, or when nobody knows it';
