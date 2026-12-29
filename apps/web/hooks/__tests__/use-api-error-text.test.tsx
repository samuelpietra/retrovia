import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import { useApiErrorText } from '../use-api-error-text';

function ErrorMessage({ error }: { error: unknown }) {
  const apiErrorText = useApiErrorText();
  return <p>{apiErrorText(error)}</p>;
}

const answered = (status: number) => new ApiError(status, undefined);

test.each([
  [answered(HttpStatus.BAD_REQUEST), 'That did not work. Try again.'],
  [answered(HttpStatus.UNAUTHORIZED), 'Sign in to continue.'],
  [answered(HttpStatus.FORBIDDEN), "Your account can't do this."],
  [answered(HttpStatus.NOT_FOUND), 'This no longer exists.'],
  [answered(HttpStatus.UNPROCESSABLE_ENTITY), 'Check the highlighted fields.'],
  [
    answered(HttpStatus.TOO_MANY_REQUESTS),
    'Too many tries. Wait a minute and try again.',
  ],
  [
    answered(HttpStatus.INTERNAL_SERVER_ERROR),
    'Something broke on our side. Try again in a few minutes.',
  ],
  [
    answered(HttpStatus.SERVICE_UNAVAILABLE),
    'Something broke on our side. Try again in a few minutes.',
  ],
  [answered(HttpStatus.CONFLICT), 'That did not work. Try again.'],
  [
    new TypeError('Failed to fetch'),
    'Retrovia did not answer. Check your connection and try again.',
  ],
])('explains "%s" without technical words', async (error, text) => {
  await renderWithIntl(<ErrorMessage error={error} />);

  expect(screen.getByText(text)).toBeDefined();
});

test('explains an error in Portuguese', async () => {
  await renderWithIntl(
    <ErrorMessage error={answered(HttpStatus.UNAUTHORIZED)} />,
    'pt-BR',
  );

  expect(screen.getByText('Entre para continuar.')).toBeDefined();
});
