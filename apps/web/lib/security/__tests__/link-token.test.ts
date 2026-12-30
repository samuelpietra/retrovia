import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';
import {
  getLinkTokenCookie,
  hideLinkToken,
  LINK_TOKEN_COOKIE,
} from '../link-token';

function open(address: string) {
  return hideLinkToken(new NextRequest(`https://retrovia.example${address}`));
}

test('moves the token to a cookie that only its page gets', () => {
  const response = open('/confirm-email?token=a-token');

  expect(response?.headers.get('location')).toBe(
    'https://retrovia.example/confirm-email',
  );
  expect(response?.cookies.get(LINK_TOKEN_COOKIE)).toMatchObject({
    value: 'a-token',
    path: '/confirm-email',
    httpOnly: true,
    maxAge: 600,
  });
});

test('a broken link never opens the previous one', () => {
  const response = open(`/confirm-email?token=${'a'.repeat(5000)}`);

  expect(response?.cookies.get(LINK_TOKEN_COOKIE)).toMatchObject({
    value: '',
    maxAge: 0,
  });
});

test.each(['/?token=chosen-by-another-site', '/confirm-email'])(
  'leaves %s alone',
  (address) => {
    expect(open(address)).toBeNull();
  },
);

test('each link to a new password has its own address and cookie', () => {
  const [first, second] = ['one', 'two'].map((token) => {
    const response = open(`/new-password?token=${token}`);
    const page = new URL(response?.headers.get('location') ?? '');
    const [, link = ''] =
      /^\/new-password\/([\da-f-]{36})$/.exec(page.pathname + page.search) ??
      [];
    expect(response?.cookies.get(getLinkTokenCookie(link))).toMatchObject({
      value: token,
      path: '/new-password',
    });
    return link;
  });

  expect(first).not.toBe(second);
});

test('many links never push the session out of the browser', () => {
  const links = ['1', '2', '3', '4', '5'].map(getLinkTokenCookie);
  const response = hideLinkToken(
    new NextRequest('https://retrovia.example/new-password?token=a-token', {
      headers: {
        Cookie: ['session', ...links].map((name) => `${name}=x`).join('; '),
      },
    }),
  );

  const erased = response?.cookies.getAll().filter(({ value }) => !value);
  expect(erased).toMatchObject([
    { name: links[0], path: '/new-password', maxAge: 0 },
  ]);
});
