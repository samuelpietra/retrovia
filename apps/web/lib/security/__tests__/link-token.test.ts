import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';
import { hideLinkToken, LINK_TOKEN_COOKIE } from '../link-token';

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
    expect(page.pathname + page.search).toMatch(
      /^\/new-password\/[\da-f-]{36}$/,
    );
    expect(response?.cookies.get(LINK_TOKEN_COOKIE)).toMatchObject({
      value: token,
      path: page.pathname,
    });
    return page.pathname;
  });

  expect(first).not.toBe(second);
});
