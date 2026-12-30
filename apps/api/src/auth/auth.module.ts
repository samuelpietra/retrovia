import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { BETTER_AUTH, createBetterAuth } from './better-auth.js';

@Module({
  imports: [PrismaModule],
  providers: [
    AuthService,
    {
      provide: BETTER_AUTH,
      inject: [PrismaService],
      useFactory: async (prisma: PrismaService) => {
        const auth = createBetterAuth(prisma);
        // A wrong setting stops the API here, not on the first sign-in.
        await auth.$context;
        return auth;
      },
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
