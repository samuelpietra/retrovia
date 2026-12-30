import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { useSendConfirmationLink } from '@/lib/api/generated/client';

type SendConfirmationLinkProps = {
  /** From an earlier link, or from signing in to an account that waits for one. */
  token: string;
  sentText: string;
};

export function SendConfirmationLink({
  token,
  sentText,
}: SendConfirmationLinkProps) {
  const t = useTranslations('confirmEmail');
  const apiErrorText = useApiErrorText();
  const { mutate, isPending, isSuccess, error } = useSendConfirmationLink();

  return (
    <>
      <Button
        variant="highlight"
        className="mt-6"
        loading={isPending}
        // `disabled` would drop the focus.
        aria-disabled={isPending || isSuccess}
        onClick={() => !isSuccess && mutate({ data: { token } })}
      >
        {t('newLink')}
      </Button>
      <div role="status" className="pt-3">
        {isSuccess && <p>{sentText}</p>}
        {error && (
          <p className="text-small font-semibold text-danger">
            {apiErrorText(error)}
          </p>
        )}
      </div>
    </>
  );
}
