import { useState } from 'react';
import {
  type Position,
  positionsBySplit,
  type Split,
  splits,
} from '@retrovia/shared/services';
import { mdiMapMarker } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Checkbox, CheckboxGroup } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Icon } from '@/components/ui/icon';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type PositionFieldsProps = {
  options: readonly Position[];
  chosen: Position[];
  onChange: (chosen: Position[]) => void;
  isOptional: boolean;
  error: string | null;
  /** Shows "I don't know". */
  onUnknown?: () => void;
  split?: Split;
  /** Only for a service that the person created. */
  onSplitChange?: (split: Split) => void;
  isNew: boolean;
};

const textButton =
  'min-h-touch -my-2 shrink-0 pt-optical text-small font-bold text-ink underline underline-offset-4';

export function PositionFields({
  options,
  chosen,
  onChange,
  isOptional,
  error,
  onUnknown,
  split,
  onSplitChange,
  isNew,
}: PositionFieldsProps) {
  const t = useTranslations('newVisit.item');
  const tForm = useTranslations('newVisit');
  const tServices = useTranslations('services');
  const [isSplitting, setIsSplitting] = useState(isNew);

  if (!options.length) {
    if (!onSplitChange) return null;
    return (
      <button
        type="button"
        onClick={() => {
          setIsSplitting(true);
          onSplitChange(splits[0]);
        }}
        className="mt-3 flex min-h-touch items-center gap-1.5 font-bold"
      >
        <Icon path={mdiMapMarker} className="size-5" />
        <span className="pt-optical underline underline-offset-4">
          {t('sayWhere')}
        </span>
      </button>
    );
  }

  const corners = options.filter((option) => option !== 'spare');
  const hasAll = corners.every((corner) => chosen.includes(corner));
  const hasSpare = options.length > corners.length;

  return (
    <Field
      className="pt-5"
      label={t('where')}
      note={isOptional ? tForm('optional') : null}
      error={error}
      corner={
        // With two, tapping both is as quick.
        corners.length === positionsBySplit.corner.length ? (
          <button
            type="button"
            className={textButton}
            onClick={() =>
              onChange([
                ...(hasAll ? [] : corners),
                ...chosen.filter((position) => position === 'spare'),
              ])
            }
          >
            {t(hasAll ? 'clearAll' : hasSpare ? 'selectWheels' : 'selectAll')}
          </button>
        ) : null
      }
      aside={
        onUnknown ? (
          <button type="button" className={textButton} onClick={onUnknown}>
            {t('unknown')}
          </button>
        ) : null
      }
    >
      {onSplitChange && isSplitting ? (
        <RadioGroup
          aria-label={t('split')}
          aria-labelledby={undefined}
          className="mt-1 flex justify-start gap-5"
          value={split}
          onValueChange={(split) => onSplitChange(split as Split)}
        >
          {splits.map((split) => (
            <RadioGroupItem key={split} value={split} variant="tab">
              {t(`splits.${split}`)}
            </RadioGroupItem>
          ))}
        </RadioGroup>
      ) : null}
      <CheckboxGroup>
        {options.map((option) => (
          <Checkbox
            key={option}
            checked={chosen.includes(option)}
            onCheckedChange={(checked) =>
              onChange(
                // In the order of the options, whatever the order of the taps.
                options.filter((other) =>
                  other === option ? checked : chosen.includes(other),
                ),
              )
            }
            className={option === 'spare' ? 'col-span-2' : undefined}
          >
            {tServices(`positions.${option}`)}
          </Checkbox>
        ))}
      </CheckboxGroup>
      {onSplitChange && !isSplitting ? (
        <button
          type="button"
          className="mt-1 min-h-touch pt-optical text-small font-semibold text-muted underline underline-offset-4"
          onClick={() => setIsSplitting(true)}
        >
          {t('changeOptions')}
        </button>
      ) : null}
    </Field>
  );
}
