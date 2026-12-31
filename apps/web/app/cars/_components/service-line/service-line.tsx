import type { ReactNode } from 'react';
import type { Currency } from '@retrovia/shared/currencies';
import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';
import { mdiChevronRight } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { useRecordText } from '../../_hooks/use-record-text';
import { useServiceText } from '../../_hooks/use-service-text';

type LineProps = {
  title: string;
  end: ReactNode;
  /** The lines under the title. */
  children?: ReactNode;
  /** With it, the line opens. */
  onOpen?: () => void;
};

/** A line of a visit, such as a service or the labor. */
export function Line({ title, end, children, onOpen }: LineProps) {
  const content = (
    <>
      <span className="flex items-baseline justify-between gap-4 text-control">
        <span className="min-w-0 font-bold">{title}</span>
        <span className="flex shrink-0 items-center gap-1 font-semibold">
          {end}
          {onOpen ? (
            <Icon
              path={mdiChevronRight}
              className="-me-1.5 -mt-optical text-muted rtl:-scale-x-100"
            />
          ) : null}
        </span>
      </span>
      {children}
    </>
  );
  const className = 'block w-full pt-4 pb-3.5 text-start text-small';

  return onOpen ? (
    <button type="button" onClick={onOpen} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

/** A cost that nobody knows never reads as zero. */
export function Cost({
  value,
  currency,
}: {
  value?: number | null;
  currency: Currency;
}) {
  const t = useTranslations('services');
  const { money } = useRecordText();
  return value == null ? (
    <span className="font-medium text-muted">{t('noCost')}</span>
  ) : (
    money(value, currency)
  );
}

type ServiceLineProps = {
  item: Pick<ServiceVisit['items'][number], 'service' | 'positions'> & {
    detail?: string | null;
    cost?: number | null;
  };
  currency: Currency;
  onOpen?: () => void;
};

export function ServiceLine({ item, currency, onOpen }: ServiceLineProps) {
  const t = useTranslations('services');
  const text = useServiceText();
  const position = text.position(item);

  return (
    <Line
      title={text.name(item.service)}
      end={<Cost value={item.cost} currency={currency} />}
      onOpen={onOpen}
    >
      {position ? (
        <span className="mt-1.5 block text-ticket-service">{position}</span>
      ) : null}
      {text.isMissingPosition(item) ? (
        <span className="mt-1.5 block text-missing">{t('noPosition')}</span>
      ) : null}
      {item.detail ? (
        <span className="mt-1 block text-muted">{item.detail}</span>
      ) : null}
    </Line>
  );
}
