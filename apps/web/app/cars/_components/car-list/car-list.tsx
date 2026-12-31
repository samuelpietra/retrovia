'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFormatter, useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Sign } from '@/components/sign';
import { SignOut } from '@/components/sign-out';
import { buttonVariants } from '@/components/ui/button';
import { useCars } from '../../_hooks/use-cars';
import { getCarDetails, getCarName } from '../../car-name';
import { Waiting } from '../waiting';

export function CarList() {
  const t = useTranslations('cars');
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
