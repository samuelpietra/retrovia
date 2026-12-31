import { ODOMETER_MAX } from '@retrovia/shared/schemas/car';
import {
  ADDRESS_MAX_LENGTH,
  type ServiceVisit,
  SHOP_MAX_LENGTH,
} from '@retrovia/shared/schemas/service-visit';
import { useFormatter, useTranslations } from 'next-intl';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';
import { Count } from '@/components/count';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { type ClearProps, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { changeDate } from './draft';
import { StepTitle, type StepProps } from './step-title';
import type { WhenField } from './use-new-visit';

const RECENT_SHOPS = 2;

export function WhenStep({
  car,
  visit,
  title,
  visits,
}: StepProps & { visits: ServiceVisit[] }) {
  const t = useTranslations('newVisit.when');
  const tForm = useTranslations('newVisit');
  const tField = useTranslations('fieldErrors');
  const format = useFormatter();
  const text = useRecordText();
  const { draft, change, checkOnLeave } = visit;

  // The browser has its own clock icon there, until there is a time to clear.
  const clearTime: ClearProps = draft.time
    ? {
        onClear: () => change({ time: '', isTimeOurs: false }),
        clearLabel: t('clear.time'),
      }
    : {};

  function errorOf(name: WhenField) {
    const problem = visit.problemOf(name);
    if (!problem) return undefined;
    const key = `errors.${name}.${problem}`;
    return t.has(key as never) ? t(key as never) : tField('unknown');
  }

  function getOdometerHint() {
    const [newest] = visits;
    if (!newest) return undefined;
    if (!draft.date || draft.date >= newest.date) {
      return t('lastRecord', { odometer: text.distance(newest.odometer) });
    }
    // An old invoice needs the reading around its own date.
    const gap = ({ date }: ServiceVisit) =>
      Math.abs(Date.parse(date) - Date.parse(draft.date));
    const nearest = visits.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    return t('nearestRecord', {
      date: text.day(nearest.date),
      odometer: text.distance(nearest.odometer),
    });
  }

  const recentShops = [
    ...new Map(
      // The newest one is the last to be written, so its address stays.
      visits.toReversed().map(({ shop, address }) => [shop, address]),
    ),
  ]
    .filter(([shop]) => shop)
    .toSorted(
      ([a], [b]) =>
        visits.findIndex(({ shop }) => shop === a) -
        visits.findIndex(({ shop }) => shop === b),
    )
    .slice(0, RECENT_SHOPS);

  return (
    <>
      <StepTitle ref={title}>{t('title')}</StepTitle>
      <div className="grid grid-cols-2 gap-4 pt-5">
        <Field label={t('fields.date')} error={errorOf('date')}>
          <Input
            type="date"
            required
            value={draft.date}
            onChange={({ target }) => change(changeDate(draft, target.value))}
            onBlur={checkOnLeave('date')}
            className="min-w-0"
          />
        </Field>
        <Field
          label={t('fields.time')}
          note={tForm('optional')}
          error={errorOf('time')}
        >
          <Input
            type="time"
            value={draft.time}
            onChange={({ target }) =>
              change({ time: target.value, isTimeOurs: false })
            }
            onBlur={checkOnLeave('time')}
            className={cn(
              'min-w-0',
              draft.time && '[&::-webkit-calendar-picker-indicator]:hidden',
            )}
            {...clearTime}
          />
        </Field>
      </div>
      <Field
        className="pt-5"
        label={t('fields.odometer')}
        hint={getOdometerHint()}
        error={errorOf('odometer')}
      >
        <span className="flex items-baseline gap-2 border-b-2 border-edge focus-within:border-ink has-aria-invalid:border-danger">
          <span className="grow">
            <NumberInput
              grouped
              className="border-0! pt-3! pb-0! text-sign font-heavy tracking-tight"
              maxDigits={String(ODOMETER_MAX).length}
              placeholder="0"
              value={draft.odometer}
              onChange={(odometer) => change({ odometer })}
              onClear={() => change({ odometer: undefined })}
              clearLabel={t('clear.odometer')}
              clearClassName="top-1 -end-2"
            />
          </span>
          <span className="shrink-0 text-section font-semibold">
            {format
              .number(0, { style: 'unit', unit: car.distanceUnit })
              .replace(/[\d\s]/g, '')}
          </span>
        </span>
      </Field>
      <Field
        className="pt-5"
        label={t('fields.shop')}
        note={tForm('optional')}
        corner={<Count text={draft.shop} max={SHOP_MAX_LENGTH} />}
        error={errorOf('shop')}
      >
        <Input
          autoComplete="off"
          maxLength={SHOP_MAX_LENGTH}
          value={draft.shop}
          onChange={({ target }) => change({ shop: target.value })}
          onClear={() => change({ shop: '', address: '' })}
          clearLabel={t('clear.shop')}
        />
      </Field>
      {!draft.shop && recentShops.length ? (
        <ul
          aria-label={t('recentShops')}
          className="flex flex-wrap gap-2 pt-2.5"
        >
          {recentShops.map(([shop, address]) => (
            <li key={shop}>
              <Button
                variant="secondary"
                onClick={() =>
                  change({ shop: shop ?? '', address: address ?? '' })
                }
              >
                {shop}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {draft.shop ? (
        <Field
          className="pt-5"
          label={t('fields.address')}
          note={tForm('optional')}
          corner={<Count text={draft.address} max={ADDRESS_MAX_LENGTH} />}
          error={errorOf('address')}
        >
          <Input
            autoComplete="off"
            maxLength={ADDRESS_MAX_LENGTH}
            value={draft.address}
            onChange={({ target }) => change({ address: target.value })}
            onClear={() => change({ address: '' })}
            clearLabel={t('clear.address')}
          />
        </Field>
      ) : null}
    </>
  );
}
