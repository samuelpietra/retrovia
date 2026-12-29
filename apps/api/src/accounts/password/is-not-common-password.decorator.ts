import { ValidateBy } from 'class-validator';
import { isCommonPassword } from './common-passwords.js';

export function IsNotCommonPassword(): PropertyDecorator {
  return ValidateBy({
    name: 'isNotCommonPassword',
    validator: {
      validate: (value) =>
        typeof value !== 'string' || !isCommonPassword(value),
      defaultMessage: () => '$property is one of the most used passwords',
    },
  });
}
