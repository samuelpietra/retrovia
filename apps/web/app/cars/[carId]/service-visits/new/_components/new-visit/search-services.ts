import type { ServiceGroup } from '@retrovia/shared/services';
import type { Item } from './draft';

export type Findable = {
  service: Item['service'];
  group: ServiceGroup;
  name: string;
  groupName: string;
  /** Other words people use for it. They only help the search and never show. */
  otherWords: string;
};

// Such as the "s" of a plural. Shorter words, such as "gas", keep theirs.
const SHORT_WORD = 3;

const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const split = (text: string) => simplify(text).split(' ').filter(Boolean);

/**
 * Ignores accents, plurals and words that say nothing, such as "change". The
 * name counts more than its group or another word for it.
 */
export function searchServices(
  all: readonly Findable[],
  query: string,
  emptyWords: string,
): Findable[] {
  const typed = split(query);
  if (!typed.length) {
    if (query.trim()) return [];
    return all.toSorted((a, b) => a.name.localeCompare(b.name));
  }

  const empty = split(emptyWords);
  const useful = typed.filter((word) => !empty.includes(word));
  const words = (useful.length ? useful : typed).map((word) =>
    word.length > SHORT_WORD ? word.replace(/s$/, '') : word,
  );
  function rank({ name, groupName, otherWords }: Findable) {
    const own = split(name)
      .filter((word) => !useful.length || !empty.includes(word))
      .join(' ');
    if (words.every((word) => own.includes(word))) {
      return own.startsWith(words[0]!) ? 0 : 1;
    }
    const wide = simplify(`${name} ${otherWords} ${groupName}`);
    return words.every((word) => wide.includes(word)) ? 2 : 3;
  }
  return all
    .map((found) => ({ found, rank: rank(found) }))
    .filter(({ rank }) => rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map(({ found }) => found);
}
