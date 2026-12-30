import { type NextRequest, NextResponse } from 'next/server';

export const LINK_TOKEN_COOKIE = 'link_token';

// Enough to load the page again. After that, the email still has the link.
const MAX_AGE_SECONDS = 10 * 60;

/**
 * Moves the token of a link from the address, which the browser keeps in its
 * history, to a cookie that only this page gets and no script can read.
 */
export function hideLinkToken({ nextUrl }: NextRequest, token: string) {
  const page = nextUrl.clone();
  page.search = '';
  const response = NextResponse.redirect(page);
  response.cookies.set(LINK_TOKEN_COOKIE, token, {
    httpOnly: true,
    maxAge: MAX_AGE_SECONDS,
    path: page.pathname,
    // Not strict, because the person comes from the site of their email.
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
