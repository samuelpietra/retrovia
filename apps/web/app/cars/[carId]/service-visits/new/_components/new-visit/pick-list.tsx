import type { SavedService } from '@retrovia/shared/schemas/service-visit';
import { positionsByService } from '@retrovia/shared/services';
import { mdiChevronRight } from '@mdi/js';
import { Icon } from '@/components/ui/icon';
import { type DraftItem, isSameService, type Item } from './draft';
import type { Sheet } from './sheets';

/**
 * A service without positions can only be in the visit once, so picking it again
 * opens the one that is there.
 */
export function pickService(
  service: Item['service'],
  items: readonly DraftItem[],
  createdServices: readonly SavedService[],
): Omit<Extract<Sheet, { kind: 'item' }>, 'from'> {
  const hasPositions =
    typeof service === 'string'
      ? Boolean(positionsByService[service])
      : createdServices.some(
          (created) => created.split && isSameService(created, service),
        );
  const item = hasPositions
    ? undefined
    : items.find(
        (other) => !other.isRemoved && isSameService(other.service, service),
      );
  return { kind: 'item', service, item };
}

type PickProps = { name: string; detail?: string; onClick: () => void };

export function Pick({ name, detail, onClick }: PickProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-cta w-full items-center justify-between gap-3 py-1.5 text-start"
      >
        <span className="pt-optical text-control">
          {name}
          {detail ? (
            <span className="block text-hint text-muted">{detail}</span>
          ) : null}
        </span>
        <Icon
          path={mdiChevronRight}
          className="-me-1.5 text-muted rtl:-scale-x-100"
        />
      </button>
    </li>
  );
}
