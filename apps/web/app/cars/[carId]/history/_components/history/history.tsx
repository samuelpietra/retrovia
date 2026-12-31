'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/sign';
import { SignLink } from '@/components/sign-link';
import { buttonVariants } from '@/components/ui/button';
import { useGetCar, useListServiceVisits } from '@/lib/api/generated/client';
import { Waiting } from '@/app/cars/_components/waiting';
import { needed, useSignInAgain } from '@/app/cars/_hooks/use-needed';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';
import { useSavedVisit } from '@/app/cars/_hooks/use-saved-visit';
import { getCarName } from '@/app/cars/car-name';
import { groupByYear } from './group-by-year';
import { Ticket } from './ticket';

export function History({ carId }: { carId: string }) {
  const t = useTranslations('history');
  const tNewVisit = useTranslations('newVisit');
  const text = useRecordText();
  const { data: car, error: carError } = useGetCar(carId, { query: needed });
  const { data: visits, error } = useListServiceVisits(carId, {
    query: needed,
  });
  const signedOut = useSignInAgain([carError, error]);

  // Whoever is reading it already knows that it was saved.
  const [, setSaved] = useSavedVisit();
  useEffect(() => setSaved(null), [setSaved]);

  if (!car || !visits || signedOut) return <Waiting />;

  return (
    <>
      <Sign
        kind="list"
        title={t('title')}
        start={
          // Until each car has its own screen.
          <SignLink back href="/cars">
            {getCarName(car)}
          </SignLink>
        }
        end={
          <span className="block pt-optical whitespace-nowrap">
            {text.distance(car.odometer)}
          </span>
        }
      />
      <main className="column pt-2.5 pb-10">
        {groupByYear(visits).map(([year, visitsOfYear]) => (
          <section key={year} className="pt-4">
            <h2 className="text-small font-bold text-muted">{year}</h2>
            <ul className="grid gap-2.5 pt-2.5">
              {visitsOfYear.map((visit) => (
                <li key={visit.id}>
                  <Ticket
                    visit={visit}
                    href={`/cars/${carId}/service-visits/${visit.id}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {visits.length ? null : (
          <>
            <p className="pt-4 text-control font-semibold">{t('empty')}</p>
            <Link
              href={`/cars/${carId}/service-visits/new`}
              className={buttonVariants({ className: 'mt-6' })}
            >
              <span className="pt-optical">{tNewVisit('open')}</span>
            </Link>
          </>
        )}
      </main>
    </>
  );
}
