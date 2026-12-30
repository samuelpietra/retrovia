import { fireEvent, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';
import { PasswordTip } from '../password-tip';

test('opens with the suggestion ready, so nothing changes in sight', async () => {
  await renderWithIntl(<PasswordTip onUse={() => {}} onUsed={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Tip' }));

  const dialog = await screen.findByRole('dialog');

  expect(dialog.textContent).toMatch(/[a-z]-\d\d/);
  expect(dialog.querySelector(':disabled')).toBeNull();
});
