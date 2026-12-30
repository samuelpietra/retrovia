'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { useGetSession, useSignOut } from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';

function isSignedOut(error: unknown) {
  return error instanceof ApiError && error.status === HttpStatus.UNAUTHORIZED;
}

/** Shows up only for someone who is signed in. */
export function SignOut() {
  const t = useTranslations('signOut');
  const apiErrorText = useApiErrorText();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useGetSession();
  const { mutate, isPending, isSuccess, error } = useSignOut({
    mutation: {
      // The session may have ended before.
      onSettled: (_, error) => {
        if (error && !isSignedOut(error)) return;
        // Another person may be next in this browser.
        queryClient.clear();
        router.replace('/sign-in');
      },
    },
  });

  if (!session.data) return null;

  return (
    <div>
      <Button
        variant="quiet"
        className="underline"
        loading={isPending || isSuccess}
        onClick={() => mutate()}
      >
        {t('submit')}
      </Button>
      <div role="alert">
        {error && !isSignedOut(error) ? (
          <p className="text-small font-semibold text-danger">
            {apiErrorText(error)}
          </p>
        ) : null}
      </div>
    </div>
  );
}
