import { type NextRequest, NextResponse } from 'next/server';
import { confirmationLinkSchema } from '@retrovia/shared/schemas/confirm-email';

export const LINK_TOKEN_COOKIE = 'link_token';

const NEW_PASSWORD_PAGE = '/new-password';
// The pages that an email leads to with a token.
const PAGES = ['/confirm-email', NEW_PASSWORD_PAGE];

// Enough to load the page again. After that, the email still has the link.
const MAX_AGE_SECONDS = 10 * 60;

// Many cookies would push the session out of the browser.
const MAX_OPEN_LINKS = 5;

/** With two links open, each address finds its own token. */
export const getLinkTokenCookie = (link: string) =>
  `${LINK_TOKEN_COOKIE}_${link}`;

/**
 * Moves the token of a link from the address, which the browser keeps in its
 * history, to a cookie that only its page gets and no script can read.
 */
export function hideLinkToken({ nextUrl, cookies }: NextRequest) {
  const path = nextUrl.pathname;
  const token = nextUrl.searchParams.get('token');
  if (!PAGES.includes(path) || token === null) return null;

  const page = nextUrl.clone();
  page.search = '';
  let name = LINK_TOKEN_COOKIE;
  let oldest: string[] = [];
  if (path === NEW_PASSWORD_PAGE) {
    const link = crypto.randomUUID();
    page.pathname += `/${link}`;
    name = getLinkTokenCookie(link);
    oldest = cookies
      .getAll()
      .map((cookie) => cookie.name)
      .filter((name) => name.startsWith(getLinkTokenCookie('')))
      .slice(0, 1 - MAX_OPEN_LINKS);
  }

  const response = NextResponse.redirect(page);
  for (const name of oldest) {
    response.cookies.set(name, '', { maxAge: 0, path });
  }
  // A broken link erases the cookie, so it never opens the previous one.
  const works = confirmationLinkSchema.safeParse({ token }).success;
  response.cookies.set(name, works ? token : '', {
    httpOnly: true,
    maxAge: works ? MAX_AGE_SECONDS : 0,
    path,
    // Not strict, because the person comes from the site of their email.
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
