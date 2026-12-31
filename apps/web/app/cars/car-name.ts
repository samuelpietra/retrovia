import type { NewCar } from '@retrovia/shared/schemas/car';

/** While it is typed, a car has only some of this. */
type Named = {
  [Key in 'make' | 'model' | 'version' | 'yearBuilt' | 'modelYear']?:
    NewCar[Key] | null;
};

const join = (parts: (string | null | undefined)[], separator: string) =>
  parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(separator);

export function getCarName({ make, model }: Named) {
  return join([make, model], ' ');
}

/** Such as "Connect 1.6, 2017/18". */
export function getCarDetails({ version, yearBuilt, modelYear }: Named) {
  const years = modelYear && `${yearBuilt}/${String(modelYear).slice(-2)}`;
  return join([version, years || null], ', ');
}
