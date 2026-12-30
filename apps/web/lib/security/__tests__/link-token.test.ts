import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';
import { hideLinkToken, LINK_TOKEN_COOKIE } from '../link-token';

function open(address: string) {
  return hideLinkToken(new NextRequest(`https://retrovia.example${address}`));
}

test.each(['/confirm-email', '/new-password'])(
  'moves the token to a cookie that only %s gets',
  (page) => {
    const response = open(`${page}?token=a-token`);

    expect(response?.headers.get('location')).toBe(
      `https://retrovia.example${page}`,
    );
    expect(response?.cookies.get(LINK_TOKEN_COOKIE)).toMatchObject({
      value: 'a-token',
      path: page,
      httpOnly: true,
      maxAge: 600,
    });
  },
);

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
