import type { ServiceGroup } from '@retrovia/shared/services';
import type { DraftItem, Item } from './draft';

/** Where a sheet leads back to, when another one opened it. */
type From = { from?: Sheet };

export type ItemTarget = {
  kind: 'item';
  /** One that the person is creating has no name yet. */
  service: Item['service'];
  /** What the fields start with. With an `id`, it is a line of the visit. */
  item?: Partial<DraftItem>;
  /** What the person typed in the search. */
  name?: string;
};

export type Sheet = From &
  (
    | { kind: 'search'; query: string }
    | { kind: 'group'; group: ServiceGroup }
    | { kind: 'labor' }
    | ItemTarget
  );
