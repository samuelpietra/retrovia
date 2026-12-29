import { Transform } from 'class-transformer';

/** Changes a text before the rules check it. What isn't text goes on as it came, to be refused. */
export function TransformText(
  change: (text: string) => string,
): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? change(value) : value,
  );
}
