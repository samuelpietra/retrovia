import { screen } from '@testing-library/react';
import { useFormatter } from 'next-intl';
import { expect, test } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';

function FillUp() {
  const format = useFormatter();
  return (
    <p>
      {format.dateTime(new Date('2026-12-22T14:30:00Z'), { dateStyle: 'long' })}
      {' / '}
      {format.number(1234.5, { minimumFractionDigits: 2 })}
    </p>
  );
}

test.each([
  ['en', 'December 22, 2026 / 1,234.50'],
  ['pt-BR', '22 de dezembro de 2026 / 1.234,50'],
] as const)(
  '%s writes a date and a number its own way',
  async (locale, text) => {
    await renderWithIntl(<FillUp />, locale);

    expect(screen.getByText(text)).toBeDefined();
  },
);
