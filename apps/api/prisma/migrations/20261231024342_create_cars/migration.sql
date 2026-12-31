-- CreateEnum
CREATE TYPE "Fuel" AS ENUM ('gasoline', 'ethanol', 'flex', 'diesel');

-- CreateEnum
CREATE TYPE "DistanceUnit" AS ENUM ('kilometer', 'mile');

-- CreateEnum
CREATE TYPE "VolumeUnit" AS ENUM ('liter', 'gallon');

-- CreateTable
CREATE TABLE "Car" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "version" TEXT,
    "yearBuilt" INTEGER NOT NULL,
    "modelYear" INTEGER NOT NULL,
    "plate" TEXT,
    "odometerKm" DECIMAL(12,3) NOT NULL,
    "fuel" "Fuel" NOT NULL,
    "distanceUnit" "DistanceUnit" NOT NULL,
    "volumeUnit" "VolumeUnit" NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Car_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Car_ownerId_idx" ON "Car"("ownerId");

-- AddForeignKey
ALTER TABLE "Car" ADD CONSTRAINT "Car_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- For whoever opens the table without reading the code.
COMMENT ON COLUMN "Car"."odometerKm" IS 'Kilometers, also for a car in miles. 50 km is 50.000, fifty: the 3 decimal places keep distances in miles exact. See docs/adr/0015-money-and-units.md';
