import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import LayoutError from '../global-error';

vi.mock('next/font/google', () => ({
  Overpass: () => ({ variable: 'overpass' }),
}));

let root: Root;

afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
});

// It brings its own <html>, so it takes the place of the whole document.
function open(pageLanguage: string, browserLanguages: string[]) {
  document.documentElement.lang = pageLanguage;
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(browserLanguages);
  root = createRoot(document);
  act(() => root.render(<LayoutError retry={() => undefined} />));
}

test.each([
  ['the page', 'pt-BR', ['en-US'], 'Algo deu errado', 'pt-BR'],
  ['the browser', '', ['pt-PT', 'en'], 'Algo deu errado', 'pt-BR'],
  ['the browser', '', ['fr', 'en-GB'], 'Something went wrong', 'en'],
])(
  'without the layout, follows the language of %s',
  (_, page, browser, title, lang) => {
    open(page, browser);

    expect(screen.getByRole('heading', { name: title })).toBeDefined();
    expect(document.title).toBe(`${title} · Retrovia`);
    expect(document.documentElement.lang).toBe(lang);
  },
);
