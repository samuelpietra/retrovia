import * as zod from 'zod/mini';

// PostgreSQL can't store one of these, the empty byte.
export const NO_CONTROL_CHARACTERS = /^\P{Cc}*$/u;
const ONLY_LINE_BREAKS = /^[\P{Cc}\n]*$/u;

export const text = (maxLength: number) =>
  zod
    .string()
    .check(
      zod.trim(),
      zod.maxLength(maxLength),
      zod.regex(NO_CONTROL_CHARACTERS),
    );

export const textWithLines = (maxLength: number) =>
  zod.string().check(
    zod.trim(),
    // Windows ends a line with two characters.
    zod.overwrite((value) => value.replaceAll('\r\n', '\n')),
    zod.maxLength(maxLength),
    zod.regex(ONLY_LINE_BREAKS),
  );
