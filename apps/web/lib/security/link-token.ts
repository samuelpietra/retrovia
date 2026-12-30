import { type NextRequest, NextResponse } from 'next/server';
import { confirmationLinkSchema } from '@retrovia/shared/schemas/confirm-email';

export const LINK_TOKEN_COOKIE = 'link_token';

// The pages that an email leads to with a token.
const PAGES = ['/confirm-email', '/new-password'];

// Enough to load the page again. After that, the email still has the link.
const MAX_AGE_SECONDS = 10 * 60;

/**
 * Moves the token of a link from the address, which the browser keeps in its
 * history, to a cookie that only its page gets and no script can read.
 */
export function hideLinkToken({ nextUrl }: NextRequest) {
  const token = nextUrl.searchParams.get('token');
  if (!PAGES.includes(nextUrl.pathname) || token === null) return null;

  const page = nextUrl.clone();
  page.search = '';
  const response = NextResponse.redirect(page);
  // A broken link erases the cookie, so it never opens the previous one.
  const works = confirmationLinkSchema.safeParse({ token }).success;
  response.cookies.set(LINK_TOKEN_COOKIE, works ? token : '', {
    httpOnly: true,
    maxAge: works ? MAX_AGE_SECONDS : 0,
    path: page.pathname,
    // Not strict, because the person comes from the site of their email.
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
