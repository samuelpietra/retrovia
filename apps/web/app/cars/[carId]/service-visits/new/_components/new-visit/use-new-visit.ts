import { useRef, useState } from 'react';
import type { Car } from '@retrovia/shared/schemas/car';
import {
  newServiceVisitSchema,
  type ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import { getFieldErrorCodes } from '@/lib/api/field-errors';
import { useAddServiceVisit } from '@/lib/api/generated/client';
import { type Draft, getItems, getLaborCost, startDraft, tidy } from './draft';

export const STEPS = ['when', 'services', 'summary'] as const;
export type Step = (typeof STEPS)[number];

const WHEN_FIELDS = ['date', 'time', 'odometer', 'shop', 'address'] as const;
export type WhenField = (typeof WHEN_FIELDS)[number];

const isWhenField = (name: unknown): name is WhenField =>
  WHEN_FIELDS.includes(name as WhenField);

// The next step has its button in the same place, so the second tap of a double
// tap would press it unread.
const DOUBLE_TAP_MS = 400;

export function useNewVisit(car: Car, onSaved: (visit: ServiceVisit) => void) {
  const [draft, setDraft] = useState(startDraft);
  const [step, setStep] = useState<Step>('when');
  const [direction, setDirection] = useState<'next' | 'previous'>();
  /** The summary opened this step, so it goes back there. */
  const [isReviewing, setIsReviewing] = useState(false);
  // An error waits until the person leaves the field, or tries to go on.
  const [checked, setChecked] = useState<WhenField[]>([]);
  const [isMissingItems, setIsMissingItems] = useState(false);
  const movedAt = useRef(0);
  // A second tap can come before the screen has time to turn the button off.
  const sending = useRef(false);
  const add = useAddServiceVisit({
    mutation: {
      onSuccess: onSaved,
      onError: (error) => {
        sending.current = false;
        const [first] = Object.keys(getFieldErrorCodes(error));
        const field = first?.split('.')[0];
        if (isWhenField(field)) moveTo('when', 'previous');
        else if (field === 'items') moveTo('services', 'previous');
      },
    },
  });

  const result = newServiceVisitSchema.safeParse({
    date: draft.date,
    time: draft.time || undefined,
    timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    odometer:
      draft.odometer === undefined
        ? undefined
        : { value: draft.odometer, unit: car.distanceUnit },
    shop: draft.shop,
    address: draft.shop.trim() ? draft.address : '',
    notes: draft.notes,
    laborCost: getLaborCost(draft),
    items: getItems(draft).map(({ service, positions, detail, cost }) => ({
      service,
      positions,
      detail,
      cost,
    })),
  });
  const wrong = (result.error?.issues ?? [])
    .map(({ path }) => path[0])
    .filter(isWhenField);
  const refused = Object.keys(getFieldErrorCodes(add.error)).map(
    (path) => path.split('.')[0],
  );
  const hasItems = getItems(draft).length > 0;
  const isStepReady =
    step === 'when' ? !wrong.length : step === 'services' ? hasItems : true;

  function moveTo(next: Step, towards: 'next' | 'previous') {
    movedAt.current = Date.now();
    setDraft(tidy);
    setIsMissingItems(false);
    setDirection(towards);
    setStep(next);
  }

  function goBack() {
    if (isReviewing) return submit();
    const before = STEPS[STEPS.indexOf(step) - 1];
    if (before) moveTo(before, 'previous');
  }

  function submit() {
    if (!isStepReady) {
      if (step === 'when') setChecked([...WHEN_FIELDS]);
      if (step === 'services') setIsMissingItems(true);
      return;
    }
    if (isReviewing) {
      setIsReviewing(false);
      moveTo('summary', 'next');
      return;
    }
    const next = STEPS[STEPS.indexOf(step) + 1];
    if (next) return moveTo(next, 'next');
    if (sending.current || !result.success) return;
    sending.current = true;
    add.mutate({ carId: car.id, data: result.data });
  }

  return {
    draft,
    change: (changes: Partial<Draft>) => {
      if (add.error) add.reset();
      setIsMissingItems(false);
      setDraft((draft) => ({ ...draft, ...changes }));
    },
    step,
    direction,
    isReviewing,
    isStepReady,
    review: (step: Step) => {
      setIsReviewing(true);
      moveTo(step, 'previous');
    },
    goBack,
    submit: () => {
      if (Date.now() - movedAt.current > DOUBLE_TAP_MS) submit();
    },
    checkOnLeave: (name: WhenField) => () => setChecked([...checked, name]),
    /** What is wrong with a field, when it is time to say it. */
    problemOf: (name: WhenField) => {
      if (refused.includes(name)) return 'refused';
      if (!checked.includes(name) || !wrong.includes(name)) return undefined;
      return draft[name] === undefined || draft[name] === ''
        ? 'missing'
        : 'invalid';
    },
    isMissingItems,
    isDirty:
      draft.odometer !== undefined ||
      draft.items.length > 0 ||
      [draft.shop, draft.address, draft.notes].some((text) => text.trim()),
    isSaving: add.isPending || add.isSuccess,
    /** What the API said about the whole form. */
    apiError: refused.some(isWhenField) ? null : add.error,
  };
}
