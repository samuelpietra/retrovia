import { useRef } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';

/** Sends once, even with two submits in the same instant. */
export function useSendPassword<Account>(
  request: UseMutationResult<void, unknown, { data: Account }>,
  answered: { onSuccess: () => void; onError: (error: unknown) => void },
) {
  const sending = useRef(false);

  return (account: Account) => {
    if (sending.current) return;
    sending.current = true;
    request.mutate(
      { data: account },
      {
        ...answered,
        onSettled: () => {
          sending.current = false;
          // React Query would keep the password in memory with the finished request.
          request.reset();
        },
      },
    );
  };
}
