import { requireEnv } from '../config/require-env.js';

/** `Secure` wherever the web app has HTTPS, so production always has it. */
export function getCookieSettings() {
  const secure = new URL(requireEnv('WEB_URL')).protocol === 'https:';
  return {
    // Browsers refuse this prefix from a subdomain or without `Secure`.
    prefix: secure ? '__Host-' : '',
    options: { httpOnly: true, sameSite: 'lax', path: '/', secure },
  } as const;
}

/** Only for our own values, which never need decoding. */
export function readCookie(
  header: string | undefined,
  name: string,
): string | undefined {
  return header
    ?.split('; ')
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}
