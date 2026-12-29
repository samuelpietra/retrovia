import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword } from './password/hash-password.js';
import type { SignUpDto } from './sign-up.dto.js';

@Injectable()
export class AccountsService {
  private readonly logger = new Logger(AccountsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async signUp({ email, password }: SignUpDto): Promise<void> {
    const normalizedEmail = email.toLowerCase();
    // Before looking for the account: a faster answer would reveal that it exists.
    const passwordHash = await hashPassword(password);

    const { count } = await this.prisma.account.createMany({
      data: { email: normalizedEmail, passwordHash },
      skipDuplicates: true,
    });
    if (count === 0) {
      await this.logRepeatedSignUp(normalizedEmail);
    }
  }

  private async logRepeatedSignUp(email: string): Promise<void> {
    const account = await this.prisma.account.findUnique({
      where: { email },
      select: { id: true },
    });
    this.logger.log(`Repeated sign-up for account ${account?.id}`);
  }
}
