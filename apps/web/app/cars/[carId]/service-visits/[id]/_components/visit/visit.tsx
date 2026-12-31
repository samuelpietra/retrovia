'use client';

import { useEffect } from 'react';
import { mdiWrench } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/sign';
import { SignLink } from '@/components/sign-link';
import { useGetCar, useGetServiceVisit } from '@/lib/api/generated/client';
import { cn } from '@/lib/utils';
import { Cost, Line, ServiceLine } from '@/app/cars/_components/service-line';
import { Waiting } from '@/app/cars/_components/waiting';
import { needed, useSignInAgain } from '@/app/cars/_hooks/use-needed';
import { useRecordText } from '@/app/cars/_hooks/use-record-text';
import { useSavedVisit } from '@/app/cars/_hooks/use-saved-visit';
import { Shop } from './shop';

// Such as "R$ 1.234.567,00", which has no room at the full size on a phone.
const LONG_TOTAL = 13;

export function Visit({ carId, id }: { carId: string; id: string }) {
  const t = useTranslations('visit');
  const tCars = useTranslations('cars');
  const tServices = useTranslations('services');
  const text = useRecordText();
  const { data: car, error: carError } = useGetCar(carId, { query: needed });
  const { data: visit, error } = useGetServiceVisit(carId, id, {
    query: needed,
  });
  const signedOut = useSignInAgain([carError, error]);

  // Whoever is reading it already knows that it was saved.
  const [, setSaved] = useSavedVisit();
  useEffect(() => setSaved(null), [setSaved]);

  if (!car || !visit || signedOut) return <Waiting />;
  const total =
    visit.total === null ? null : text.money(visit.total, car.currency);

  return (
    <>
      <Sign
        kind="record"
        icon={mdiWrench}
        title={t('title')}
        start={
          // Until the history exists.
          <SignLink back href="/cars">
            {tCars('title')}
          </SignLink>
        }
      />
      <main className="column pb-10">
        <p className="flex justify-between gap-3 pt-4 font-semibold text-muted">
          <span>{text.when(visit)}</span>
          <span>{text.distance(visit.odometer)}</span>
        </p>
        {total ? (
          <p
            className={cn(
              'pt-6 font-heavy tracking-tight',
              total.length > LONG_TOTAL ? 'text-sign' : 'text-figure',
            )}
          >
            {total}
          </p>
        ) : null}
        {visit.shop ? <Shop name={visit.shop} address={visit.address} /> : null}
        <ul className="mt-4 divide-y divide-rule border-y border-rule">
          {visit.items.map((item, i) => (
            <li key={i}>
              <ServiceLine item={item} currency={car.currency} />
            </li>
          ))}
          {visit.laborCost === null ? null : (
            <li>
              <Line
                title={tServices('labor')}
                end={<Cost value={visit.laborCost} currency={car.currency} />}
              />
            </li>
          )}
        </ul>
        {visit.notes ? (
          <section className="pt-5">
            <h2 className="text-control font-bold">{t('notes')}</h2>
            <p className="pt-1.5 text-small whitespace-pre-line text-muted">
              {visit.notes}
            </p>
          </section>
        ) : null}
      </main>
    </>
  );
}
