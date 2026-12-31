import {
  getWorkKeys,
  type NewServiceItem,
  type NewServiceVisit,
  type SavedService,
} from '@retrovia/shared/schemas/service-visit';
import { getServiceNameKey, getSplit } from '@retrovia/shared/services';

export type Item = NewServiceItem;
/** Something taken out stays crossed out until the person moves on. */
export type DraftItem = Item & { id: number; isRemoved: boolean };

export type Draft = Pick<NewServiceVisit, 'date'> & {
  time: string;
  /** The form filled in the time, so another day empties it. */
  isTimeOurs: boolean;
  /** The person types only the number. */
  odometer?: number;
  shop: string;
  address: string;
  items: DraftItem[];
  laborCost?: number;
  isLaborRemoved: boolean;
  notes: string;
};

export function getClock(now = new Date()) {
  const two = (part: number) => String(part).padStart(2, '0');
  return {
    date: `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`,
    time: `${two(now.getHours())}:${two(now.getMinutes())}`,
  };
}

export const startDraft = (): Draft => ({
  ...getClock(),
  isTimeOurs: true,
  shop: '',
  address: '',
  items: [],
  isLaborRemoved: false,
  notes: '',
});

export function changeDate(draft: Draft, date: string): Partial<Draft> {
  if (!draft.isTimeOurs) return { date };
  const now = getClock();
  return { date, time: date === now.date ? now.time : '' };
}

export const getItems = (draft: Pick<Draft, 'items'>) =>
  draft.items.filter(({ isRemoved }) => !isRemoved);

export const getLaborCost = (draft: Draft) =>
  draft.isLaborRemoved ? undefined : draft.laborCost;

/** Nothing when no cost is known. */
export function getTotal(draft: Draft) {
  const costs = [
    ...getItems(draft).map(({ cost }) => cost),
    getLaborCost(draft),
  ].filter((cost) => cost !== undefined);
  return costs.length ? costs.reduce((sum, cost) => sum + cost, 0) : undefined;
}

/** What was crossed out goes away for good when the person moves on. */
export const tidy = (draft: Draft): Draft => ({
  ...draft,
  items: getItems(draft),
  laborCost: getLaborCost(draft),
  isLaborRemoved: false,
});

export const isRepeated = (
  items: readonly DraftItem[],
  item: Item,
  id?: number,
) => {
  const keys = getWorkKeys(item);
  return items.some(
    (other) =>
      !other.isRemoved &&
      other.id !== id &&
      getWorkKeys(other).some((key) => keys.includes(key)),
  );
};

/** Adding again what was crossed out takes its place, so undo never brings a second one. */
export function putItem(
  items: readonly DraftItem[],
  item: Item,
  id?: number,
): DraftItem[] {
  const replaced = items.filter(
    (other) => other.id === id || (other.isRemoved && isSamePlace(other, item)),
  );
  const [first] = replaced;
  const put: DraftItem = {
    ...item,
    id: first?.id ?? Math.max(0, ...items.map(({ id }) => id)) + 1,
    isRemoved: false,
  };
  return first
    ? items.flatMap((other) =>
        other === first ? [put] : replaced.includes(other) ? [] : [other],
      )
    : [...items, put];
}

export const isSameService = (a: Item['service'], b: Item['service']) =>
  getWorkKeys({ service: a, positions: [] })[0] ===
  getWorkKeys({ service: b, positions: [] })[0];

function isSamePlace(a: Item, b: Item) {
  return (
    isSameService(a.service, b.service) &&
    (!a.positions.length ||
      !b.positions.length ||
      a.positions.some((position) => b.positions.includes(position)))
  );
}

/** What the person created before, and in this visit. */
export function getCreatedServices(
  saved: readonly SavedService[],
  items: readonly DraftItem[],
): SavedService[] {
  const known = new Map<string, SavedService>();
  const add = ({ group, name, split }: SavedService) => {
    const key = `${group}:${getServiceNameKey(name)}`;
    const before = known.get(key);
    known.set(key, {
      group,
      name: before?.name ?? name,
      split: split ?? before?.split ?? null,
    });
  };
  saved.forEach(add);
  items.forEach(({ service, positions, isRemoved }) => {
    if (typeof service === 'object' && !isRemoved) {
      add({ ...service, split: getSplit(positions) ?? null });
    }
  });
  return [...known.values()];
}
