import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AccountEmails } from './account-emails.js';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';

@Module({
  imports: [EmailModule, PrismaModule],
  controllers: [AccountsController],
  providers: [AccountEmails, AccountsService],
})
export class AccountsModule {}
