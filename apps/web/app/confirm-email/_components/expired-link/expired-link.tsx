import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { useSendConfirmationLink } from '@/lib/api/generated/client';

export function ExpiredLink({ accountId }: { accountId: string }) {
  const t = useTranslations('confirmEmail.expired');
  const apiErrorText = useApiErrorText();
  const { mutate, isPending, isSuccess, error } = useSendConfirmationLink();

  return (
    <>
      <p>{t('text')}</p>
      <Button
        variant="highlight"
        className="mt-6"
        loading={isPending}
        // `disabled` would drop the focus.
        aria-disabled={isPending || isSuccess}
        onClick={() => !isSuccess && mutate({ data: { accountId } })}
      >
        {t('send')}
      </Button>
      <div role="status" className="pt-3">
        {isSuccess && <p>{t('sent')}</p>}
        {error && (
          <p className="text-small font-semibold text-danger">
            {apiErrorText(error)}
          </p>
        )}
      </div>
    </>
  );
}
