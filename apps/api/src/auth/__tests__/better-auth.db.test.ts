import { expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { createBetterAuth } from '../better-auth.js';

test('looking for a code keeps the expired links, which can still ask for another', async () => {
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  const prisma = new PrismaService();
  await prisma.verification.create({
    data: { identifier: 'link', value: 'account', expiresAt: new Date(0) },
  });

  const { internalAdapter } = await createBetterAuth(prisma).$context;
  await internalAdapter.findVerificationValue('any');

  expect(await prisma.verification.count()).toBe(1);
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});
