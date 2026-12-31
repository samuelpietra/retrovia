import {
  type SavedService,
  SERVICE_NAME_MAX_LENGTH,
} from '@retrovia/shared/schemas/service-visit';
import { serviceGroups, servicesByGroup } from '@retrovia/shared/services';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { DraftItem } from './draft';
import { Pick, pickService } from './pick-list';
import { type Findable, searchServices } from './search-services';
import type { Sheet } from './sheets';

type SearchSheetProps = {
  query: string;
  onQueryChange: (query: string) => void;
  items: DraftItem[];
  createdServices: SavedService[];
  onOpen: (sheet: Sheet) => void;
};

export function SearchSheet({
  query,
  onQueryChange,
  items,
  createdServices,
  onOpen,
}: SearchSheetProps) {
  const t = useTranslations('newVisit');
  const tServices = useTranslations('services');
  const from: Sheet = { kind: 'search', query };

  const all = serviceGroups.flatMap((group): Findable[] => {
    const shared = { group, groupName: tServices(`groups.${group}`) };
    return [
      ...servicesByGroup[group].map((service) => ({
        ...shared,
        service,
        name: tServices(`names.${service}`),
        otherWords: tServices(`otherWords.${service}`),
      })),
      ...createdServices
        .filter((created) => created.group === group)
        .map(({ name }) => ({
          ...shared,
          service: { group, name },
          name,
          otherWords: '',
        })),
    ];
  });
  const found = searchServices(all, query, tServices('emptyWords'));

  return (
    <>
      <Input
        data-starts-focused
        aria-label={t('services.search')}
        autoComplete="off"
        maxLength={SERVICE_NAME_MAX_LENGTH}
        value={query}
        onChange={({ target }) => onQueryChange(target.value)}
        onClear={() => onQueryChange('')}
        clearLabel={t('services.clearSearch')}
      />
      <div className="mt-1.5 mb-4 sheet-list">
        <div role="status">
          {found.length ? null : (
            <p className="pt-3.5 pb-2 text-small">
              <strong className="block text-control">
                {t('services.notFound')}
              </strong>
              <span className="text-muted">{t('services.createIn')}</span>
            </p>
          )}
        </div>
        <ul className="divide-y divide-rule">
          {found.map(({ service, name, group, groupName }) => (
            <Pick
              key={`${group}:${name}`}
              name={name}
              detail={groupName}
              onClick={() =>
                onOpen({
                  ...pickService(service, items, createdServices),
                  from,
                })
              }
            />
          ))}
          {found.length
            ? null
            : serviceGroups.map((group) => (
                <Pick
                  key={group}
                  name={tServices(`groups.${group}`)}
                  onClick={() =>
                    onOpen({
                      kind: 'item',
                      service: { group, name: '' },
                      name: startWithCapital(query.trim()),
                      from,
                    })
                  }
                />
              ))}
        </ul>
      </div>
      <DialogClose asChild>
        <Button variant="outline">{t('cancel')}</Button>
      </DialogClose>
    </>
  );
}

const startWithCapital = (text: string) =>
  text.replace(/^./u, (first) => first.toLocaleUpperCase());
