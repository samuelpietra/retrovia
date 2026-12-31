'use client';

import { useRouter } from 'next/navigation';
import { mdiLogout } from '@mdi/js';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Confirm } from '@/components/confirm';
import { Icon } from '@/components/ui/icon';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { useSignOut } from '@/lib/api/generated/client';
import { isSignedOut } from '@/lib/api/is-signed-out';

type SignOutProps = { disabled?: boolean; large?: boolean };

export function SignOut({ disabled, large }: SignOutProps) {
  const t = useTranslations('signOut');
  const apiErrorText = useApiErrorText();
  const router = useRouter();
  const queryClient = useQueryClient();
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

  return (
    <Confirm
      large={large}
      title={t('title')}
      stay={t('stay')}
      action={t('submit')}
      onConfirm={() => mutate()}
      waiting={isPending || isSuccess || isSignedOut(error)}
      error={error && !isSignedOut(error) ? apiErrorText(error) : undefined}
    >
      <button
        type="button"
        disabled={disabled}
        className="inline-flex min-h-touch items-center gap-2 font-semibold off:text-muted"
      >
        <Icon path={mdiLogout} className="size-5 rtl:-scale-x-100" />
        <span className="pt-optical">{t('submit')}</span>
      </button>
    </Confirm>
  );
}
