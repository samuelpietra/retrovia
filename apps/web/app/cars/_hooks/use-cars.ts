import { useListCars } from '@/lib/api/generated/client';
import { needed, useSignInAgain } from './use-needed';

export function useCars() {
  const { data, error, isFetching } = useListCars({ query: needed });
  const signedOut = useSignInAgain([error]);

  return { cars: signedOut ? undefined : data, error, isFetching };
}
