import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { newCarSchema, type NewCar } from '@retrovia/shared/schemas/car';
import { useTranslations } from 'next-intl';
import { useAddCar } from '@/lib/api/generated/client';
import { getFieldErrorCodes } from '@/lib/api/field-errors';
import { guessUnits } from './local-units';

const EMPTY = {
  make: '',
  model: '',
  version: '',
  yearBuilt: undefined,
  modelYear: undefined,
  plate: '',
  odometer: undefined,
  fuel: undefined,
};

export type FieldName = keyof typeof EMPTY;
export type Draft = Pick<NewCar, 'make' | 'model'> &
  Partial<Pick<NewCar, Exclude<FieldName, 'odometer'>>> & {
    /** The person types only the number. */
    odometer?: number;
  };

const FIELDS = Object.keys(EMPTY) as FieldName[];
const YEAR_LENGTH = 4;

export function useNewCar(
  form: RefObject<HTMLFormElement | null>,
  onAdded: () => void,
) {
  const t = useTranslations('newCar');
  const tField = useTranslations('fieldErrors');
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [units] = useState(guessUnits);
  // An error waits until the person leaves the field, or tries to save.
  const [checked, setChecked] = useState<FieldName[]>([]);
  // A second tap can come before the screen has time to turn the button off.
  const sending = useRef(false);
  const add = useAddCar({
    mutation: {
      onSuccess: onAdded,
      onError: () => {
        sending.current = false;
      },
    },
  });

  const car = newCarSchema.safeParse({
    ...draft,
    ...units,
    odometer:
      draft.odometer === undefined
        ? undefined
        : { value: draft.odometer, unit: units.distanceUnit },
  });
  const wrong = car.error?.issues.map(({ path }) => path[0]) ?? [];
  // One such as "odometer.value" belongs to the odometer.
  const refused = Object.keys(getFieldErrorCodes(add.error)).map(
    (path) => path.split('.')[0],
  );

  const isFilled = (name: FieldName) => String(draft[name] ?? '').trim() !== '';

  function errorOf(name: FieldName) {
    const isWrong = checked.includes(name) && wrong.includes(name);
    if (!isWrong && !refused.includes(name)) return undefined;
    const key = `errors.${name}.${isFilled(name) ? 'invalid' : 'missing'}`;
    return t.has(key as never) ? t(key as never) : tField('unknown');
  }

  useEffect(() => {
    if (add.error) focusFirstError(form.current);
  }, [add.error, form]);

  function change(changes: Partial<Draft>) {
    if (add.error) add.reset();
    setDraft({ ...draft, ...changes });
  }

  return {
    draft,
    units,
    change,
    changeYearBuilt: (yearBuilt?: number) => {
      const isRight = newCarSchema.shape.yearBuilt.safeParse(yearBuilt).success;
      change({ yearBuilt, modelYear: isRight ? yearBuilt : undefined });
      // Four digits are a whole year, so there is no need to leave the field.
      const isWhole = String(yearBuilt ?? '').length === YEAR_LENGTH;
      setChecked([
        ...checked.filter((name) => name !== 'yearBuilt'),
        ...(isWhole ? (['yearBuilt'] as const) : []),
      ]);
    },
    checkOnLeave: (name: FieldName) => () => {
      // Passing through an empty field is not a mistake.
      if (isFilled(name)) setChecked([...checked, name]);
    },
    errorOf,
    /** The parts of the drawing that are done. */
    done: FIELDS.filter((name) => isFilled(name) && !wrong.includes(name)),
    isReady: car.success,
    isDirty: FIELDS.some(isFilled),
    isSaving: add.isPending || add.isSuccess,
    /** What the API said about the whole form. */
    apiError: FIELDS.some((name) => refused.includes(name)) ? null : add.error,
    submit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!car.success) {
        flushSync(() => setChecked(FIELDS));
        focusFirstError(form.current);
        return;
      }
      if (sending.current) return;
      sending.current = true;
      // Enter leaves the focus on a field that is about to be disabled.
      event.currentTarget
        .querySelector<HTMLButtonElement>('button[type="submit"]')
        ?.focus();
      add.mutate({ data: car.data });
    },
  };
}

function focusFirstError(form: HTMLFormElement | null) {
  form
    ?.querySelector<HTMLElement>(
      'input[aria-invalid="true"], [aria-invalid="true"] button',
    )
    ?.focus();
}
