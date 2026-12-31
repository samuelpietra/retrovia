import { useEffect, useRef } from 'react';
import type { SavedService } from '@retrovia/shared/schemas/service-visit';
import { serviceGroups } from '@retrovia/shared/services';
import { mdiDelete, mdiMagnify, mdiPlus, mdiArrowULeftTop } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Cost, Line, ServiceLine } from '@/app/cars/_components/service-line';
import { useServiceText } from '@/app/cars/_hooks/use-service-text';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { type DraftItem, getCreatedServices, putItem } from './draft';
import { GroupSheet } from './group-sheet';
import { ItemSheet } from './item-sheet';
import { LaborSheet } from './labor-sheet';
import { SearchSheet } from './search-sheet';
import type { Sheet } from './sheets';
import { StepTitle, type StepProps } from './step-title';

type ServicesStepProps = StepProps & {
  createdServices: SavedService[];
  sheet: Sheet | null;
  onSheetChange: (sheet: Sheet | null) => void;
};

export function ServicesStep({
  car,
  visit,
  title,
  createdServices,
  sheet,
  onSheetChange,
}: ServicesStepProps) {
  const t = useTranslations('newVisit');
  const tServices = useTranslations('services');
  const { name } = useServiceText();
  const { draft, change } = visit;
  const content = useRef<HTMLDivElement>(null);
  const opener = useRef<Element>(null);

  const changeItem = (id: number, changes: Partial<DraftItem>) =>
    change({
      items: draft.items.map((item) =>
        item.id === id ? { ...item, ...changes } : item,
      ),
    });
  const close = () => onSheetChange(null);
  const goBack = () => onSheetChange(sheet?.from ?? null);
  const sheetProps = {
    onOpen: onSheetChange,
    createdServices: getCreatedServices(createdServices, draft.items),
  };

  const focusSheet = () =>
    (
      content.current?.querySelector<HTMLElement>('[data-starts-focused]') ??
      content.current
    )?.focus();
  // One sheet takes the place of another without closing, so the focus has to
  // follow.
  const sheetKey = sheet
    ? JSON.stringify([
        sheet.kind,
        'service' in sheet && sheet.service,
        'group' in sheet && sheet.group,
      ])
    : '';
  useEffect(() => {
    if (sheetKey) focusSheet();
  }, [sheetKey]);

  function getSheetTitle() {
    switch (sheet?.kind) {
      case 'search':
        return t('services.search');
      case 'group':
        return tServices(`groups.${sheet.group}`);
      case 'labor':
        return tServices('labor');
      case 'item':
        return typeof sheet.service === 'object' && !sheet.service.name
          ? t('item.newIn', {
              group: tServices(`groups.${sheet.service.group}`),
            })
          : name(sheet.service);
    }
  }

  const isList = sheet?.kind === 'search' || sheet?.kind === 'group';
  const id = sheet?.kind === 'item' ? sheet.item?.id : undefined;
  const remove =
    id !== undefined
      ? () => changeItem(id, { isRemoved: true })
      : sheet?.kind === 'labor' && draft.laborCost !== undefined
        ? () => change({ isLaborRemoved: true })
        : undefined;

  return (
    <>
      <StepTitle ref={title}>{t('services.title')}</StepTitle>
      <button
        type="button"
        onClick={() => onSheetChange({ kind: 'search', query: '' })}
        className="mt-4 flex min-h-touch w-full items-center gap-2 rounded-control bg-fill px-3 text-start text-small font-semibold transition-colors hover:bg-rule"
      >
        <Icon path={mdiMagnify} className="size-5 text-muted" />
        <span className="pt-optical">{t('services.search')}</span>
      </button>
      <ul
        aria-label={t('services.groups')}
        className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {serviceGroups.map((group) => (
          <li key={group} className="grid">
            <button
              type="button"
              onClick={() => onSheetChange({ kind: 'group', group })}
              className="min-h-15.5 rounded-control bg-fill px-3 pt-optical text-start text-small font-semibold transition-colors hover:bg-rule"
            >
              {tServices(`groups.${group}`)}
            </button>
          </li>
        ))}
      </ul>
      {draft.items.length ? (
        <>
          <ul className="mt-3 divide-y divide-rule border-b border-rule">
            {draft.items.toReversed().map((item) => (
              <li key={item.id}>
                {item.isRemoved ? (
                  <Removed
                    name={name(item.service)}
                    onUndo={() => changeItem(item.id, { isRemoved: false })}
                  />
                ) : (
                  <ServiceLine
                    item={item}
                    currency={car.currency}
                    onOpen={() =>
                      onSheetChange({
                        kind: 'item',
                        service: item.service,
                        item,
                      })
                    }
                  />
                )}
              </li>
            ))}
            {draft.laborCost === undefined ? null : (
              <li>
                {draft.isLaborRemoved ? (
                  <Removed
                    name={tServices('labor')}
                    onUndo={() => change({ isLaborRemoved: false })}
                  />
                ) : (
                  <Line
                    title={tServices('labor')}
                    end={
                      <Cost value={draft.laborCost} currency={car.currency} />
                    }
                    onOpen={() => onSheetChange({ kind: 'labor' })}
                  />
                )}
              </li>
            )}
          </ul>
          {draft.laborCost === undefined ? (
            <button
              type="button"
              onClick={() => onSheetChange({ kind: 'labor' })}
              className="mt-1 flex min-h-touch items-center gap-1.5 text-body font-bold"
            >
              <Icon path={mdiPlus} className="size-5" />
              <span className="pt-optical underline underline-offset-4">
                {t('services.addLabor')}
              </span>
            </button>
          ) : null}
        </>
      ) : null}
      <Dialog open={sheet !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent
          ref={content}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            opener.current = document.activeElement;
            event.preventDefault();
            focusSheet();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const { current } = opener;
            const next = current?.isConnected ? current : title.current;
            (next as HTMLElement | null)?.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (!sheet?.from) return;
            event.preventDefault();
            goBack();
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className={isList ? 'text-step' : undefined}>
              {getSheetTitle()}
            </DialogTitle>
            {/* Away from the other buttons, so nobody taps it by mistake. */}
            {remove ? (
              <Button
                variant="quiet-danger"
                className="-my-2 shrink-0"
                onClick={() => {
                  remove();
                  close();
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Icon path={mdiDelete} className="size-5 -mt-optical" />
                  {t('remove')}
                </span>
              </Button>
            ) : null}
          </div>
          {sheet?.kind === 'search' ? (
            <SearchSheet
              {...sheetProps}
              query={sheet.query}
              items={draft.items}
              onQueryChange={(query) => onSheetChange({ ...sheet, query })}
            />
          ) : null}
          {sheet?.kind === 'group' ? (
            <GroupSheet
              {...sheetProps}
              group={sheet.group}
              items={draft.items}
            />
          ) : null}
          {sheet?.kind === 'item' ? (
            <ItemSheet
              {...sheetProps}
              key={sheetKey}
              sheet={sheet}
              currency={car.currency}
              items={draft.items}
              onBack={goBack}
              onSave={(item) => {
                change({ items: putItem(draft.items, item, sheet.item?.id) });
                close();
              }}
            />
          ) : null}
          {sheet?.kind === 'labor' ? (
            <LaborSheet
              cost={draft.laborCost}
              currency={car.currency}
              onSave={(laborCost) => {
                change({ laborCost, isLaborRemoved: false });
                close();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Removed({ name, onUndo }: { name: string; onUndo: () => void }) {
  const t = useTranslations('newVisit');
  return (
    <div className="flex min-h-14 items-center justify-between gap-4">
      <s className="pt-optical text-control font-semibold text-muted">{name}</s>
      <button
        type="button"
        aria-label={t('undoItem', { name })}
        onClick={onUndo}
        className="flex min-h-touch shrink-0 items-center gap-1.5 text-small font-bold"
      >
        <Icon path={mdiArrowULeftTop} className="size-4.5" />
        <span className="pt-optical">{t('undo')}</span>
      </button>
    </div>
  );
}
