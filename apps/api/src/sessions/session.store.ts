import { type SessionData, Store } from 'express-session';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { getCookieSettings } from '../security/cookie.js';
import { hashToken } from '../security/hash-token.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Without opening the app. Each day of use starts the count again. */
export const SESSION_LIFETIME_MS = 30 * DAY_MS;

declare module 'express-session' {
  interface SessionData {
    accountId: string;
    expiresAt: Date;
  }
}

type Done = (error?: unknown) => void;

export class SessionStore extends Store {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cookie: ReturnType<typeof getCookieSettings>['options'],
  ) {
    super();
  }

  override get(
    id: string,
    done: (error: unknown, session?: SessionData | null) => void,
  ): void {
    this.prisma.session
      .findUnique({
        where: { idHash: hashToken(id), expiresAt: { gt: new Date() } },
      })
      .then((session) => {
        if (!session) return null;
        const { accountId, expiresAt } = session;
        return {
          accountId,
          expiresAt,
          cookie: {
            ...this.cookie,
            originalMaxAge: SESSION_LIFETIME_MS,
            expires: expiresAt,
          },
        };
      })
      .then((session) => done(null, session), done);
  }

  /** Only a new session is saved. After that, it can only be renewed or deleted. */
  override set(
    id: string,
    { accountId, expiresAt }: SessionData,
    done: Done = () => {},
  ): void {
    this.prisma.session
      .create({ data: { idHash: hashToken(id), accountId, expiresAt } })
      .then(() => done(), done);
  }

  override destroy(id: string, done: Done = () => {}): void {
    this.prisma.session
      .deleteMany({ where: { idHash: hashToken(id) } })
      .then(() => done(), done);
  }

  /** Runs on every request, but writes once a day. */
  override touch(
    id: string,
    { expiresAt }: SessionData,
    done: Done = () => {},
  ): void {
    const renewed = new Date(Date.now() + SESSION_LIFETIME_MS);
    if (renewed.getTime() - expiresAt.getTime() < DAY_MS) {
      done();
      return;
    }
    this.prisma.session
      .updateMany({
        where: { idHash: hashToken(id) },
        data: { expiresAt: renewed },
      })
      .then(() => done(), done);
  }
}
