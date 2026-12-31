'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCars } from '../../../_hooks/use-cars';
import { Waiting } from '../../../_components/waiting';
import { NewCarForm } from './new-car-form';

export function NewCar() {
  const { cars } = useCars();
  return cars ? <LoadedNewCar isFirst={cars.length === 0} /> : <Waiting />;
}

function LoadedNewCar(props: { isFirst: boolean }) {
  const router = useRouter();
  // The list already has the new car while this screen closes.
  const [isFirst] = useState(props.isFirst);

  return (
    <NewCarForm
      isFirst={isFirst}
      onAdded={() => router.replace('/cars')}
      onCancel={() => router.push('/cars')}
    />
  );
}
