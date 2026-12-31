'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGetSession } from '@/lib/api/generated/client';

/** Takes someone who is signed in to their cars. */
export function OpenCars() {
  const router = useRouter();
  const { isSuccess: signedIn } = useGetSession();
  useEffect(() => {
    if (signedIn) router.replace('/cars');
  }, [signedIn, router]);

  return null;
}
