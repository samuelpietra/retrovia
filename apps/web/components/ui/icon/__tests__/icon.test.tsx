import { mdiWrench } from '@mdi/js';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Icon } from '../icon';

test('draws the path and stays out of the accessibility tree', () => {
  const { container } = render(<Icon path={mdiWrench} />);
  const svg = container.querySelector('svg');

  expect(svg?.getAttribute('aria-hidden')).toBe('true');
  expect(svg?.querySelector('path')?.getAttribute('d')).toBe(mdiWrench);
});
