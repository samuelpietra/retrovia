-- AlterTable: an account becomes a user, and keeps its id.
ALTER TABLE "Account" RENAME TO "User";
ALTER TABLE "User" RENAME CONSTRAINT "Account_pkey" TO "User_pkey";
ALTER INDEX "Account_email_key" RENAME TO "User_email_key";
ALTER TABLE "User" ADD COLUMN "name" TEXT NOT NULL DEFAULT '',
ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "image" TEXT;
UPDATE "User" SET "emailVerified" = "emailConfirmedAt" IS NOT NULL;

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "providerId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "password" TEXT,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- The passwords move with their dates.
INSERT INTO "Account" ("id", "userId", "providerId", "accountId", "password", "createdAt", "updatedAt")
SELECT gen_random_uuid(), "id", 'credential', "id", "passwordHash", "createdAt", "updatedAt" FROM "User";

ALTER TABLE "User" DROP COLUMN "passwordHash",
DROP COLUMN "emailConfirmedAt";

-- CreateTable
CREATE TABLE "Verification" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- The links that were already sent keep working.
INSERT INTO "Verification" ("id", "identifier", "value", "expiresAt", "updatedAt")
SELECT gen_random_uuid(), 'confirm-email:' || "accountId", "tokenHash", "expiresAt", CURRENT_TIMESTAMP FROM "EmailConfirmation";

-- DropTable
DROP TABLE "EmailConfirmation";

-- CreateIndex
CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "Account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
