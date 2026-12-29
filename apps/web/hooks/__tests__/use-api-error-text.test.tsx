import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { renderWithIntl } from '@/test/render-with-intl';
import { useApiErrorText } from '../use-api-error-text';

function ErrorMessage({ error }: { error: unknown }) {
  const apiErrorText = useApiErrorText();
  return <p>{apiErrorText(error)}</p>;
}

const answered = (status: number) => new ApiError(status, undefined);
const refusedField = new ApiError(400, {
  errors: [{ field: 'odometer', code: 'isInt' }],
});

test.each([
  [refusedField, 'Check the highlighted fields.'],
  [answered(400), 'That did not work. Try again.'],
  [answered(401), 'Sign in to continue.'],
  [answered(403), "Your account can't do this."],
  [answered(404), 'This no longer exists.'],
  [answered(429), 'Too many tries. Wait a minute and try again.'],
  [answered(500), 'Something broke on our side. Try again in a few minutes.'],
  [answered(503), 'Something broke on our side. Try again in a few minutes.'],
  [answered(418), 'That did not work. Try again.'],
  [
    new TypeError('Failed to fetch'),
    'Retrovia did not answer. Check your connection and try again.',
  ],
])('explains "%s" without technical words', async (error, text) => {
  await renderWithIntl(<ErrorMessage error={error} />);

  expect(screen.getByText(text)).toBeDefined();
});

test('explains an error in Portuguese', async () => {
  await renderWithIntl(<ErrorMessage error={answered(401)} />, 'pt-BR');

  expect(screen.getByText('Entre para continuar.')).toBeDefined();
});
