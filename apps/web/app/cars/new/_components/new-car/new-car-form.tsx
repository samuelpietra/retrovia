import { useRef } from 'react';
import {
  fuels,
  NAME_MAX_LENGTH,
  ODOMETER_MAX,
  PLATE_MAX_LENGTH,
  VERSION_MAX_LENGTH,
  type NewCar,
} from '@retrovia/shared/schemas/car';
import { mdiChevronLeft } from '@mdi/js';
import { useFormatter, useTranslations } from 'next-intl';
import { Confirm } from '@/components/confirm';
import { NumberInput } from '@/components/number-input';
import { SignOut } from '@/components/sign-out';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { useAskBeforeLeaving } from '@/hooks/use-ask-before-leaving';
import { getCarDetails, getCarName } from '../../../car-name';
import { CarDrawing } from './car-drawing';
import { Clipboard } from './clipboard';
import { useNewCar } from './use-new-car';

type NewCarFormProps = {
  /** There is no list to go back to before the first car. */
  isFirst: boolean;
  onAdded: () => void;
  onCancel: () => void;
};

export function NewCarForm({ isFirst, onAdded, onCancel }: NewCarFormProps) {
  const t = useTranslations('newCar');
  const format = useFormatter();
  const apiErrorText = useApiErrorText();
  const form = useRef<HTMLFormElement>(null);
  const car = useNewCar(form, onAdded);
  const { draft, change, isSaving } = car;
  const leaving = useAskBeforeLeaving(car.isDirty && !isSaving);

  const discard = {
    large: true,
    title: t('discard.title'),
    stay: t('discard.stay'),
    action: t('discard.submit'),
  };

  const textCell = (
    name: 'make' | 'model' | 'version' | 'plate',
    maxLength: number,
    optional = false,
  ) => (
    <Field
      layout="cell"
      className="col-span-full border-b border-edge"
      label={t(`fields.${name}`)}
      note={optional ? t('optional') : null}
      error={car.errorOf(name)}
    >
      <Input
        autoComplete="off"
        maxLength={maxLength}
        value={draft[name]}
        onChange={({ target }) => change({ [name]: target.value })}
        onBlur={car.checkOnLeave(name)}
        onClear={() => change({ [name]: '' })}
        clearLabel={t(`clear.${name}`)}
        className={name === 'plate' ? 'uppercase' : undefined}
      />
    </Field>
  );

  const cancel = (
    <Button
      variant="quiet"
      disabled={isSaving}
      onClick={car.isDirty ? undefined : onCancel}
    >
      <span className="flex items-center">
        <Icon
          path={mdiChevronLeft}
          className="-ms-2 -mt-optical rtl:-scale-x-100"
        />
        {t('cancel')}
      </span>
    </Button>
  );

  return (
    <Clipboard>
      <main className="px-3 pt-1 pb-3.5 sm:px-6 sm:pt-1.5 sm:pb-6">
        <header className="relative min-h-36.5 pe-29.5 pb-3 sm:min-h-44.5 sm:pe-46">
          <CarDrawing
            done={car.done}
            plate={draft.plate?.trim() ?? ''}
            className="absolute -end-23 bottom-7 w-52.25 sm:-end-37.5 sm:bottom-8 sm:w-82.5"
          />
          <div className="relative">
            {isFirst ? <SignOut large disabled={isSaving} /> : null}
            {!isFirst && car.isDirty ? (
              <Confirm {...discard} onConfirm={onCancel}>
                {cancel}
              </Confirm>
            ) : null}
            {!isFirst && !car.isDirty ? cancel : null}
            <h1 className="line-clamp-2 text-step font-bold tracking-tight sm:text-exit-wide">
              {getCarName(draft) || t('title')}
            </h1>
            <p className="truncate pt-1 text-hint text-muted sm:text-body">
              {getCarDetails(draft)}
            </p>
          </div>
        </header>
        <form ref={form} onSubmit={car.submit} noValidate>
          <fieldset
            disabled={isSaving}
            className="grid grid-cols-5 border border-ink bg-ground"
          >
            {textCell('make', NAME_MAX_LENGTH)}
            {textCell('model', NAME_MAX_LENGTH)}
            {textCell('version', VERSION_MAX_LENGTH, true)}
            <Field
              layout="cell"
              className="col-span-2 border-e border-b border-edge"
              label={t('fields.yearBuilt')}
              error={car.errorOf('yearBuilt')}
            >
              <NumberInput
                maxDigits={4}
                value={draft.yearBuilt}
                onChange={car.changeYearBuilt}
                onBlur={car.checkOnLeave('yearBuilt')}
                onClear={() => car.changeYearBuilt()}
                clearLabel={t('clear.yearBuilt')}
              />
            </Field>
            <Field
              layout="cell"
              className="col-span-3 border-b border-edge pb-2"
              label={t('fields.modelYear')}
              // Without the other year, there is nothing to pick yet.
              error={draft.modelYear ? car.errorOf('modelYear') : null}
            >
              {draft.yearBuilt && draft.modelYear ? (
                <RadioGroup
                  value={String(draft.modelYear)}
                  onValueChange={(year) => change({ modelYear: Number(year) })}
                >
                  {[draft.yearBuilt, draft.yearBuilt + 1].map((year) => (
                    <RadioGroupItem key={year} value={String(year)}>
                      {year}
                    </RadioGroupItem>
                  ))}
                </RadioGroup>
              ) : (
                <p className="mt-2 flex min-h-touch items-center text-muted">
                  –
                </p>
              )}
            </Field>
            {textCell('plate', PLATE_MAX_LENGTH, true)}
            <Field
              layout="cell"
              className="col-span-full border-b border-edge"
              label={t('fields.odometer')}
              error={car.errorOf('odometer')}
            >
              <span className="flex items-baseline gap-2">
                <span className="grow">
                  <NumberInput
                    grouped
                    maxDigits={String(ODOMETER_MAX).length}
                    placeholder="0"
                    value={draft.odometer}
                    onChange={(odometer) => change({ odometer })}
                    onBlur={car.checkOnLeave('odometer')}
                    onClear={() => change({ odometer: undefined })}
                    clearLabel={t('clear.odometer')}
                    clearClassName="-end-2"
                  />
                </span>
                <span className="text-muted">
                  {format
                    .number(0, {
                      style: 'unit',
                      unit: car.units.distanceUnit,
                    })
                    .replace(/[\d\s]/g, '')}
                </span>
              </span>
            </Field>
            <Field
              layout="cell"
              className="col-span-full pb-2.5"
              label={t('fields.fuel')}
              error={car.errorOf('fuel')}
            >
              <RadioGroup
                className="grid-flow-row grid-cols-2"
                value={draft.fuel ?? ''}
                onValueChange={(fuel) =>
                  change({ fuel: fuel as NewCar['fuel'] })
                }
              >
                {fuels.map((fuel) => (
                  <RadioGroupItem key={fuel} value={fuel}>
                    {t(`fuels.${fuel}`)}
                  </RadioGroupItem>
                ))}
              </RadioGroup>
            </Field>
          </fieldset>
          <Button
            type="submit"
            variant="highlight"
            className="mt-3"
            loading={isSaving}
            // Grey, but a tap still shows what is missing.
            aria-disabled={isSaving || !car.isReady || undefined}
          >
            {t(isSaving ? 'saving' : 'submit')}
          </Button>
          <div
            role="alert"
            className="min-h-11 pt-2.5 text-small font-semibold text-danger"
          >
            {car.apiError ? <p>{apiErrorText(car.apiError)}</p> : null}
          </div>
        </form>
        <Confirm
          {...discard}
          asking={leaving.isAsking}
          onStay={leaving.stay}
          onConfirm={leaving.leave}
        />
      </main>
    </Clipboard>
  );
}
