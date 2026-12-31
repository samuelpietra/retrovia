import { useEffect, useRef, useState } from 'react';
import type { Car } from '@retrovia/shared/schemas/car';
import type {
  SavedService,
  ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import { mdiChevronLeft, mdiWrench } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Cost } from '@/app/cars/_components/service-line';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';
import { Alert } from '@/components/alert';
import { Confirm } from '@/components/confirm';
import { Sign } from '@/components/sign';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { useAskBeforeLeaving } from '@/hooks/use-ask-before-leaving';
import { getItems, getTotal } from './draft';
import { ServicesStep } from './services-step';
import type { Sheet } from './sheets';
import { SummaryStep } from './summary-step';
import { STEPS, useNewVisit } from './use-new-visit';
import { WhenStep } from './when-step';

type VisitFormProps = {
  car: Car;
  /** The newest day first. */
  visits: ServiceVisit[];
  createdServices: SavedService[];
  onSaved: (visit: ServiceVisit) => void;
  onCancel: () => void;
};

export function VisitForm({
  car,
  visits,
  createdServices,
  onSaved,
  onCancel,
}: VisitFormProps) {
  const t = useTranslations('newVisit');
  const tVisit = useTranslations('visit');
  const text = useRecordText();
  const apiErrorText = useApiErrorText();
  const visit = useNewVisit(car, onSaved);
  const { draft, step, direction, isSaving } = visit;
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  const goBack = sheet
    ? () => setSheet(sheet.from ?? null)
    : step === 'when'
      ? undefined
      : visit.goBack;
  const leaving = useAskBeforeLeaving(visit.isDirty && !isSaving, goBack);

  useEffect(() => {
    // The first step is the screen that has just opened.
    if (!direction) return;
    window.scrollTo(0, 0);
    title.current?.focus();
  }, [step, direction]);

  // Goes to what is wrong, after a try to go on or an answer from the API.
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries || visit.apiError) {
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    }
  }, [tries, visit.apiError]);

  const discard = {
    title: t('discard.title'),
    stay: t('discard.stay'),
    action: t('discard.submit'),
  };
  const back = (label: string, onClick?: () => void) => (
    <button
      type="button"
      disabled={isSaving}
      onClick={onClick}
      className="inline-flex min-h-touch items-center font-semibold"
    >
      <Icon path={mdiChevronLeft} className="-ms-2 rtl:-scale-x-100" />
      <span className="pt-optical">{label}</span>
    </button>
  );

  const repeated =
    step === 'when'
      ? visits.find(
          ({ date, odometer }) =>
            date === draft.date && odometer.value === draft.odometer,
        )
      : undefined;
  const stepProps = { car, visit, title };

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Sign
        kind="record"
        icon={mdiWrench}
        title={tVisit('title')}
        start={
          step !== 'when' ? (
            back(t('back'), visit.goBack)
          ) : visit.isDirty ? (
            <Confirm {...discard} onConfirm={onCancel}>
              {back(t('cancel'))}
            </Confirm>
          ) : (
            back(t('cancel'), onCancel)
          )
        }
        end={
          <span className="block pt-optical">
            {t('step', { step: STEPS.indexOf(step) + 1, steps: STEPS.length })}
          </span>
        }
      />
      <div role="status">
        {repeated ? (
          <Alert
            kind="warning"
            text={t('when.repeated', {
              date: text.day(repeated.date),
              odometer: text.distance(repeated.odometer),
            })}
          />
        ) : null}
      </div>
      <form
        ref={form}
        noValidate
        onSubmit={(event) => {
          // A sheet is outside this form on the page, but not for React.
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          visit.submit();
          setTries(tries + 1);
        }}
        className="flex grow flex-col"
      >
        <main
          key={step}
          className={`column grow pb-6 ${direction ? { next: 'animate-next', previous: 'animate-previous' }[direction] : ''}`}
        >
          <fieldset disabled={isSaving}>
            {step === 'when' ? (
              <WhenStep {...stepProps} visits={visits} />
            ) : null}
            {step === 'services' ? (
              <ServicesStep
                {...stepProps}
                createdServices={createdServices}
                sheet={sheet}
                onSheetChange={setSheet}
              />
            ) : null}
            {step === 'summary' ? <SummaryStep {...stepProps} /> : null}
          </fieldset>
        </main>
        <footer className="sticky bottom-0 bg-ground">
          <div className="column pt-2.5 pb-4.5">
            {step === 'services' && getItems(draft).length ? (
              <p className="flex justify-between pb-2.5 text-control">
                <span>{t('services.total')}</span>
                <strong className="font-heavy">
                  <Cost value={getTotal(draft)} currency={car.currency} />
                </strong>
              </p>
            ) : null}
            <div role="alert" className="text-small font-semibold text-danger">
              {visit.isMissingItems ? (
                <p className="pb-2.5">{t('services.missing')}</p>
              ) : null}
              {visit.apiError ? (
                <p className="pb-2.5">{apiErrorText(visit.apiError)}</p>
              ) : null}
            </div>
            <Button
              type="submit"
              loading={isSaving}
              // Grey, but a tap still shows what is missing.
              aria-disabled={isSaving || !visit.isStepReady || undefined}
            >
              {visit.isReviewing
                ? t('done')
                : step !== 'summary'
                  ? t('continue')
                  : t(isSaving ? 'saving' : 'submit')}
            </Button>
          </div>
        </footer>
      </form>
      <Confirm
        {...discard}
        asking={leaving.isAsking}
        onStay={leaving.stay}
        onConfirm={leaving.leave}
      />
    </div>
  );
}
