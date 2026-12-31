import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useListCars } from '@/lib/api/generated/client';
import { isSignedOut } from '@/lib/api/is-signed-out';

/** Without the cars there is nothing to show, so the error page takes over. */
export function useCars() {
  const router = useRouter();
  const { data, error, isFetching } = useListCars({
    query: {
      throwOnError: (error, query) =>
        !isSignedOut(error) && query.state.data === undefined,
    },
  });
  const signedOut = isSignedOut(error);
  useEffect(() => {
    if (signedOut) router.replace('/sign-in');
  }, [signedOut, router]);

  return { cars: signedOut ? undefined : data, error, isFetching };
}
