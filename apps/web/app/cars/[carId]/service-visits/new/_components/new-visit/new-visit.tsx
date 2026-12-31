'use client';

import { useRouter } from 'next/navigation';
import { Waiting } from '@/app/cars/_components/waiting';
import { needed, useSignInAgain } from '@/app/cars/_hooks/use-needed';
import { useSavedVisit } from '@/app/cars/_hooks/use-saved-visit';
import {
  useGetCar,
  useListCreatedServices,
  useListServiceVisits,
} from '@/lib/api/generated/client';
import { VisitForm } from './visit-form';

export function NewVisit({ carId }: { carId: string }) {
  const router = useRouter();
  const [, setSaved] = useSavedVisit();
  const car = useGetCar(carId, { query: needed });
  const visits = useListServiceVisits(carId, { query: needed });
  const created = useListCreatedServices({ query: needed });
  const signedOut = useSignInAgain([car.error, visits.error, created.error]);

  if (signedOut || !car.data || !visits.data || !created.data) {
    return <Waiting />;
  }
  return (
    <VisitForm
      car={car.data}
      visits={visits.data}
      createdServices={created.data}
      onSaved={(visit) => {
        setSaved({ carId, visit });
        router.replace('/cars');
      }}
      onCancel={() => router.push('/cars')}
    />
  );
}
