import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import type { Currency } from '@retrovia/shared/currencies';
import {
  type SavedService,
  SERVICE_DETAIL_MAX_LENGTH,
  SERVICE_NAME_MAX_LENGTH,
  SERVICES_MAX,
} from '@retrovia/shared/schemas/service-visit';
import {
  getSplit,
  type Position,
  positionsByService,
  positionsBySplit,
  servicesByGroup,
} from '@retrovia/shared/services';
import { useLocale, useTranslations } from 'next-intl';
import { Count } from '@/components/count';
import { MoneyInput } from '@/components/money-input';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  type DraftItem,
  getItems,
  isRepeated,
  isSameService,
  type Item,
} from './draft';
import { PositionFields } from './position-fields';
import type { ItemTarget, Sheet } from './sheets';

/** Up to 9,999,999.99, which is more than any car. */
export const MONEY_DIGITS = 9;

type ItemSheetProps = {
  sheet: ItemTarget & { from?: Sheet };
  currency: Currency;
  items: DraftItem[];
  createdServices: SavedService[];
  onSave: (item: Item) => void;
  onBack: () => void;
  onOpen: (sheet: Sheet) => void;
};

type Problem = 'name' | 'positions' | 'repeated' | 'full';

export function ItemSheet({
  sheet,
  currency,
  items,
  createdServices,
  onSave,
  onBack,
  onOpen,
}: ItemSheetProps) {
  const t = useTranslations('newVisit');
  const tItem = useTranslations('newVisit.item');
  const tServices = useTranslations('services');
  const locale = useLocale();
  const form = useRef<HTMLFormElement>(null);
  const { service, item: before } = sheet;
  const isNew = before?.id === undefined;

  const group = typeof service === 'object' ? service.group : undefined;
  const isNaming = typeof service === 'object' && !service.name;
  const ready =
    typeof service === 'string' ? positionsByService[service] : undefined;

  const [name, setName] = useState(sheet.name ?? '');
  const [positions, setPositions] = useState<Position[]>(
    before?.positions ?? [],
  );
  const [split, setSplit] = useState(
    () =>
      // An old item opens the way it was saved.
      getSplit(positions) ??
      createdServices.find(
        (created) => !isNaming && isSameService(created, service),
      )?.split ??
      undefined,
  );
  const [detail, setDetail] = useState(before?.detail ?? '');
  const [cost, setCost] = useState(before?.cost);
  const [problem, setProblem] = useState<Problem>();

  const options: readonly Position[] = group
    ? split
      ? positionsBySplit[split]
      : []
    : (ready?.options ?? []);

  function fail(problem: Problem) {
    flushSync(() => setProblem(problem));
    form.current
      ?.querySelector<HTMLElement>(
        'input[aria-invalid="true"], [aria-invalid="true"] input',
      )
      ?.focus();
  }

  function save(isPositionUnknown = false) {
    const item: Item = {
      service,
      positions,
      detail: detail.trim() || undefined,
      cost,
    };
    const typed = name.trim().replace(/\s+/g, ' ');
    if (isNaming && group) {
      if (!typed) return fail('name');
      const isTyped = (other: string) =>
        typed.localeCompare(other, locale, { sensitivity: 'base' }) === 0;
      // A name that is already in the group picks that one.
      const known = servicesByGroup[group].find((service) =>
        isTyped(tServices(`names.${service}`)),
      );
      if (known && positionsByService[known]) {
        return onOpen({
          kind: 'item',
          service: known,
          item: { detail, cost },
          from: sheet.from,
        });
      }
      item.service = known ?? {
        group,
        name:
          createdServices.find(
            (created) => created.group === group && isTyped(created.name),
          )?.name ?? typed,
      };
      if (known) item.positions = [];
    }

    const wasUnknown = !isNew && !before.positions?.length;
    if (
      ready?.asked &&
      !positions.length &&
      !isPositionUnknown &&
      !wasUnknown
    ) {
      return fail('positions');
    }
    if (isRepeated(items, item, before?.id)) return fail('repeated');
    if (isNew && getItems({ items }).length >= SERVICES_MAX) {
      return fail('full');
    }
    onSave(item);
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save();
  };
  const repeated = problem === 'repeated' ? tItem('errors.repeated') : null;

  return (
    <form
      ref={form}
      noValidate
      onSubmit={submit}
      onChange={() => setProblem(undefined)}
    >
      {isNaming ? (
        <Field
          className="pt-5"
          label={tItem('name')}
          hint={tItem('onlyYours')}
          corner={<Count text={name} max={SERVICE_NAME_MAX_LENGTH} />}
          error={problem === 'name' ? tItem('errors.name') : repeated}
        >
          <Input
            data-starts-focused
            autoComplete="off"
            maxLength={SERVICE_NAME_MAX_LENGTH}
            value={name}
            onChange={({ target }) => setName(target.value)}
            onClear={() => setName('')}
            clearLabel={tItem('clearName')}
          />
        </Field>
      ) : null}
      <PositionFields
        options={options}
        chosen={positions}
        onChange={(positions) => {
          setProblem(undefined);
          setPositions(positions);
        }}
        isOptional={!ready?.asked}
        error={
          problem === 'positions'
            ? tItem('errors.positions')
            : isNaming
              ? null
              : repeated
        }
        onUnknown={problem === 'positions' ? () => save(true) : undefined}
        split={split}
        isNew={isNaming}
        onSplitChange={
          group
            ? (split) => {
                setSplit(split);
                setPositions([]);
              }
            : undefined
        }
      />
      <Field
        className="pt-5"
        label={tItem('detail')}
        note={t('optional')}
        corner={<Count text={detail} max={SERVICE_DETAIL_MAX_LENGTH} />}
      >
        <Textarea
          rows={1}
          autoComplete="off"
          maxLength={SERVICE_DETAIL_MAX_LENGTH}
          placeholder={tItem('detailExample')}
          value={detail}
          // It grows to two lines, but the text is one.
          onChange={({ target }) =>
            setDetail(target.value.replace(/\s*\n\s*/g, ' '))
          }
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            form.current?.requestSubmit();
          }}
          onClear={() => setDetail('')}
          clearLabel={tItem('clearDetail')}
        />
      </Field>
      <Field className="pt-5" label={tItem('cost')} note={t('optional')}>
        <MoneyInput
          currency={currency}
          maxDigits={MONEY_DIGITS}
          value={cost}
          onChange={setCost}
          onClear={() => setCost(undefined)}
          clearLabel={tItem('clearCost')}
        />
      </Field>
      <div role="alert" className="text-small font-semibold text-danger">
        {problem === 'full' ? (
          <p className="pt-4">{t('services.full', { max: SERVICES_MAX })}</p>
        ) : null}
        {repeated && !isNaming && !options.length ? (
          <p className="pt-4">{repeated}</p>
        ) : null}
      </div>
      <div className="mt-6 grid gap-3">
        <Button type="submit">{tItem(isNew ? 'add' : 'save')}</Button>
        {sheet.from ? (
          <Button variant="outline" onClick={onBack}>
            {t('back')}
          </Button>
        ) : (
          <DialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </DialogClose>
        )}
      </div>
    </form>
  );
}
