import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isSignedOut } from '@/lib/api/is-signed-out';

/** Without this data there is nothing to show, so the error page takes over. */
export const needed = {
  throwOnError: (error: Error, query: { state: { data: unknown } }) =>
    !isSignedOut(error) && query.state.data === undefined,
};

/** Sends whoever has no session to sign in, and says if that is happening. */
export function useSignInAgain(errors: unknown[]) {
  const router = useRouter();
  const signedOut = errors.some(isSignedOut);
  useEffect(() => {
    if (signedOut) router.replace('/sign-in');
  }, [signedOut, router]);
  return signedOut;
}
