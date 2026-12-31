import { NOTES_MAX_LENGTH } from '@retrovia/shared/schemas/service-visit';
import { useTranslations } from 'next-intl';
import { Cost, Line } from '@/app/cars/_components/service-line';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';
import { useServiceText } from '@/app/cars/_hooks/use-service-text';
import { Count } from '@/components/count';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { getItems, getLaborCost, getTotal } from './draft';
import { StepTitle, type StepProps } from './step-title';

export function SummaryStep({ car, visit, title }: StepProps) {
  const t = useTranslations('newVisit.summary');
  const tForm = useTranslations('newVisit');
  const text = useRecordText();
  const { name } = useServiceText();
  const { draft, change } = visit;
  const items = getItems(draft);
  const shop = draft.shop.trim();

  return (
    <>
      <StepTitle ref={title}>{t('title')}</StepTitle>
      {/* Someone with three invoices in hand checks which one this is. */}
      <ul className="mt-1 divide-y divide-rule border-b border-rule">
        <li>
          <Line
            title={shop || text.when(draft)}
            end={text.distance({
              value: draft.odometer ?? 0,
              unit: car.distanceUnit,
            })}
            onOpen={() => visit.review('when')}
          >
            {shop ? (
              <span className="mt-1.5 block text-muted">
                {text.when(draft)}
              </span>
            ) : null}
          </Line>
        </li>
        <li>
          <Line
            title={t('services', { count: items.length })}
            end={<Cost value={getTotal(draft)} currency={car.currency} />}
            onOpen={() => visit.review('services')}
          >
            {getLaborCost(draft) === undefined ? null : (
              <span className="mt-1.5 block text-ticket-service">
                {t('withLabor')}
              </span>
            )}
            <span className="mt-1 line-clamp-2 text-muted">
              {items.map(({ service }) => name(service)).join(', ')}
            </span>
          </Line>
        </li>
      </ul>
      <Field
        className="pt-6"
        label={t('notes')}
        note={tForm('optional')}
        corner={<Count text={draft.notes} max={NOTES_MAX_LENGTH} />}
      >
        <Textarea
          className="min-h-24!"
          maxLength={NOTES_MAX_LENGTH}
          placeholder={t('notesExample')}
          value={draft.notes}
          onChange={({ target }) => change({ notes: target.value })}
        />
      </Field>
    </>
  );
}
