import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { renderWithIntl } from '@/test/render-with-intl';
import { useFieldErrorText } from '../use-field-error-text';

function OdometerField({ code }: { code: string }) {
  const fieldErrorText = useFieldErrorText();
  return (
    <Field label="Odometer" error={fieldErrorText(code)}>
      <Input />
    </Field>
  );
}

test.each([
  ['en', 'Enter a whole number.'],
  ['pt-BR', 'Digite um número inteiro.'],
] as const)('explains a code from the API in %s', async (locale, text) => {
  await renderWithIntl(<OdometerField code="isInt" />, locale);

  expect(screen.getByText(text)).toBeDefined();
});

test('still says something about a code it does not know', async () => {
  await renderWithIntl(<OdometerField code="isIBAN" />);

  expect(screen.getByText('Check this field.')).toBeDefined();
});
