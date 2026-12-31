import { useFormatter } from 'next-intl';

const CLOSE = 0.75;

/** How much of a field is taken, only when it is close to the limit. */
export function Count({ text = '', max }: { text?: string; max: number }) {
  const format = useFormatter();
  if (text.length < max * CLOSE) return null;
  return (
    <span className="pt-optical text-small text-muted">
      {`${format.number(text.length)}/${format.number(max)}`}
    </span>
  );
}
