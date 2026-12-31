'use client';

import { useEffect, type ReactNode } from 'react';
import type { Car } from '@retrovia/shared/schemas/car';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mdiHistory, mdiPlus } from '@mdi/js';
import { useFormatter, useTranslations } from 'next-intl';
import { Alert } from '@/components/alert';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Sign } from '@/components/sign';
import { SignOut } from '@/components/sign-out';
import { buttonVariants } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useCars } from '../../_hooks/use-cars';
import { useRecordText } from '../../_hooks/use-record-text';
import { useSavedVisit } from '../../_hooks/use-saved-visit';
import { getCarDetails, getCarName } from '../../car-name';
import { Waiting } from '../waiting';

const ALERT_MS = 5000;

export function CarList() {
  const t = useTranslations('cars');
  const tHistory = useTranslations('history');
  const tVisit = useTranslations('visit');
  const tNewVisit = useTranslations('newVisit');
  const text = useRecordText();
  const [saved, setSaved] = useSavedVisit();
  const format = useFormatter();
  const router = useRouter();
  const { cars, error, isFetching } = useCars();

  // Nothing to see here before the first car.
  const isEmpty = cars?.length === 0 && !isFetching;
  // The list may be from before the first car.
  if (isEmpty && error) throw error;
  useEffect(() => {
    if (isEmpty) router.replace('/cars/new');
  }, [isEmpty, router]);

  if (!cars?.length) return <Waiting />;

  return (
    <>
      <Sign kind="list" title={t('title')} end={<SignOut />} />
      <div role="status">
        {saved ? (
          <Alert
            key={saved.visit.id}
            kind="good"
            text={tVisit('saved')}
            detail={`${text.day(saved.visit.date)}, ${text.distance(saved.visit.odometer)}`}
            href={`/cars/${saved.carId}/service-visits/${saved.visit.id}`}
            timeout={{ ms: ALERT_MS, onEnd: () => setSaved(null) }}
          />
        ) : null}
      </div>
      <main className="column pt-5 pb-6">
        <ul className="grid gap-3">
          {cars.map((car) => (
            <li key={car.id}>
              <Sign
                small
                kind="car"
                title={getCarName(car)}
                subtitle={getCarDetails(car)}
                start={car.plate ? <span>{car.plate}</span> : null}
                end={format.number(car.odometer.value, {
                  style: 'unit',
                  unit: car.odometer.unit,
                })}
              />
              {/* Until each car has its own screen. */}
              <div className="flex flex-wrap gap-x-6">
                <CarLink
                  car={car}
                  href={`/cars/${car.id}/service-visits/new`}
                  icon={mdiPlus}
                >
                  {tNewVisit('open')}
                </CarLink>
                <CarLink
                  car={car}
                  href={`/cars/${car.id}/history`}
                  icon={mdiHistory}
                >
                  {tHistory('title')}
                </CarLink>
              </div>
            </li>
          ))}
        </ul>
        <Link
          href="/cars/new"
          className={buttonVariants({ className: 'mt-6' })}
        >
          <span className="pt-optical">{t('add')}</span>
        </Link>
        {/* Until the settings exist. */}
        <div className="mt-10">
          <LanguageSwitcher />
        </div>
      </main>
    </>
  );
}

type CarLinkProps = {
  car: Car;
  href: string;
  icon: string;
  children: ReactNode;
};

function CarLink({ car, href, icon, children }: CarLinkProps) {
  return (
    <Link href={href} className={buttonVariants({ variant: 'quiet' })}>
      <Icon path={icon} className="size-5" />
      <span className="pt-optical">
        {children}
        <span className="sr-only">{` ${getCarName(car)}`}</span>
      </span>
    </Link>
  );
}
