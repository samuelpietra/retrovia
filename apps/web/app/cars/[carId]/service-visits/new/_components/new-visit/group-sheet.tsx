import type { SavedService } from '@retrovia/shared/schemas/service-visit';
import { type ServiceGroup, servicesByGroup } from '@retrovia/shared/services';
import { mdiPlus } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import type { DraftItem, Item } from './draft';
import { Pick, pickService } from './pick-list';
import type { Sheet } from './sheets';

type GroupSheetProps = {
  group: ServiceGroup;
  items: DraftItem[];
  createdServices: SavedService[];
  onOpen: (sheet: Sheet) => void;
};

export function GroupSheet({
  group,
  items,
  createdServices,
  onOpen,
}: GroupSheetProps) {
  const t = useTranslations('newVisit');
  const tServices = useTranslations('services');
  const from: Sheet = { kind: 'group', group };
  const pick = (service: Item['service']) => () =>
    onOpen({ ...pickService(service, items, createdServices), from });

  return (
    <>
      <ul className="mt-2 mb-5 divide-y divide-rule">
        {servicesByGroup[group].map((service) => (
          <Pick
            key={service}
            name={tServices(`names.${service}`)}
            onClick={pick(service)}
          />
        ))}
        {createdServices
          .filter((created) => created.group === group)
          .map(({ name }) => (
            <Pick key={name} name={name} onClick={pick({ group, name })} />
          ))}
        <li>
          <button
            type="button"
            onClick={() =>
              onOpen({ kind: 'item', service: { group, name: '' }, from })
            }
            className="flex min-h-cta w-full items-center gap-2 text-control font-semibold"
          >
            <Icon path={mdiPlus} />
            <span className="pt-optical">{t('services.create')}</span>
          </button>
        </li>
      </ul>
      <DialogClose asChild>
        <Button variant="outline">{t('cancel')}</Button>
      </DialogClose>
    </>
  );
}
