import { type NextRequest, NextResponse } from 'next/server';
import { buildContentSecurityPolicy } from './lib/security/content-security-policy';
import { hideLinkToken } from './lib/security/link-token';

export function proxy(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  if (token !== null) return hideLinkToken(request, token);

  const policy = buildContentSecurityPolicy(crypto.randomUUID());

  // Next reads the nonce from the request and puts it in its own inline scripts.
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  // The API sends its own policy, and static files don't run anything.
  matcher: '/((?!api/|_next/static/|_next/image$).*)',
};
