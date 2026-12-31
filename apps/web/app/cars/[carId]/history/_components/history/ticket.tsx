import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';
import Link from 'next/link';
import { mdiChevronRight } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';

type TicketProps = {
  visit: Pick<ServiceVisit, 'date' | 'time' | 'odometer'>;
  href: string;
};

export function Ticket({ visit, href }: TicketProps) {
  const t = useTranslations('visit');
  const text = useRecordText();

  return (
    <Link
      href={href}
      className="group relative flex min-h-23 focus-visible:outline-offset-6"
    >
      <span className="absolute inset-0 overflow-hidden rounded-control bg-ticket-service/13 transition-colors group-hover:bg-ticket-service/20">
        <span className="absolute end-30.5 top-0 size-3.5 translate-x-1/2 -translate-y-1/2 rounded-pill bg-ground rtl:-translate-x-1/2" />
        <span className="absolute end-30.5 bottom-0 size-3.5 translate-x-1/2 translate-y-1/2 rounded-pill bg-ground rtl:-translate-x-1/2" />
        <span className="absolute end-0 top-1/2 size-7 translate-x-1/2 -translate-y-1/2 rounded-pill bg-ground rtl:-translate-x-1/2" />
      </span>
      <span className="relative flex-1 self-center px-4 pt-4 pb-3">
        <span className="block text-section font-bold">{t('title')}</span>{' '}
        <span className="block text-small font-semibold text-muted">
          {text.whenInYear(visit)}
        </span>
      </span>{' '}
      <span className="relative my-3 flex w-30.5 shrink-0 flex-col justify-center border-s-2 border-dashed border-ticket-service/45 ps-1 pe-5 pt-optical text-center">
        <span className="text-control font-heavy">
          {text.reading(visit.odometer)}
        </span>{' '}
        <span className="text-small font-semibold text-muted">
          {text.unit(visit.odometer)}
        </span>
      </span>
      <Icon
        path={mdiChevronRight}
        className="absolute -end-3 top-1/2 -translate-y-1/2 text-muted rtl:-scale-x-100"
      />
    </Link>
  );
}
